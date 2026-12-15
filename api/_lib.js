// Funções compartilhadas da área do administrador (não vira rota: começa com "_").
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers },
});

export function handle(fn) {
  return async (req) => {
    try { return await fn(req); } catch (e) {
      if (e instanceof HttpError) return json({ erro: e.message }, e.status);
      console.error(e);
      return json({ erro: 'Erro interno. Tente de novo em instantes.' }, 500);
    }
  };
}

// ---------- Banco (Upstash Redis via REST) ----------
const R_URL = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export async function redis(...cmd) {
  if (!R_URL() || !R_TOK()) throw new HttpError(503, 'O banco de dados ainda não foi conectado ao projeto no Vercel.');
  const r = await fetch(R_URL(), { method: 'POST', headers: { Authorization: 'Bearer ' + R_TOK(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error('redis: ' + j.error);
  return j.result;
}
export const getUser = async (u) => { const v = await redis('HGET', 'users', u); return v ? JSON.parse(v) : null; };
export const putUser = (u, rec) => redis('HSET', 'users', u, JSON.stringify(rec));

// ---------- Senhas ----------
const SCRYPT = { N: 16384, r: 8, p: 1 };
export function hashPass(pass) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: crypto.scryptSync(pass, salt, 64, SCRYPT).toString('hex') };
}
export function checkPass(pass, rec) {
  if (!rec || !rec.salt || !rec.hash) return false;
  const h = crypto.scryptSync(String(pass), rec.salt, 64, SCRYPT), ref = Buffer.from(rec.hash, 'hex');
  return ref.length === h.length && crypto.timingSafeEqual(ref, h);
}
export function validaSenha(p) {
  if (typeof p !== 'string' || p.length < 10) throw new HttpError(400, 'A senha precisa ter pelo menos 10 caracteres.');
  if (p.length > 200) throw new HttpError(400, 'Senha longa demais.');
}
export function validaUsuario(u) {
  if (typeof u !== 'string' || !/^[a-z0-9._-]{3,32}$/.test(u)) throw new HttpError(400, 'Usuário inválido: use de 3 a 32 letras minúsculas, números, ponto, hífen ou sublinhado.');
}

// ---------- Sessão (cookie assinado) ----------
const SECRET = () => { const s = process.env.SESSION_SECRET; if (!s) throw new HttpError(503, 'SESSION_SECRET não configurado no Vercel.'); return s; };
const sign = (payload) => crypto.createHmac('sha256', SECRET()).update(payload).digest('base64url');
const HORAS = 12;
export function sessionCookie(u) {
  const agora = Date.now();
  const payload = Buffer.from(JSON.stringify({ u, iat: agora, exp: agora + HORAS * 3600e3 })).toString('base64url');
  return `adm_sess=${payload}.${sign(payload)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${HORAS * 3600}`;
}
export const clearCookie = 'adm_sess=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';

export async function requireSession(req, { admin = false } = {}) {
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith('adm_sess='));
  if (!c) throw new HttpError(401, 'Faça login.');
  const [payload, sig] = c.slice(9).split('.');
  const exp = sign(payload || '');
  if (!sig || sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) throw new HttpError(401, 'Sessão inválida. Faça login de novo.');
  let s; try { s = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { throw new HttpError(401, 'Sessão inválida.'); }
  if (!s.exp || s.exp < Date.now()) throw new HttpError(401, 'Sessão expirada. Faça login de novo.');
  const rec = await getUser(s.u);
  if (!rec) throw new HttpError(401, 'Usuário não encontrado.');
  if (rec.sessao_minima && !(s.iat >= rec.sessao_minima)) throw new HttpError(401, 'Sua senha foi alterada. Faça login de novo.');
  if (admin && rec.papel !== 'admin') throw new HttpError(403, 'Só o administrador pode fazer isso.');
  return { usuario: s.u, ...rec };
}

// Pedidos que alteram dados só valem vindos do próprio site
export function mesmaOrigem(req) {
  const o = req.headers.get('origin');
  if (o && new URL(o).host !== new URL(req.url).host) throw new HttpError(403, 'Origem não permitida.');
}

export async function corpo(req) {
  try { return await req.json(); } catch { throw new HttpError(400, 'Pedido inválido.'); }
}

export const publico = (u, rec) => ({ usuario: u, nome: rec.nome || u, papel: rec.papel, criado_em: rec.criado_em || null, ultimo_login: rec.ultimo_login || null, trocar_senha: !!rec.trocar_senha });

// ---------- Arquivos do projeto ----------
export const arquivo = (...p) => fs.readFile(path.join(process.cwd(), ...p), 'utf8');

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export async function lerPendencias() {
  const raw = JSON.parse(await arquivo('secure', 'lista_admin.enc.json'));
  const pk = process.env.ADMIN_DATA_KEY;
  if (!pk) throw new HttpError(503, 'A chave dos dados (ADMIN_DATA_KEY) não está configurada no Vercel.');
  const key = crypto.privateDecrypt({ key: pk.replace(/\\n/g, '\n'), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, Buffer.from(raw.ek, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(raw.iv, 'base64'));
  d.setAuthTag(Buffer.from(raw.tag, 'base64'));
  const csv = Buffer.concat([d.update(Buffer.from(raw.ct, 'base64')), d.final()]).toString('utf8');
  return { gerado_em: raw.gerado_em, linhas: parseCsv(csv) };
}

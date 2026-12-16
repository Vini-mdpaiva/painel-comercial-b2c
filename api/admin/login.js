import { handle, json, corpo, mesmaOrigem, redis, getUser, putUser, hashPass, checkPass, sessionCookie, publico, HttpError } from '../_lib.js';

export const POST = handle(async (req) => {
  mesmaOrigem(req);
  const { usuario, senha } = await corpo(req);
  const u = String(usuario || '').trim().toLowerCase();
  if (!u || !senha) throw new HttpError(400, 'Informe usuário e senha.');

  // Limite de tentativas: 8 erros em 15 minutos por usuário bloqueiam o login
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sem-ip';
  const chave = `tent:${u}`, chaveIp = `tentip:${ip}`;
  const [erros, errosIp] = await Promise.all([redis('GET', chave), redis('GET', chaveIp)]);
  if (+erros >= 8 || +errosIp >= 30) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');

  let rec = await getUser(u);
  // Primeiro acesso: sem nenhum usuário cadastrado, o administrador entra com a senha inicial do Vercel
  if (!rec && u === 'vinicius' && +(await redis('HLEN', 'users')) === 0) {
    const ini = process.env.ADMIN_INITIAL_PASSWORD;
    if (ini && senha === ini) {
      rec = { nome: 'Vinicius Paiva', papel: 'admin', ...hashPass(ini), trocar_senha: true, criado_em: new Date().toISOString() };
      await putUser(u, rec);
    }
  }
  if (!rec || !checkPass(senha, rec)) {
    await Promise.all([redis('INCR', chave), redis('EXPIRE', chave, 900), redis('INCR', chaveIp), redis('EXPIRE', chaveIp, 900)]);
    throw new HttpError(401, 'Usuário ou senha incorretos.');
  }
  await redis('DEL', chave);
  rec.ultimo_login = new Date().toISOString();
  await putUser(u, rec);
  return json(publico(u, rec), 200, { 'Set-Cookie': sessionCookie(u) });
});

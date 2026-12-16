import { handle, json, corpo, mesmaOrigem, requireSession, redis, getUser, putUser, hashPass, validaSenha, validaUsuario, publico, HttpError, VENDEDORES } from '../_lib.js';

// Lista os usuários (só administrador)
export const GET = handle(async (req) => {
  await requireSession(req, { admin: true });
  const flat = (await redis('HGETALL', 'users')) || [];
  const lista = [];
  for (let i = 0; i < flat.length; i += 2) lista.push(publico(flat[i], JSON.parse(flat[i + 1])));
  lista.sort((a, b) => (a.papel === 'admin' ? -1 : 0) - (b.papel === 'admin' ? -1 : 0) || a.usuario.localeCompare(b.usuario));
  return json({ usuarios: lista });
});

// Cria, redefine a senha ou remove um usuário (só administrador)
export const POST = handle(async (req) => {
  mesmaOrigem(req);
  const adm = await requireSession(req, { admin: true });
  const { acao, usuario, nome, senha, papel, vendedor } = await corpo(req);
  const u = String(usuario || '').trim().toLowerCase();
  validaUsuario(u);
  const atual = await getUser(u);

  if (acao === 'criar') {
    if (atual) throw new HttpError(409, 'Esse usuário já existe.');
    validaSenha(senha);
    const n = String(nome || '').trim().slice(0, 80);
    if (!n) throw new HttpError(400, 'Informe o nome da pessoa.');
    const p = papel === 'vendedor' ? 'vendedor' : 'leitor';
    if (p === 'vendedor' && !VENDEDORES.includes(vendedor)) throw new HttpError(400, 'Escolha de qual vendedor são as vendas: ' + VENDEDORES.join(', ') + '.');
    await putUser(u, { nome: n, papel: p, ...(p === 'vendedor' ? { vendedor } : {}), ...hashPass(senha), trocar_senha: true, criado_em: new Date().toISOString(), criado_por: adm.usuario });
    return json({ ok: true });
  }
  if (!atual) throw new HttpError(404, 'Usuário não encontrado.');
  if (acao === 'redefinir') {
    validaSenha(senha);
    await putUser(u, { ...atual, ...hashPass(senha), trocar_senha: true, sessao_minima: Date.now() });
    return json({ ok: true });
  }
  if (acao === 'remover') {
    if (u === adm.usuario) throw new HttpError(400, 'Você não pode remover o próprio usuário.');
    if (atual.papel === 'admin') throw new HttpError(400, 'O administrador não pode ser removido.');
    await redis('HDEL', 'users', u);
    return json({ ok: true });
  }
  throw new HttpError(400, 'Ação desconhecida.');
});

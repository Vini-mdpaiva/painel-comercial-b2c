import { handle, json, corpo, mesmaOrigem, requireSession, putUser, hashPass, checkPass, validaSenha, sessionCookie, HttpError } from '../_lib.js';

// Troca a própria senha
export const POST = handle(async (req) => {
  mesmaOrigem(req);
  const s = await requireSession(req);
  const { atual, nova } = await corpo(req);
  if (!checkPass(atual, s)) throw new HttpError(400, 'A senha atual não confere.');
  validaSenha(nova);
  if (nova === atual) throw new HttpError(400, 'A nova senha precisa ser diferente da atual.');
  const { usuario, ...rec } = s;
  const agora = Date.now();
  await putUser(usuario, { ...rec, ...hashPass(nova), trocar_senha: false, sessao_minima: agora });
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(usuario) });
});

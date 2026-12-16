import { handle, json, requireSession, publico, VENDEDORES } from '../_lib.js';

export const GET = handle(async (req) => {
  const s = await requireSession(req, { portal: true });
  return json({ ...publico(s.usuario, s), vendedores: s.papel === 'admin' ? VENDEDORES : undefined });
});

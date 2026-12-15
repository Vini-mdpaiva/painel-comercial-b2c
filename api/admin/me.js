import { handle, json, requireSession, publico } from '../_lib.js';

export const GET = handle(async (req) => {
  const s = await requireSession(req);
  return json(publico(s.usuario, s));
});

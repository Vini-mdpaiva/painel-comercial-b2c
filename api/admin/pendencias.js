import { handle, json, requireSession, lerPendencias } from '../_lib.js';

// Lista nominal de contas pendentes (dados de clientes): só para quem fez login
export const GET = handle(async (req) => {
  await requireSession(req);
  const { gerado_em, linhas } = await lerPendencias();
  const contas = linhas.map((r) => ({ ...r, vidas_pendentes: +r.vidas_pendentes || 0 }));
  return json({ gerado_em, contas });
});

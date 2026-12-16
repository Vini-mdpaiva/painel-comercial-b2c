import { handle, json, requireSession, lerPendencias } from '../_lib.js';
import { chaveConta, lerPortal } from '../_vendas.js';

// Lista nominal de contas pendentes (dados de clientes): só para quem fez login na área do administrador
export const GET = handle(async (req) => {
  await requireSession(req);
  const [{ gerado_em, linhas }, { resolvidas }] = await Promise.all([lerPendencias(), lerPortal()]);
  const contas = linhas.map((r) => { const chave = chaveConta(r); return { ...r, vidas_pendentes: +r.vidas_pendentes || 0, chave, baixa: resolvidas[chave] || null }; });
  return json({ gerado_em, contas });
});

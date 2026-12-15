import { handle, json, lerPendencias, redis } from '../_lib.js';

// Diagnóstico sem dados: diz só se a configuração do servidor está completa
export const GET = handle(async () => {
  const out = { sessao: !!process.env.SESSION_SECRET, senha_inicial: !!process.env.ADMIN_INITIAL_PASSWORD, chave_dados: false, banco: false };
  try { await lerPendencias(); out.chave_dados = true; } catch { /* chave ausente ou errada */ }
  try { await redis('PING'); out.banco = true; } catch { /* banco não conectado */ }
  return json(out);
});

import { handle, json, requireSession, HttpError, VENDEDORES } from '../_lib.js';
import { montarPainel } from '../_vendas.js';

// Números do vendedor logado. O administrador pode ver o portal de qualquer vendedor com ?v=Nome.
export const GET = handle(async (req) => {
  const s = await requireSession(req, { portal: true });
  let v = s.vendedor;
  if (s.papel === 'admin') v = new URL(req.url).searchParams.get('v') || VENDEDORES[0];
  if (!VENDEDORES.includes(v)) throw new HttpError(403, 'Seu usuário ainda não está ligado a um vendedor. Fale com o administrador.');
  return json(await montarPainel(v));
});

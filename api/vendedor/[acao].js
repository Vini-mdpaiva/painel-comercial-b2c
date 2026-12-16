// Portal do vendedor: uma função só para todas as rotas (/api/vendedor/login, logout, me, painel, senha),
// para caber no limite de funções do plano do Vercel.
import { handle, json, clearCookie, fazerLogin, trocarSenha, requireSession, publico, HttpError, VENDEDORES } from '../_lib.js';
import { montarPainel } from '../_vendas.js';

const acao = (req) => new URL(req.url).pathname.split('/').filter(Boolean).pop();

export const POST = handle(async (req) => {
  switch (acao(req)) {
    case 'login': return fazerLogin(req, { portal: true });
    case 'senha': return trocarSenha(req, { portal: true });
    case 'logout': return json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
    default: throw new HttpError(404, 'Não encontrado.');
  }
});

export const GET = handle(async (req) => {
  const s = await requireSession(req, { portal: true });
  switch (acao(req)) {
    case 'me': return json({ ...publico(s.usuario, s), vendedores: s.papel === 'admin' ? VENDEDORES : undefined });
    case 'painel': {
      // O administrador pode ver o portal de qualquer vendedor com ?v=Nome.
      let v = s.vendedor;
      if (s.papel === 'admin') v = new URL(req.url).searchParams.get('v') || VENDEDORES[0];
      if (!VENDEDORES.includes(v)) throw new HttpError(403, 'Seu usuário ainda não está ligado a um vendedor. Fale com o administrador.');
      return json(await montarPainel(v));
    }
    default: throw new HttpError(404, 'Não encontrado.');
  }
});

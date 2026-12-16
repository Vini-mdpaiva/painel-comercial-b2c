// O painel é público (sem senha). A área do administrador (/admin e /api/admin) tem login próprio, com usuários no banco.
// Arquivos internos do repositório (lista criptografada, ferramentas, código das funções) não são servidos.
import { next } from '@vercel/functions';

export const config = { matcher: '/:path*' };

const BLOQUEADOS = ['/secure', '/tools', '/api/_lib', '/api/_vendas', '/middleware', '/package', '/vercel.json', '/README', '/page.html', '/.git'];

export default function middleware(request) {
  const { pathname } = new URL(request.url);
  if (BLOQUEADOS.some((p) => pathname === p || pathname.startsWith(p))) {
    return new Response('Não encontrado.', { status: 404 });
  }
  return next({ headers: { 'X-Robots-Tag': 'noindex' } });
}

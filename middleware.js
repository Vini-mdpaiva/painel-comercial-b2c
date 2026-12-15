// Protege o painel com usuário e senha (HTTP Basic Auth).
// Defina DASH_USER e DASH_PASS nas variáveis de ambiente do projeto no Vercel.
// A área do administrador (/admin e /api/admin) tem login próprio, com usuários no banco.
import { next } from '@vercel/functions';

export const config = { matcher: '/:path*' };

export default function middleware(request) {
  const { pathname } = new URL(request.url);
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/')) {
    return next({ headers: { 'X-Robots-Tag': 'noindex' } });
  }
  const user = process.env.DASH_USER;
  const pass = process.env.DASH_PASS;
  if (!user || !pass) {
    return new Response('Acesso não configurado: defina DASH_USER e DASH_PASS no Vercel.', { status: 503 });
  }
  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    try {
      const decoded = atob(auth.slice(6));
      const i = decoded.indexOf(':');
      if (decoded.slice(0, i) === user && decoded.slice(i + 1) === pass) {
        return next({ headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
      }
    } catch (e) { /* cabeçalho inválido */ }
  }
  return new Response('Acesso restrito à diretoria.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Painel comercial B2C", charset="UTF-8"' },
  });
}

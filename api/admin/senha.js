import { handle, trocarSenha } from '../_lib.js';

// Troca a própria senha
export const POST = handle((req) => trocarSenha(req));

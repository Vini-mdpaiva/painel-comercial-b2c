import { handle, trocarSenha } from '../_lib.js';

export const POST = handle((req) => trocarSenha(req, { portal: true }));

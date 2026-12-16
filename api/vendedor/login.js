import { handle, fazerLogin } from '../_lib.js';

export const POST = handle((req) => fazerLogin(req, { portal: true }));

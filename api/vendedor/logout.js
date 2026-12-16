import { handle, json, clearCookie } from '../_lib.js';

export const POST = handle(async () => json({ ok: true }, 200, { 'Set-Cookie': clearCookie }));

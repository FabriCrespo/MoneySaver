import type { APIRoute } from 'astro';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export const prerender = false;

const FILE = path.join(process.cwd(), 'data', 'db.json');
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** GET: devuelve data/db.json (o null si aún no existe). */
export const GET: APIRoute = async () => {
  try { return json(JSON.parse(await fs.readFile(FILE, 'utf8'))); } catch { return json(null); }
};

/** PUT: guarda el JSON completo de forma atómica (archivo temporal + rename). */
export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.transactions) || !Array.isArray(body.goals)) return json({ error: 'invalid' }, 400);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    const tmp = FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(body, null, 2), 'utf8');
    await fs.rename(tmp, FILE);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
};

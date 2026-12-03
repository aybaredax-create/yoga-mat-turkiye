import type { IncomingMessage, ServerResponse } from 'node:http';
import { CATALOG_PRODUCTS } from '../src/data/catalog.ts';

type ResLike = ServerResponse & {
  status?: (code: number) => ResLike;
  json?: (body: unknown) => void;
};

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const payload = { ok: true, catalogCount: CATALOG_PRODUCTS.length };
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

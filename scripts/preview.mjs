// Local preview only. Uses the real entry point, with assets on disk and rooms in RAM.
import { networkInterfaces } from 'node:os';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { OpeningRoom } from '../avatar-worker.mjs';

const root = fileURLToPath(new URL('../avatar-static/', import.meta.url));
const types = {'.js':'text/javascript', '.css':'text/css', '.html':'text/html',
  '.ttf':'font/ttf','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png',
  '.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.pdf':'application/pdf'};
const rooms = new Map();
function makeRoom() {
  let data, queue = Promise.resolve();
  const storage = {
    transaction(fn) {
      const result = queue.then(async () => {
        let copy = structuredClone(data);
        const value = await fn({get:async () => copy, put:async (_,v) => {copy=v;}});
        data = copy;
        return value;
      });
      queue = result.catch(() => {});
      return result;
    }
  };
  const room = new OpeningRoom({storage});
  return {fetch:(req,opts) => room.fetch(new Request(req,opts))};
}
const env = {
  OPENING_ROOM: {idFromName:id => id, get(id) {
    if (!rooms.has(id)) rooms.set(id,makeRoom());
    return rooms.get(id);
  }},
  AVATAR_ASSETS: {async fetch(req) {
    const file = resolve(root,'.'+decodeURIComponent(new URL(req.url).pathname));
    if (file.startsWith(root) && !file.includes(sep+'.')) {
      try {
        return new Response(await readFile(file),{headers:{'Content-Type':types[extname(file)]||'application/octet-stream'}});
      } catch {}
    }
    return new Response('Not found',{status:404});
  }}
};
const port = Number(process.env.PORT || 8787);
// Only expose a LAN interface when explicitly requested by the person running the preview.
const lan = process.argv[2] === '--lan';
const hosts = Object.values(lan ? networkInterfaces() : {}).flat()
  .filter(n => n.family === 'IPv4' && !n.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))
  .map(n => n.address);
const host = lan ? process.argv[3] || hosts[0] : '127.0.0.1';
if (!host || (host !== '127.0.0.1' && !hosts.includes(host))) {
  throw new Error('Укажите локальный IPv4 компьютера после --lan. Доступны ' + hosts.join(', '));
}
const origin = 'http://' + host + ':' + port;
createServer(async (req,res) => {
  try {
    if (req.headers.host !== new URL(origin).host || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }
    const request = new Request(origin+req.url,{method:req.method,headers:req.headers,
      ...(req.method==='POST'?{body:req,duplex:'half'}:{})});
    const reply = await worker.fetch(request,env,{});
    if (req.method === 'POST' && req.url === '/api/opening/rooms' && reply.ok) {
      console.log('Вход игрока — ' + (await reply.clone().json()).links[0]);
    }
    res.writeHead(reply.status,Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  } catch (e) {console.error(e);res.writeHead(500).end();}
}).listen(port,host,()=>console.log(origin));

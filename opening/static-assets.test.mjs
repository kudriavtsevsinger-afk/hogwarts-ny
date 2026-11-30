import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import worker from '../avatar-worker.mjs';

const assetsRoot=new URL('../avatar-static/',import.meta.url);
const page=await readFile(new URL('opening/index.html',assetsRoot),'utf8');
const resources=[...page.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map(m=>m[1]);
function setup(){
 const requests=[];
 const env={AVATAR_ASSETS:{async fetch(request){
  const url=new URL(request.url);requests.push(url);
  try{
   const body=await readFile(new URL('.'+url.pathname,assetsRoot),'utf8');
   const type=url.pathname.endsWith('.js')?'text/javascript':url.pathname.endsWith('.css')?'text/css':'text/html';
   return new Response(body,{headers:{'content-type':type}});
  }catch(error){if(error.code==='ENOENT')return new Response('Not found',{status:404});throw error;}
 }}};
 return{env,requests};
}
test('production entry serves every HTML script and stylesheet as its actual asset',async()=>{
 assert(resources.some(s=>s.startsWith('/act3.js?')));
 assert(resources.some(s=>s.startsWith('/endgame.js?')));
 for(const resource of resources){
  const {env,requests}=setup(),url=new URL(resource,'https://game.test');
  const response=await worker.fetch(new Request(url),env,{});
  assert.equal(response.status,200,resource);
  assert.equal(requests[0].pathname,'/opening'+url.pathname,resource);
  assert.equal(requests[0].search,url.search,'asset version must survive rewriting');
  const body=await response.text();
  assert.equal(body,await readFile(new URL('opening'+url.pathname,assetsRoot),'utf8'));
  assert(!body.trimStart().startsWith('<!doctype'),'HTML must never be returned for '+resource);
  if(url.pathname.endsWith('.js')){
   assert.match(response.headers.get('content-type'),/javascript/);
   new Script(body,{filename:resource});
  }else assert.match(response.headers.get('content-type'),/css/);
 }
});
test('missing root scripts return 404 instead of the game HTML',async()=>{
 const {env}=setup();const response=await worker.fetch(new Request('https://game.test/missing-act.js?v=test'),env,{});
 assert.equal(response.status,404);
 assert.equal(await response.text(),'Not found');
});
test('game entry still serves the opening page',async()=>{
 const {env}=setup();const response=await worker.fetch(new Request('https://game.test/?room=123456'),env,{});
 assert.equal(response.status,200);assert.equal(await response.text(),page);
});

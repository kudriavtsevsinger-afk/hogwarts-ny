import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sceneSequence} from './scene01.mjs';
import {ACT1_SCRIPT} from './act1-script.mjs';
import {STEPS as ACT2} from './act2.mjs';
import {STEPS as ACT3} from './act3-script.mjs';
import {ACT4,FINALE} from './endgame-script.mjs';
const lines=JSON.parse(fs.readFileSync(new URL('../docs/production/voice-lines.json',import.meta.url),'utf8'));
test('voice manifest has continuous unique numbers and preserves source dialogue',()=>{
 assert.deepEqual(lines.map(x=>x.number),Array.from({length:lines.length},(_,i)=>i+1));
 for(const x of lines){assert.equal(x.file,String(x.number).padStart(3,'0')+'.wav');assert(x.performance.includes('['));assert.equal(x.performance.replace(/\[[^\]]+\]\s*/g,'').trim(),x.text.trim());}
 const cast={oleg:'Олег',sima:'Сима',masha:'Маша',vanya:'Ваня',liza:'Лиза',amina:'Амина'};
 const chapters={prologue:sceneSequence(Object.keys(cast),cast,{}),act1:ACT1_SCRIPT,act2:ACT2,act3:ACT3,act4:ACT4,finale:FINALE};
 for(const [part,steps] of Object.entries(chapters))for(const s of steps){if(!s.speaker||!s.text||s.id.startsWith('introduction-')||s.id.startsWith('castle-question'))continue;
 assert(lines.some(x=>x.part===part&&x.text===s.text),`Missing spoken line ${part}:${s.id}`);}
 assert.equal(lines[12].status,'Исключена из игры');
 for(const s of chapters.prologue.filter(s=>s.voiceNumber))assert.equal(lines[s.voiceNumber-1].text,s.text);
});
test('all cinematic expression sheets and existing player expressions are included',()=>{
 for(const id of ['sprout','pince','vendor','caretaker','conductor','filch','peeves','cornelius','broom','leticia','thorn','portrait'])assert(fs.statSync(new URL('../avatar-static/opening/art/emotions/'+id+'.webp',import.meta.url)).size>1000,id);
 for(const id of ['oleg','sima','masha','vanya','liza','amina'])for(const mood of ['neutral','smile','concerned','surprised'])assert(fs.statSync(new URL('../avatar-static/portraits/'+id+'-'+mood+'.webp',import.meta.url)).size>1000,id+':'+mood);
});

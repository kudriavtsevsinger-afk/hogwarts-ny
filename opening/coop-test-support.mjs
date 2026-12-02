// Test driver uses both players' private views, as spoken clues would be shared at the table.
export function moveCoop(g){
 const c=g.r.endgame.coop,ids=g.ids;
 const act=(id,op,data={})=>{g.t=Math.max(g.t,c.cooldowns[id]||0);g.act(id,'coop',{op,epoch:c.epoch,...data});};
 if(['brief','retry'].includes(c.mode)){for(const id of ids)act(id,'ready');return;}
 if(['countdown','cleared'].includes(c.mode)){g.t=c.until;g.tick();return;}
 if(c.kind==='relay'){const task=ids.map(id=>g.view(id).endgame.coop.order).find(t=>!c.done.includes(t.target));act(task.target,'control',{value:task.value});}
 else if(c.kind==='luggage'){
  const p=c.parcels.find(p=>!p.loaded);
  if(p.holder!==p.owner)act(p.holder,'pass',{parcel:p.id,target:p.owner});else act(p.owner,'load',{parcel:p.id});
 }else if(c.kind==='patronus'){
  const id=ids.find(id=>!c.done.includes(id));
  if(!c.shields[id]){const donor=ids.find(x=>x!==id)||id;if(c.energy[donor]<1)act(donor,'charge');else act(donor,'shield',{target:id});}
  else if(c.energy[id]<3)act(id,'charge');
  else {const clue=ids.map(x=>g.view(x).endgame.coop.clue).find(t=>t.target===id);act(id,'cast',{rune:clue.rune});}
 }else if(c.kind==='unison'){for(const id of ids)act(id,'unite');}
}

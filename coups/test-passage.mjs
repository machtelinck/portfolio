import test from "node:test";
import assert from "node:assert/strict";
import {lancerPassage} from "./passage.mjs";
import {examples} from "./data.mjs";
import {evaluer} from "./repertoire/evaluer.mjs";
function simulation({debut=1,fin=3,total=5}={}){
  const frames=[],queue=[];
  const cancel=lancerPassage({debut,fin,total,
    afficher:(...f)=>frames.push(f),terminer:()=>frames.push("fin"),
    programmer:fn=>{queue.push(fn);return fn;},
    annuler:fn=>{const i=queue.indexOf(fn);if(i>=0)queue.splice(i,1);}
  });
  return {frames,queue,cancel,jouer(){while(queue.length)queue.shift()();}};
}
test("D'abord le damier avant l'offre, puis les trois demi-coups, sans conversion",()=>{
  const s=simulation();
  assert.deepEqual(s.frames,[[0,false,true]]);
  s.jouer();
  assert.deepEqual(s.frames,[[0,false,true],[1,true,false],[2,true,false],[3,true,false],"fin"]);
});
test("Un passage intérieur démarre exactement après le demi-coup précédent",()=>{
  const s=simulation({debut:3,fin:7,total:9});s.jouer();
  assert.deepEqual(s.frames.map(s=>Array.isArray(s)?s[0]:s),[2,3,4,5,6,7,"fin"]);
});
test("Une navigation ou une pause annule les coups programmés",()=>{
  const s=simulation();s.queue.shift()();s.cancel();s.jouer();
  assert.deepEqual(s.frames,[[0,false,true],[1,true,false]]);
  assert.equal(simulation({debut:4,fin:3}).cancel,null);
});
test("La preuve des thèmes Napoléon et double-bis inclut le premier placement",()=>{
  const extrait=(id,numero)=>{
    const ex=examples.find(x=>x.id===id);
    const m=evaluer(ex.moves).motifs.find(m=>m.numero===numero);
    return [m.debut,m.fin];
  };
  assert.deepEqual(extrait("direct-i",1),[1,3]);
  assert.deepEqual(extrait("nap-i",2),[1,5]);
  assert.deepEqual(extrait("bis-i",3),[3,7]);
});

import test from "node:test";
import assert from "node:assert/strict";
import {classify} from "./classifieur.mjs";
import {examples} from "./data.mjs";

for(const ex of examples) test(ex.id,()=>{
  const results=classify(ex.moves);
  assert.deepEqual([...new Set(results.map(m=>m.id))],[ex.expected]);
  assert(results.every(m=>m.end>=m.start+2));
});
test("la solution interrompue avant la reprise n'a pas d'étiquette",()=>{
  assert.deepEqual(classify(examples[0].moves.slice(0,2)),[]);
});
test("les étiquettes du corpus sont ignorées par le moteur",()=>{
  const ex=examples[2];
  const frames=ex.moves.map(m=>({...m,expected:"direct",id:"direct-i"}));
  assert.equal(classify(frames)[0].id,"napoleon");
});
test("la règle doit lire le nombre réel de pièces sacrifiées",()=>{
  const ex=examples.find(x=>x.id==="bis-i");
  const frames=structuredClone(ex.moves);
  frames[3].captured.pop();
  assert(!classify(frames).some(m=>m.id==="double-bis"));
});
test("une rotation avec échange des couleurs ne change pas les règles",()=>{
  const turn = s=>s==="W"?"B":"W";
  const fen = f=>{
    const [t,w,b]=f.split(":");
    const rot=v=>v.replace(/\d+/g,n=>String(51-Number(n)));
    return `${turn(t)}:W${rot(b.slice(1))}:B${rot(w.slice(1))}`;
  }
  for(const ex of examples){
    const rotate=m=>({...m,before:fen(m.before),after:fen(m.after),
      route:m.route.map(n=>51-n),captured:m.captured.map(n=>51-n)});
    assert.equal(classify(ex.moves.map(rotate))[0]?.id,ex.expected);
  }
});

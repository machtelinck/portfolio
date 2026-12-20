import test from "node:test";
import assert from "node:assert/strict";
import {classify, themes, majoritaire} from "./classifieur.mjs";
import {examples} from "./data.mjs";

for(const ex of examples) test(ex.id,()=>{
  const results=classify(ex.moves);
  // Régression: les deux solutions complètes de la planche 1 sont plus longues.
  // Les formes nommées en exactement trois demi-coups gardent leur autre étiquette.
  const aussiDirect=["normand-1","normand-renverse-1","kleute-renverse-1"];
  const expected=ex.expected==="direct"?[]:aussiDirect.includes(ex.id)?["direct",ex.expected]:[ex.expected];
  assert.deepEqual([...new Set(results.map(m=>m.id))],expected);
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
      route:m.route.map(n=>51-n),captured:m.captured.map(n=>51-n),
      offers:m.offers.map(o=>({origin:51-o.origin,victims:o.victims.map(n=>51-n)}))});
    assert.deepEqual(classify(ex.moves.map(rotate)).map(m=>m.id),classify(ex.moves).map(m=>m.id),ex.id);
  }
});
test("chaque thème a une fiche sourcée et un exemple au moins",()=>{
  assert.equal(Object.keys(themes).length,10);
  for(const [id,t] of Object.entries(themes)){
    assert.equal(t.page,t.number+9);
    assert(t.definition&&t.rule&&t.limit&&examples.some(e=>e.expected===id));
  }
});
for(const [id,t] of Object.entries(themes)) {
  const source=examples.find(e=>e.expected===id);
  const example=id==="direct"?{...source,moves:source.moves.slice(0,3)}:source;
  test(`nº ${t.number} : sans la reprise, le motif n'est pas annoncé à ce passage`,()=>{
    const hit=classify(example.moves).find(m=>m.id===id);
    assert(hit);
    assert(!classify(example.moves.slice(0,hit.end)).some(m=>m.id===id&&m.end===hit.end));
  });
  if(t.number<4)continue;
  test(`nº ${t.number} : sans prise concurrente inférieure, la règle majoritaire s'abstient`,()=>{
    const match=classify(example.moves).find(m=>m.id===id);
    const [setup,reply,payoff]=example.moves.slice(match.end-2,match.end+1);
    const otherOrigin=payoff.captured.find((s,i)=>i<2&&s!==reply.route.at(-1));
    const without={...reply,offers:reply.offers.filter(o=>o.origin!==otherOrigin)};
    assert.equal(majoritaire(setup,without,payoff),null);
    const tied={...reply,offers:[...reply.offers,{origin:otherOrigin,victims:reply.captured}]};
    assert.equal(majoritaire(setup,tied,payoff),null);
  });
}

import test from "node:test";
import assert from "node:assert/strict";
import {examples} from "../data.mjs";
import {estCoupDirect} from "../coup-direct.mjs";
import {evaluer,comparer} from "./evaluer.mjs";
const [i,ii]=examples;
const bref=i.moves.slice(0,3);
const hasDirect=r=>r.motifs.some(m=>m.numero===1);
test("Don du premier coup, prise et reprise terminent une ligne en trois temps",()=>{
  assert.equal(estCoupDirect(bref),true);
  assert(hasDirect(evaluer(bref)));
});
test("La planche 1-I sépare la combinaison de la reprise du rafleur et de la conversion",()=>{
  assert.deepEqual(i.moves.map(m=>m.notation),["34-30","25x34","40x9","3x14","35-30"]);
  assert.equal(estCoupDirect(i.moves),true);
  const r=evaluer(i.moves);
  assert.equal(comparer(r,1),"retrouve");
  assert.equal(r.motifs.find(m=>m.numero===1).fin,3);
});
test("Une reprise tardive ne suffit pas : la planche 1-II reste à expliquer",()=>{
  assert.equal(estCoupDirect(ii.moves),false);
  assert(!hasDirect(evaluer(ii.moves)));
  assert.equal(comparer(evaluer(ii.moves),1),"ecart");
});
test("Ne pas assimiler n’importe quelle nouvelle série de prises à une conversion",()=>{
  const secondeRafle=structuredClone(i.moves);
  secondeRafle[4].captured=[40];
  assert.equal(estCoupDirect(secondeRafle),null);
  assert.equal(comparer(evaluer(secondeRafle),1),"indetermine");
  const autrePrise=structuredClone(i.moves);
  autrePrise[3].captured=[41];
  assert.equal(estCoupDirect(autrePrise),null);
});
test("La prise doit porter sur le pion donné, et la reprise sur le preneur",()=>{
  const sansDon=structuredClone(bref);
  sansDon[1].captured=[12];
  const sansReprise=structuredClone(bref);
  sansReprise[2].captured=[11];
  for(const moves of [sansDon,sansReprise])assert.equal(estCoupDirect(moves),false);
});
test("Un extrait partiel n’est pas assimilé à une ligne terminée",()=>{
  assert.equal(estCoupDirect(bref,{complete:false}),null);
  const r=evaluer(bref,{complete:false});
  assert(!hasDirect(r));
  assert.equal(comparer(r,1,"Rejeu partiel"),"indetermine");
});
test("Un autre thème peut coexister, mais un motif direct incident disparaît",()=>{
  const parId=id=>examples.find(e=>e.id===id).moves;
  const ids=id=>evaluer(parId(id)).motifs.map(m=>m.numero);
  assert(ids("normand-1").includes(1)&&ids("normand-1").includes(4));
  assert(!ids("ariane-1").includes(1));
});

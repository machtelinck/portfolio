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
test("La reprise à la fin ou au début d’une solution plus longue ne suffit pas",()=>{
  for (const {moves} of [i,ii]) {
    assert.equal(estCoupDirect(moves),false);
    assert(!hasDirect(evaluer(moves)));
    assert.equal(comparer(evaluer(moves),1),"ecart");
  }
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

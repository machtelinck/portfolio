import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync as lire} from "node:fs";
import {reconstruire} from "./reindexer.mjs";
import {branches} from "./combinaisons.mjs";
import {pieces} from "./geometrie.mjs";
import {evaluer,comparer} from "./evaluer.mjs";

const json=f=>JSON.parse(lire(new URL(f,import.meta.url)));
const {index}=json("./index-corpus.json");
const groupes=[6,7,8,9,10].map(n=>json("./positions/"+String(n).padStart(2,"0")+".json"));
const position=id=>reconstruire(groupes[Math.ceil(Number(id.match(/^d(\d+)/)[1])/10)-6][id]);
const trouve=(id,n)=> {
 const {moves,note}=position(id);
 return evaluer(moves,{complete:!note}).motifs.find(m=>m.numero===n);
};
const ids=["d51-1","d52-1","d53-3","d54-1","d55-1","d56-1","d57-1","d58-1","d59-3","d60-2","d61-1","d62-2","d63-1","d64-1","d65-1","d66-1","d67-2","d68-1","d69-1","d70-1","d71-1","d72-1","d73-1","d74-1","d75-1","d76-1","d77-2","d78-1","d79-2","d80-1","d81-1","d82-1","d83-3","d84-1","d85-1","d86-1","d87-1","d88-1","d89-1","d90-1","d91-1","d92-2","d93-1","d94-1","d95-1","d96-1","d97-1","d98-2","d99-4","d100-3"];
ids.forEach((id,j)=>test("Thème "+(j+51)+" : un passage calculé sans référence du livret",()=>{
 const n=j+51,{moves}=position(id),m=trouve(id,n);
 assert(m?.detail);
 assert(m.debut>=1&&m.fin>m.debut&&m.fin<=moves.length);
}));
test("Africain et collage classique : une victime commune change la famille",()=>{
 assert(trouve("d51-1",51));assert(!trouve("d51-1",52));
 assert(trouve("d52-1",52));assert(!trouve("d52-1",51));
});
test("Collage à la découverte : la dame bloque réellement la suite de la prise",()=>{
 const {moves}=position("d53-3"),b=pieces(moves[3].before);
 const longeur=(p)=>Math.max(0,...branches(p,"B").filter(t=>t.origin===27).map(t=>t.victims.length));
 assert.equal(longeur(b),1);b.delete(49);assert.equal(longeur(b),2);
});
test("Trappe en tiroir, percée et croisée : trois départs différents",()=>{
 const t=trouve("d84-1",84),p=trouve("d85-1",85),c=trouve("d86-1",86);
 assert.deepEqual(t.geometrie.paliers,[{c:17,demiCoup:2}]);
 assert.deepEqual(p.geometrie.paliers,[{c:31,demiCoup:3}]);
 assert.deepEqual(c.geometrie.paliers,[{c:34,demiCoup:2}]);
 assert(!trouve("d85-1",84));assert(!trouve("d86-1",85));
});
test("Bras de lunette : Fankhauser se distingue de Labrosse",()=>{
 assert(trouve("d72-2",72));assert(!trouve("d72-2",73));
 assert(trouve("d73-1",73));assert(!trouve("d73-1",72));
});
test("Coup trompeur : une pièce doit reprendre après l'interposition de la rafle",()=>{
 const {moves}=position("d78-1"), m=trouve("d78-1",78);
 assert.deepEqual([m.debut,m.fin],[3,7]);
 assert(!evaluer(moves.slice(0,5)).motifs.some(n=>n.numero===78));
});
test("Levier et double-atout gardent les trois rapports de priorité",()=>{
 for (const [id,n,etat] of [["d93-1",93,"minoritaire"],["d94-1",94,"majoritaire"],["d95-1",95,"à égalité"],
   ["d96-1",96,"minoritaire"],["d97-1",97,"majoritaire"],["d98-2",98,"à égalité"]]){
   assert(trouve(id,n)?.detail.includes(etat),id);
 }
});
test("Un préfixe commun peut prouver les ciseaux, pas la fin de la solution",()=>{
 const {moves,note}=position("d99-4");
 assert.equal(moves.length,5);assert.match(note,/début commun/);
 assert.equal(trouve("d99-4",99).fin,2);
});
test("La priorité majoritaire reconstruite correspond aux prises des 1 360 demi-coups publiés de la série",()=>{
 let count=0;
 for(const g of groupes)for(const d of Object.values(g))for(const m of reconstruire(d).moves){
  const options=branches(pieces(m.before),m.before[0]);
  assert(options);
  assert.equal(Math.max(0,...options.map(o=>o.victims.length)),m.captured.length,m.before);
  count++;
 }
 assert.equal(count,1360);
});
test("Vérification du calcul et du statut sur les 190 exemples du lot",()=>{
 const cases=index.filter(x=>x.theme>=51&&x.theme<=100);
 assert.equal(cases.length,190);
 for(const ref of cases){
  const {moves,note}=position(ref.id);
  const r=moves.length?evaluer(moves,{complete:!note}):null;
  assert.deepEqual(r?.motifs.map(m=>m.numero)??[],ref.motifs,ref.id);
  assert.equal(comparer(r,ref.theme,note),ref.statut,ref.id);
 }
 assert.equal(cases.filter(r=>r.statut==="retrouve").length,114);
 assert.equal(cases.filter(r=>r.statut==="rejeu").length,44);
});

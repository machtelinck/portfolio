import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync as lire} from "node:fs";
import {reconstruire} from "./reindexer.mjs";
import {evaluer,comparer} from "./evaluer.mjs";

const json=f=>JSON.parse(lire(new URL(f,import.meta.url)));
const {index}=json("./index-corpus.json");
const groupes=[4,5].map(n=>json("./positions/0"+n+".json"));
const position=id=>reconstruire(groupes[Number(id.match(/^d(\d+)/)[1])>40?1:0][id]);
const trouve=(id,n)=>evaluer(position(id).moves).motifs.find(m=>m.numero===n);
const ids=["d31-2","d32-1","d33-1","d34-3","d35-1","d36-1","d37-1","d38-1","d39-1","d40-1","d41-2","d42-1","d43-2","d44-1","d45-1","d46-1","d47-1","d48-1","d49-2","d50-1"];
ids.forEach((id,j)=>test("Thème "+(j+31)+" : preuve calculée sans étiquette de référence",()=>{
 const n=j+31,{moves}=position(id),m=trouve(id,n);
 assert(m?.detail);
 assert(m.debut>=1&&m.fin>m.debut&&m.fin<=moves.length);
 assert(!evaluer(moves.slice(0,m.fin-1)).motifs.some(x=>x.numero===n));
}));

test("Mazette : le palier doit se libérer sur le trajet effectivement rejoué",()=>{
 const m=trouve("d35-1",35);
 assert.deepEqual(m.geometrie.paliers,[{c:23,rang:1,demiCoup:2,genre:"tiroir"}]);
 const m2=trouve("d35-3",35);
 assert(m2.geometrie.paliers.some(p=>p.c===34&&p.genre==="percée"));
});
test("Boulanger inversé : l’ordre des paliers est inverse",()=>{
 assert.deepEqual(trouve("d37-1",37).geometrie.paliers.map(p=>p.rang),[1,2]);
 assert.deepEqual(trouve("d38-1",38).geometrie.paliers.map(p=>p.rang),[2,1]);
 assert(!trouve("d37-1",38));assert(!trouve("d38-1",37));
});
test("Philippe : le placement s’inverse par rapport au dégagement",()=>{
 assert(trouve("d42-1",42));assert(!trouve("d42-1",45));
 assert(trouve("d45-1",45));assert(!trouve("d45-1",42));
});
test("Tiroir et perceuse : le déplacement adverse et la prise alliée ne se confondent pas",()=>{
 assert.equal(trouve("d47-1",47).geometrie.paliers[0].genre,"tiroir");
 assert.equal(trouve("d48-1",48).geometrie.paliers[0].genre,"percée");
 assert(!trouve("d47-1",48));assert(!trouve("d48-1",47));
});
test("Double-tiroir : rejouer les trois rafles jusqu’à la dernière, même si elle est simple",()=>{
 const m=trouve("d50-1",50);
 assert.deepEqual([m.debut,m.fin],[9,13]);
 assert.deepEqual(m.geometrie.paliers.map(p=>p.c),[9,4]);
});
test("Bonnard VI : la variante alignée n’est pas un positif attendu",()=>{
 assert(index.find(r=>r.id==="d40-6").contraste);
 assert(!trouve("d40-6",40));
});
test("La comparaison couvre les 80 lignes, y compris les relectures manquantes",()=>{
 const cases=index.filter(x=>x.theme>=31&&x.theme<=50);
 assert.equal(cases.length,80);
 for(const ref of cases){
  const {moves,note}=position(ref.id);
  const r=moves.length?evaluer(moves,{complete:!note}):null;
  assert.deepEqual(r?.motifs.map(m=>m.numero)??[],ref.motifs,ref.id);
  assert.equal(comparer(r,ref.theme,note),ref.statut,ref.id);
 }
 assert.equal(cases.filter(r=>r.statut==="retrouve").length,62);
 assert.equal(cases.filter(r=>r.statut==="rejeu").length,13);
});

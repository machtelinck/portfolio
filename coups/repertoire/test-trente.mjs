import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync as lire} from "node:fs";
import {reconstruire} from "./reindexer.mjs";
import {evaluer,comparer} from "./evaluer.mjs";

const json=f=>JSON.parse(lire(new URL(f,import.meta.url)));
const {index}=json("./index-corpus.json");
const groupes=[2,3].map(n=>json("./positions/0"+n+".json"));
const cas=id=>reconstruire(groupes[Number(id.match(/^d(\d+)/)[1])>20?1:0][id]);
const motif=(id,n)=>evaluer(cas(id).moves).motifs.find(m=>m.numero===n);
const ids=["d16-1","d17-1","d18-2","d19-1","d20-2","d21-2","d22-1","d23-1","d24-1","d25-1","d26-1","d27-1","d28-1","d29-1","d30-1"];
ids.forEach((id,j)=>test("Thème "+(j+16)+" : calcul sans fournir l’étiquette de référence",()=>{
 const n=j+16, {moves}=cas(id), m=motif(id,n);
 assert(m?.detail);
 assert(m.debut>=1&&m.fin>m.debut&&m.fin<=moves.length);
 assert(!evaluer(moves.slice(0,m.fin-1)).motifs.some(x=>x.numero===n),"Le passage ne suffit pas sans sa fin.");
}));

test("Balltrap : le passage contient les deux rafles",()=>{
 const {debut,fin}=motif("d20-2",20);
 assert.deepEqual([debut,fin],[5,9]);
});
test("Deux pièces symétriques, deux thèmes différents : qui est entré au contact ?",()=>{
 assert.deepEqual([motif("d26-1",26).debut,motif("d27-1",27).debut],[3,8]);
 assert(!motif("d26-1",27));assert(!motif("d27-1",26));
});
test("Un pion qui ne peut prendre que le rafleur n’est pas un concurrent mutuel de Jarnac",()=>{
 assert(motif("d23-2",23));
 assert(!motif("d23-2",13));
 assert(motif("d28-2",28));
 assert(!motif("d28-2",10));
});
test("Lunette alignée : attendre que la deuxième offre soit prise",()=>{
 const {debut,fin}=motif("d29-1",29);
 assert.deepEqual([debut,fin],[1,6]);
 assert(!motif("d28-1",29));
});
test("Assommoir : preuve depuis le placement du premier chaînon",()=>{
 const {debut,fin}=motif("d30-1",30);
 assert.deepEqual([debut,fin],[5,9]);
 assert(!motif("d17-1",30));
});
test("L’index des 16 à 30 reflète la lecture du navigateur, sans combler les reprises manquantes",()=>{
 const cases=index.filter(x=>x.theme>=16&&x.theme<=30);
 for(const ref of cases){
  const {moves,note}=cas(ref.id);
  const r=moves.length?evaluer(moves,{complete:!note}):null;
  assert.deepEqual(r?.motifs.map(m=>m.numero)??[],ref.motifs,ref.id);
  assert.equal(comparer(r,ref.theme,note),ref.statut,ref.id);
 }
 assert.equal(cases.filter(r=>r.statut==="retrouve").length,38);
 assert.equal(cases.filter(r=>r.statut==="rejeu").length,15);
 assert.equal(cases.find(r=>r.id==="d19-3").statut,"indetermine");
});

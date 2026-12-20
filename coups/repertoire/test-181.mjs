import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync as lire} from "node:fs";
import {reconstruire} from "./reindexer.mjs";
import {evaluer,comparer} from "./evaluer.mjs";
import {REGLES} from "./regles.mjs";
import {captureForcee,pieces} from "./plateau181.mjs";
const json=f=>JSON.parse(lire(new URL(f,import.meta.url)));
const {index}=json("./index-corpus.json");
const groupes=Array.from({length:9},(_,i)=>json("./positions/"+(11+i)+".json"));
const position=id=>reconstruire(groupes[Math.ceil(Number(id.match(/^d(\d+)/)[1])/10)-11][id]);
const calc=id=>{const {moves,note}=position(id);return evaluer(moves,{complete:!note});};
const trouve=(id,n)=>calc(id).motifs.find(m=>m.numero===n);
const ids=[[101,"d101-2"],[102,"d102-3"],[103,"d103-1"],[104,"d104-1"],[105,"d105-1"],[106,"d106-1"],[107,"d107-1"],[108,"d108-1"],[109,"d109-1"],[110,"d110-1"],[111,"d111-2"],[112,"d112-1"],[113,"d113-3"],[114,"d114-1"],[115,"d115-1"],[116,"d116-1"],[117,"d117-5"],[118,"d118-3"],[121,"d121-1"],[122,"d122-2"],[123,"d123-1"],[124,"d124-1"],[125,"d125-1"],[126,"d126-2"],[127,"d127-1"],[128,"d128-2"],[133,"d133-3"],[134,"d134-1"],[135,"d135-1"],[136,"d136-1"],[137,"d137-1"],[138,"d138-2"],[139,"d139-1"],[140,"d140-1"],[141,"d141-1"],[142,"d142-1"],[143,"d143-1"],[144,"d144-1"],[145,"d145-1"],[146,"d146-1"],[147,"d147-1"],[148,"d148-2"],[149,"d149-1"],[150,"d150-1"],[151,"d151-2"],[152,"d152-6"],[153,"d153-4"],[154,"d154-2"],[155,"d155-2"],[156,"d156-1"],[157,"d157-4"],[158,"d158-3"],[161,"d161-1"],[162,"d162-1"],[163,"d163-1"],[164,"d164-1"],[165,"d165-2"],[166,"d166-1"],[167,"d167-1"],[168,"d168-1"],[169,"d169-1"],[170,"d170-1"],[171,"d171-1"],[172,"d172-1"],[173,"d173-1"],[174,"d174-1"],[175,"d175-4"],[176,"d176-1"],[177,"d177-1"],[178,"d178-1"],[179,"d179-1"],[180,"d180-1"],[181,"d181-1"]];
for(const [n,id] of ids)test("Thème "+n+" : témoin sans étiquette de référence",()=>{
 const m=trouve(id,n);assert(m,id);
 assert(m.debut>=1&&m.fin>=m.debut&&m.fin<=position(id).moves.length);
 if(n!==180)assert(m.detail);
});
test("Express : les quatre offres suffisent à la fenêtre de preuve",()=>{
 const m=trouve("d181-1",181);assert.deepEqual([m.debut,m.fin],[1,8]);
 assert(!evaluer(position("d181-1").moves.slice(0,7)).motifs.some(m=>m.numero===181));
});
test("Noria et moulin : ne pas inventer un parcours après le préfixe",()=>{
 for(const [id,n] of [["d174-1",174],["d175-4",175]]){
  const c=position(id);
  assert.match(c.note,/début commun/);
  const x=trouve(id,n);assert.equal(x.fin,c.moves.length);
  assert.match(x.detail,/deux tours complets légaux/);
 }
});
test("Vérification de capture : budget épuisé = indéterminé, pas réfutation",()=>{
 const p=pieces("W:W32:B27");
 assert.equal(captureForcee(p,"W","W",27,1),true);
 assert.equal(captureForcee(p,"W","W",27,0),null);
 assert.equal(captureForcee(p,"W","W",27,1,0),null);
});
test("Périmètre et résultats reproductibles sur les nouvelles planches",()=>{
 assert.equal(Object.keys(REGLES).length,181);
 assert.equal(index.length,700);
 assert(index.every(x=>x.theme<=181&&x.motifs.every(n=>n<=181)));
 const cas=index.filter(x=>x.theme>=101);
 assert.equal(cas.length,323);
 const bilan={};
 for(const ref of cas){
  const {moves,note}=position(ref.id);
  const r=moves.length?evaluer(moves,{complete:!note}):null;
  assert.deepEqual(r?.motifs.map(m=>m.numero)??[],ref.motifs,ref.id);
  const statut=comparer(r,ref.theme,note);
  assert.equal(statut,ref.statut,ref.id);
  bilan[statut]=(bilan[statut]??0)+1;
 }
 assert.deepEqual(bilan,{retrouve:184,indetermine:113,rejeu:26});
 const sans=Array.from({length:81},(_,k)=>101+k).filter(n=>!cas.some(x=>x.theme===n&&x.statut==="retrouve"));
 assert.deepEqual(sans,[119,120,129,130,131,132,159,160]);
});

import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync as lire} from "node:fs";
import {lunettes,entreeLunette,pieces,prisesLocales} from "./geometrie.mjs";
import {evaluer} from "./evaluer.mjs";
const catalogue=JSON.parse(lire(new URL("./index-corpus.json",import.meta.url))).index;
function cas(id){
 const numero=Number(id.match(/^d(\d+)/)[1]);
 const nom=String(Math.ceil(numero/10)).padStart(2,"0");
 const groupe=JSON.parse(lire(new URL("./positions/"+nom+".json",import.meta.url)));
 const [fen,,note,plans]=groupe[id];let prec=fen;
 const moves=plans.map(([after,route,captured,offres])=>{
  const m={before:prec,after,route,captured,offers:offres.map(([origin,victims])=>({origin,victims}))};prec=after;return m;
 });
 return {fen,moves,note};
}
test("Lunettes simple et bicolore à partir des exemples pédagogiques FFJD",()=>{
 const a=lunettes("W:W18:B8,19");
 assert(a.some(x=>x.centre===13&&x.type==="simple"&&x.bords.includes(8)&&x.bords.includes(19)));
 const b=entreeLunette({before:"W:W32,33:B16,22",after:"B:W28,33:B16,22",route:[32,28],captured:[]});
 assert(b.some(x=>x.centre===28&&x.type==="bicolore"));
 assert.deepEqual(lunettes("W:W13,18:B8,19").filter(x=>x.centre===13),[]);
 assert.deepEqual(lunettes("W:W18:BK8,19").filter(x=>x.centre===13),[]);
});
test("Une dame peut prendre le pion offert à distance, pas à travers deux pièces",()=>{
 assert(prisesLocales(pieces("B:W24,25,35,39:B13,15,20,K48"),48).some(x=>x.victime===39));
 assert(!prisesLocales(pieces("B:W24,25,35,39:B13,15,20,K48,43"),48).some(x=>x.victime===39));
});
test("Planche 10-I : deuxième chaînon et double étiquette, sans référence fournie",()=>{
 const {moves}=cas("d10-1");
 const out=evaluer(moves).motifs;
 assert.deepEqual(out.map(m=>m.numero).filter(n=>n<=15),[1,10]);
 assert.deepEqual([out[1].debut,out[1].fin,out[1].geometrie.second],[1,3,18]);
 assert.deepEqual(out[1].geometrie.longueurs,[2,1]);
 const sansConcurrence=structuredClone(moves);sansConcurrence[1].offers=sansConcurrence[1].offers.filter(o=>o.origin===36);
 assert.deepEqual(evaluer(sansConcurrence).motifs.map(m=>m.numero).filter(n=>n<=15),[1]);
});
test("Le Jarnac inversé différé conserve le placement et la dernière rafle",()=>{
 const {moves}=cas("d11-3");
 const m=evaluer(moves).motifs.find(x=>x.numero===11);
 assert(m?.observations.placement_differe);
 assert.deepEqual([m.debut,m.fin],[7,11]);
 const sansPlacement=structuredClone(moves);sansPlacement[7].offers=[];
 assert(!evaluer(sansPlacement).motifs.some(n=>n.numero===11));
});
test("Les 15 thèmes sont déclenchables depuis les positions du site, avec écarts conservés",()=>{
 for(let numero=1;numero<=15;numero++){
   let trouve=0;
   for(const ref of catalogue.filter(d=>d.theme===numero)){
    const x=cas(ref.id);
    const motifs=x.moves.length?evaluer(x.moves,{complete:!x.note}).motifs.map(m=>m.numero):[];
    assert.deepEqual(motifs,ref.motifs,ref.id);
    if(motifs.includes(numero))trouve++;
   }
   assert(trouve>0,"Thème "+numero);
 }
 assert.equal(catalogue.filter(x=>x.theme<=15&&x.statut==="retrouve").length,44);
});

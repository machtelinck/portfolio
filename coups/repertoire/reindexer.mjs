// Recalcul reproductible de l’index à partir des traces effectivement publiées.
import {readFileSync as lire,writeFileSync as ecrire} from "node:fs";
import {evaluer,comparer} from "./evaluer.mjs";
const url=n=>new URL(n,import.meta.url);
export function reconstruire([fen,,note,plans]){
 let before=fen;
 const moves=plans.map(([after,route,captured,offres])=>{
  const m={before,after,route,captured,offers:offres.map(([origin,victims])=>({origin,victims}))};
  before=after;
  return m;
 });
 return {moves,note};
}
if(process.argv[1]&&process.argv[1]===decodeURIComponent(import.meta.url.slice(7))){
 const index=JSON.parse(lire(url("index-corpus.json")));
 const groupes=Array.from({length:19},(_,i)=>JSON.parse(lire(url("./positions/"+String(i+1).padStart(2,"0")+".json"))));
 const positions=Object.assign({},...groupes);
 index.index=index.index.filter(ref=>ref.theme<=181);
 index.compte={};
 for(const ref of index.index){
  const {moves,note}=reconstruire(positions[ref.id]);
  const r=moves.length?evaluer(moves,{complete:!note}):null;
  ref.motifs=r?.motifs.map(m=>m.numero)??[];
  ref.statut=comparer(r,ref.theme,note);
  index.compte[ref.statut]=(index.compte[ref.statut]??0)+1;
 }
 ecrire(url("index-corpus.json"),JSON.stringify(index));
 console.log(index.compte);
}

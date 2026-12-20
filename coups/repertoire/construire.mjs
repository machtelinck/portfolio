// node construire.mjs corpus-local.json
import {readFileSync,writeFileSync} from "node:fs";
import {examples as bases} from "../data.mjs";
import {evaluer,comparer} from "./evaluer.mjs";
const local=JSON.parse(readFileSync(process.argv[2],"utf8"));
const canon=f=>f.split(":").map((s,i)=>i?s[0]+s.slice(1).split(",").sort().join(","):s).join(":");
const cles=new Map(bases.map(b=>[b.page+":"+canon(b.fen),b]));
const compte={};
const index=local.examples.map(x=>{
  const base=cles.get(x.page+":"+canon(x.fen));
  if(base) { x.fen=base.fen; x.moves=base.moves; x.note=null; delete x.partial; }
  const r=x.moves?.length?evaluer(x.moves,{complete:!x.note}):null;
  const statut=comparer(r,x.theme,x.note);
  compte[statut]=(compte[statut]??0)+1;
  return {id:x.id,theme:x.theme,ordinal:x.ordinal,roman:x.roman,page:x.page,
    motifs:r?.motifs.map(m=>m.numero)??[],statut,note:x.note,...(base?{base:base.id}:{})};
});
writeFileSync(new URL("./index-corpus.json",import.meta.url),JSON.stringify({version:1,compte,index}));
writeFileSync(process.argv[2],JSON.stringify(local));
console.log(compte,index.filter(x=>x.base).length);

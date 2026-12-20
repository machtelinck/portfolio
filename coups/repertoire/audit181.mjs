import {readFileSync as lire} from "node:fs";
import {NOMS} from "./noms.mjs";
const {index}=JSON.parse(lire(new URL("./index-corpus.json",import.meta.url)));
const statutRejeu=x=>x.statut==="rejeu"?"absent":x.note?"partiel":"complet";
function stats(a){
 const suite={complet:0,partiel:0,absent:0}, comparaison={retrouve:0,indetermine:0,ecart:0,rejeu:0};
 for(const x of a){suite[statutRejeu(x)]++;comparaison[x.statut]++;}
 return {exemples:a.length,suite,comparaison};
}
const themes=Array.from({length:181},(_,i)=>{
 const n=i+1, cas=index.filter(x=>x.theme===n);
 const autres=new Map();
 for(const x of cas)for(const m of x.motifs)if(m!==n)autres.set(m,(autres.get(m)??0)+1);
 return {numero:n,nom:NOMS[n],...stats(cas),
  coetiquettes:[...autres].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(([numero,exemples])=>({numero,exemples})),
  cas:cas.map(x=>({id:x.id,page:x.page,rejeu:statutRejeu(x),motifs:x.motifs,statut:x.statut,note:x.note??null,
   ...(x.contraste?{contraste:x.contraste}:{})}))};
});
const references=index.filter(x=>!x.contraste);
console.log(JSON.stringify({version:1,source:"Nicolas Doubovy, Coups basiques, 2019",perimetre:[1,181],
  horsPerimetre:[182,183,184,185,186],contreExemples:index.filter(x=>x.contraste).map(x=>x.id),
  total:stats(index),referencesPositives:stats(references),themesSansReferenceRetrouvee:themes.filter(t=>!t.comparaison.retrouve).map(t=>t.numero),themes},null,2));

import {classer} from "./classer.mjs";
import {observationsLocales} from "./lire-trace.mjs";
export function evaluer(moves) {
  const motifs = new Map(), ecartees = new Map();
  const episodes = observationsLocales(moves);
  for (const {debut,fin,faits} of episodes) {
    const {motifs: oui, ecartes} = classer(faits);
    for(const m of oui) if(!motifs.has(m.numero)) motifs.set(m.numero,{...m,debut,fin});
    for(const m of ecartes) ecartees.set(m.numero,(ecartees.get(m.numero)||0)+1);
  }
  return {motifs:[...motifs.values()].sort((a,b)=>a.numero-b.numero),
    exclus:[...ecartees].filter(([k,v])=>v===episodes.length).map(([k])=>k),
    episodes:episodes.length};
}
export function comparer(res, reference, note = null) {
  if(!res) return "rejeu";
  if(res.motifs.some(m=>m.numero===reference))return "retrouve";
  if(!note && res.exclus.includes(reference))return "ecart";
  return "indetermine";
}

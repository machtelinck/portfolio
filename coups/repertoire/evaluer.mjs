import {episodes181} from "./suite181.mjs?v=1";
import {episodesCombinaisons} from "./combinaisons.mjs?v=1";
import {episodesPaliers} from "./paliers.mjs?v=1";
import {classer} from "./classer.mjs?v=7";
import {estCoupDirect} from "../coup-direct.mjs?v=6";
import {observationsLocales, jarnacInverseDiffere} from "./lire-trace.mjs?v=9";
export function evaluer(moves,{complete=true}={}) {
  const motifs = new Map(), ecartees = new Map();
  const episodes = observationsLocales(moves);
  const paliers = episodesPaliers(moves);
  const combinaisons = episodesCombinaisons(moves);
  const suite = episodes181(moves,[...episodes,...paliers,...combinaisons]);
  const direct = estCoupDirect(moves,{complete});
  for (const [j,{debut,fin,faits,debutPlacement,geometrie,preuves}] of [...episodes,...paliers,...combinaisons,...suite.episodes].entries()) {
    const {motifs: oui, ecartes} = classer({...faits, coup_direct_entier: j<episodes.length && debut===1 && fin===3 ? direct : false});
    for(const m of oui) if(!motifs.has(m.numero)){
      // Napoléon et double-bis reposent aussi sur la première offre et sa réponse.
      const borne=[2,3].includes(m.numero) ? (debutPlacement??debut) : debut;
      const preuve=preuves?.[m.numero];
      motifs.set(m.numero,{...m,debut:preuve?.debut??borne,fin:preuve?.fin??fin,geometrie,detail:preuve?.detail,observations:faits});
    }
    if(j<episodes.length)for(const m of ecartes) ecartees.set(m.numero,(ecartees.get(m.numero)||0)+1);
  }
  if(!motifs.has(11)){
    const differe=jarnacInverseDiffere(moves);
    if(differe)motifs.set(11,{numero:11,theme:"Coup de Jarnac inversé",...differe});
  }
  if(direct===false)ecartees.set(1,episodes.length);
  return {motifs:[...motifs.values()].sort((a,b)=>a.numero-b.numero),
    exclus:[...ecartees].filter(([k,v])=>v===episodes.length).map(([k])=>k),
    pistes:suite.pistes.filter(x=>!motifs.has(x.numero)),episodes:episodes.length};
}
export function comparer(res, reference, note = null) {
  if(!res) return "rejeu";
  if(res.motifs.some(m=>m.numero===reference))return "retrouve";
  if(!note && res.exclus.includes(reference))return "ecart";
  return "indetermine";
}

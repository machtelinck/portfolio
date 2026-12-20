import {estCoupDirect} from "./coup-direct.mjs?v=4";
/** Dix premiers motifs selon Doubovy. Aucun nom de position ni étiquette attendue dans les règles. */
import {themes} from "./themes.mjs?v=12";
export {themes};
const end = move => move.route.at(-1);
export const xy = n => {
  const r = Math.floor((n - 1) / 5);
  return [2 * ((n - 1) % 5) + 1 - r % 2, r];
};
const vector=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return [u-x,v-y];};
const direction=(a,b)=>vector(a,b).map(Math.sign).join(",");
const adjacent=(a,b)=>vector(a,b).every(v=>Math.abs(v)===1);
const sameAxis=(a,b,c)=>direction(a,b)===direction(b,c);
const isMan=(move,square)=>move.before.split(":").slice(1)
  .some(side=>side.slice(1).split(",").includes(String(square)));
const offer=(setup,reply)=>setup&&reply&&!setup.captured.length&&
  isMan(reply,reply.route[0])&&reply.captured.includes(end(setup));

/** Compare les prises avant application de la majorité, exportées par pydraughts. */
function rival(reply,origin){
  const paths=(reply.offers??[]).filter(x=>x.origin===origin&&x.victims.length);
  const max=Math.max(0,...paths.map(x=>x.victims.length));
  return max>0&&max<reply.captured.length?{paths,max}:null;
}
export function majoritaire(setup,reply,payoff){
  const [first,second]=payoff.captured;
  const landed=end(reply);
  if(second===undefined||!reply.captured.length||![first,second].includes(landed))return null;
  const other=landed===first?second:first;
  const competition=rival(reply,other);
  if(!competition)return null;
  const trigger=end(setup), triggers=reply.captured.includes(trigger);
  const proof=`Prise de ${reply.captured.length} contre ${competition.max} pour la pièce en ${other}.`;
  if(landed===second){
    if(!triggers||!adjacent(trigger,reply.route[0]))return null;
    return {id:"jarnac",reason:`${proof} L’arrivée ${second} devient le deuxième chaînon.`};
  }

  const rake=payoff.route[0];
  const axis=sameAxis(reply.route.at(-2),landed,rake);
  if(!axis&&!adjacent(landed,rake))return null; // la forme renversée reste testée à distance d'un pion
  const suffix=axis?"":"-renverse";
  const geometry=axis?"Le chaînon arrive dans l’axe du rafleur.":"Le chaînon arrive hors de l’axe du rafleur.";
  if(!triggers)return {id:"ariane"+suffix,reason:`${proof} Le dernier pion déplacé (${trigger}) n’est pas pris. ${geometry}`};
  const sharesTrigger=competition.paths.some(x=>x.victims.includes(trigger));
  const independent=competition.paths.some(x=>!x.victims.includes(trigger));
  const contact=adjacent(trigger,second);
  if(contact&&sharesTrigger&&reply.captured.at(-1)===trigger)
    return {id:"normand"+suffix,reason:`${proof} Le pion offert en ${trigger} touche le deuxième chaînon (${second}). ${geometry}`};
  if(!contact||(independent&&reply.captured[0]===trigger))
    return {id:"kleute"+suffix,reason:`${proof} Le déclencheur en ${trigger} ne remplit pas le test de collage sur le deuxième chaînon (${second}). ${geometry}`};
  return null;
}

export function classify(frames){
  const results=[];
  if(estCoupDirect(frames))results.push({id:"direct",...themes.direct,start:0,end:2,
    reason:"Le don, la prise adverse et la rafle constituent le coup. La suite éventuelle sert à convertir le gain.",payoff:frames[2].notation});
  for(let i=2;i<frames.length;i+=2){
    const payoff=frames[i], reply=frames[i-1], trigger=frames[i-2];
    const [first,second]=payoff.captured;
    if(second===undefined)continue;
    const named=majoritaire(trigger,reply,payoff);
    if(named){
      results.push({...named,...themes[named.id],start:i-2,end:i,payoff:payoff.notation});
      continue;
    }
    // Une concurrence non résolue ne doit pas retomber sur l'étiquette « direct ».
    if([first,second].includes(end(reply)) && rival(reply,end(reply)===first?second:first))continue;
    if(first!==end(reply)||!offer(trigger,reply))continue;
    const early=frames[i-3], earlyTrigger=frames[i-4];
    const reversed=offer(earlyTrigger,early)&&end(early)===second;
    const straight=sameAxis(payoff.route[0],payoff.route[1],payoff.route[2]);
    let id,start,reason;
    if(reversed&&early.captured.length===2&&reply.captured.length===2){
      id="double-bis"; start=i-4;
      reason=`Deux offres de deux pions placent d’abord le 2e chaînon (${second}), puis le 1er (${first}).`;
    }else if(reversed&&early.captured.length===1&&reply.captured.length===1&&!straight){
      id="napoleon"; start=i-4;
      reason=`Le 2e chaînon (${second}) est placé avant le 1er (${first}) ; les deux premiers sauts changent de direction.`;
    }else continue;
    results.push({id,...themes[id],start,end:i,reason,payoff:payoff.notation});
  }
  return results;
}

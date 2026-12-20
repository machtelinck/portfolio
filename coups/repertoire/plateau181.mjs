import {xy,pieces,prisesLocales,directions,memeDirection,lunettes} from "./geometrie.mjs?v=6";
import {branches} from "./combinaisons.mjs?v=1";
export {xy,pieces,prisesLocales,directions,memeDirection,lunettes,branches};
export const fin=m=>m.route.at(-1), debut=m=>m.route[0], prise=m=>!!m?.captured?.length;
export const notation=m=>debut(m)+(prise(m)?"×":"–")+fin(m);
export const autre=c=>c==="W"?"B":"W";
export const direction=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return [Math.sign(u-x),Math.sign(v-y)];};
export const determinant=(a,b)=>a[0]*b[1]-a[1]*b[0];
export const longueur=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
export const voisin=(a,b)=>a!==undefined&&b!==undefined&&[0,1].every(i=>Math.abs(xy(a)[i]-xy(b)[i])===1);
export const estBord=c=>xy(c).some(n=>n===0||n===9);
const coords=new Map(Array.from({length:50},(_,i)=>[xy(i+1).join(),i+1]));
export const pas=(a,di,n=1)=>{const [x,y]=xy(a);return coords.get([x+n*di[0],y+n*di[1]].join());};
export const prolonge=(a,b)=>pas(b,direction(a,b));
export function segment(a,b){
 const [x,y]=xy(a),[u,v]=xy(b);
 if(Math.abs(x-u)!==Math.abs(y-v))return [];
 return Array.from({length:Math.abs(x-u)},(_,k)=>pas(a,direction(a,b),k+1));
}
export const parcourt=r=>r.route.slice(1).flatMap((b,i)=>segment(r.route[i],b));
export const max=rs=>Math.max(0,...rs.map(t=>t.victims.length));
export const meme=(a,b)=>a.length===b.length&&a.every((x,j)=>x===b[j]);
export const ensemble=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
export const local=(p,from,v,to)=>prisesLocales(p,from).some(x=>x.victime===v&&(to===undefined||x.arrivee===to));
export function optionsSansPriorite(p,camp){
 const b=branches(p,camp);if(b===null)return null;
 return b.length?b.filter(t=>t.victims.length===max(b)):calmes(p,camp);
}
export function calmes(p,camp){
 let out=[];
 for(const [a,t] of p)if(t.camp===camp){
  for(const d of t.king?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,camp==="W"?-1:1],[-1,camp==="W"?-1:1]]){
   for(let j=1;j<=9;j++){
    const c=pas(a,d,j);if(c===undefined||p.has(c))break;
    out.push({origin:a,route:[a,c],victims:[]});
    if(!t.king)break;
   }
  }
 }
 return out;
}
export function jouer(p,m){
 const q=new Map(p), start=m.origin, dest=m.route.at(-1), pion=q.get(start);
 q.delete(start);for(const v of m.victims)q.delete(v);
 q.set(dest,{camp:pion.camp,king:pion.king||(pion.camp==="W"?dest<=5:dest>=46)});
 return q;
}
export function contexte181(moves){
 if(!moves.length||!moves.every(m=>m.before&&m.after&&Array.isArray(m.captured)))return null;
 const p=[pieces(moves[0].before),...moves.map(m=>pieces(m.after))], allie=moves[0].before[0], opp=autre(allie);
 const tbl=new Map([...p[0]].map(([c])=>[c,c]));
 const trace=moves.map(m=>{
  const avant=new Map(tbl), id=tbl.get(debut(m)), victimes=m.captured.map(s=>tbl.get(s));
  tbl.delete(debut(m));for(const c of m.captured)tbl.delete(c);tbl.set(fin(m),id);
  return {avant,id,victimes,apres:new Map(tbl)};
 });
 const out=[], pistes=[], brutMemo=new Map();
 const brut=j=>{if(!brutMemo.has(j))brutMemo.set(j,branches(p[j],j%2?opp:allie));return brutMemo.get(j);};
 function pose(id,j,min=0){for(let h=j-1;h>=Math.max(0,min);h--)if(trace[h].id===id)return h;return -1;}
 const capt=(id,j,k)=>trace.findIndex((t,h)=>h>=j&&h<=k&&t.victimes.includes(id));
 const mouvement=(id,j,k)=>trace.findIndex((t,h)=>h>=j&&h<=k&&t.id===id);
 const place=(id,j)=>[...(j===moves.length?trace.at(-1).apres:trace[j].avant)].find(([,v])=>v===id)?.[0];
 const vacancesMemo=new Map();
 function vacances(i){
  if(vacancesMemo.has(i))return vacancesMemo.get(i);
  const a=moves[i], res=[];
  if(!a)return res;
  for(const c of new Set(parcourt(a).filter(c=>c!==debut(a)&&!a.captured.includes(c)))){
    for(let j=i-1;j>=0;j--){
     if(p[j+1].has(c))break;
     const piece=p[j].get(c);if(!piece)continue;
     res.push({c,j,camp:piece.camp,id:trace[j].avant.get(c),retiree:moves[j].captured.includes(c),quitte:debut(moves[j])===c});
     break;
    }
  }
  vacancesMemo.set(i,res);return res;
 }
 function marquer(n,j,k,detail,cases=[]){
  if(!Number.isInteger(j)||!Number.isInteger(k)||j<0||k>=moves.length||j>k)return;
  out.push({debut:j+1,fin:k+1,faits:{["trace_"+n]:true},
    geometrie:{paliers:cases.map(({c,j})=>({c,demiCoup:j+1}))},
    preuves:{[n]:{debut:j+1,detail}}});
 }
 function piste(numero,j,k,detail){
  if(j<0||k>=moves.length||j>k||pistes.some(p=>p.numero===numero))return;
  pistes.push({numero,debut:j+1,fin:k+1,detail});
 }
 return {p,allie,opp,trace,out,pistes,brut,pose,capt,mouvement,place,vacances,marquer,piste};
}

// Vérifie une capture de la pièce-cible, jamais une victoire de partie.
// L'absence de preuve à l'horizon ou après épuisement du budget vaut null.
export function captureForcee(p,camp,allie,cible,profondeur=4,budget=850){
 const memo=new Map();
 function visite(q,trait,c,d){
  if(c===null)return true;
  if(d<=0||--budget<0)return null;
  const cle=[trait,c,d,[...q].sort((a,b)=>a[0]-b[0]).map(([s,t])=>s+t.camp+(t.king?"K":"")).join()].join(":");
  if(memo.has(cle))return memo.get(cle);
  const ll=optionsSansPriorite(q,trait);if(ll===null)return null;if(!ll.length)return false;
  let inconnu=false;
  for(const m of ll){
   const f=m.victims.includes(c)?null:m.origin===c?m.route.at(-1):c;
   const val=visite(jouer(q,m),autre(trait),f,d-1);
   if(trait===allie&&val===true){memo.set(cle,true);return true;}
   if(trait!==allie&&val===false){memo.set(cle,false);return false;}
   if(val===null)inconnu=true;
  }
  const val=inconnu?null:trait!==allie;memo.set(cle,val);return val;
 }
 return visite(p,camp,cible,profondeur);
}

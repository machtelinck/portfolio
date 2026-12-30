// Dames internationales. Le classifieur n'a jamais accès au thème attendu.
import {branches,calmes,jouer,autre,max,meme} from './plateau181.mjs?v=1';
import {evaluer} from './evaluer.mjs?v=11';

function position(fen){
  if(typeof fen!=='string'||fen.length>500)throw Error('Indiquez la position en FEN.');
  const [trait,a,b,...reste]=fen.toUpperCase().replace(/\s/g,'').split(':');
  if(!/^[WB]$/.test(trait)||!a||!b||reste.some(x=>!/^([HF])\d+$/.test(x))||
     ![a[0],b[0]].includes('W')||![a[0],b[0]].includes('B'))throw Error('Format attendu : W:W34,35,40,45:B3,13,23,25');
  const p=new Map();
  for(const field of [a,b]){
    let count=0;
    for(const item of field.slice(1).split(',')){
      const match=/^(K?)(\d{1,2})(?:-(\d{1,2}))?$/.exec(item);
      if(!match)throw Error('Vérifiez les cases et les virgules de la position.');
      const from=+match[2],to=+(match[3]??from);
      if(from<1||to>50||to<from)throw Error('Chaque case doit être comprise entre 1 et 50.');
      for(let n=from;n<=to;n++){
        if(p.has(n))throw Error('Case '+n+' occupée deux fois.');
        if(++count>20)throw Error('Maximum de 20 pièces par camp.');
        p.set(n,{camp:field[0],king:Boolean(match[1])});
      }
    }
  }
  return {trait,p};
}
function ecrire(p,trait){
  return [trait,...['W','B'].map(c=>c+[...p].filter(([,v])=>v.camp===c)
    .sort(([x],[y])=>x-y).map(([n,v])=>(v.king?'K':'')+n).join(','))].join(':');
}
export function transcrire({fen,solution}={}){
  if(typeof solution!=='string'||solution.length>4096)throw Error('Solution absente ou trop longue.');
  const tokens=solution.replace(/[×X:]/g,'x').replace(/[–—]/g,'-')
    .replace(/(^|\s)\d+\.(?:\.\.)?/g,' ').replace(/[?!]+(?=\s|$)/g,'')
    .replace(/\s+(?:2-0|0-2|1-1|1-0|0-1|1\/2-1\/2|\*)\s*$/,'').trim().split(/\s+/);
  if(!tokens[0]||tokens.length>80)throw Error('Saisissez entre 1 et 80 demi-coups.');
  let {p,trait}=position(fen);
  const initial=ecrire(p,trait),moves=[];
  for(const [i,t] of tokens.entries()){
    if(!/^\d{1,2}(?:-\d{1,2}|(?:x\d{1,2})+)$/.test(t))throw Error('Notation à vérifier au demi-coup '+(i+1)+'.');
    const path=t.split(/[-x]/).map(Number);
    const offers=branches(p,trait);
    if(!offers)throw Error('Trop de variantes de prise pour vérifier cette position.');
    const length=max(offers);
    const choices=length?offers.filter(m=>m.victims.length===length):calmes(p,trait);
    const legal=choices.filter(m=>m.origin===path[0]&&m.route.at(-1)===path.at(-1)&&
      t.includes('x')===Boolean(length)&&(path.length===2||meme(path,m.route)));
    if(!legal.length)throw Error('Demi-coup '+(i+1)+' ('+t+') illégal.'+(length?' Prise obligatoire de '+length+' pièce(s).':' Vérifiez le trait et les cases.'));
    if(legal.length>1)throw Error('Rafle ambiguë au demi-coup '+(i+1)+'. Précisez les cases intermédiaires, par exemple '+legal[0].route.join('x')+'.');
    const m=legal[0],before=ecrire(p,trait);
    p=jouer(p,m);trait=autre(trait);
    moves.push({before,after:ecrire(p,trait),notation:t,route:m.route,captured:m.victims,offers});
  }
  return {fen:initial,moves};
}
export function nommerCoup(entree){
  const {fen,moves}=transcrire(entree);
  const {motifs}=evaluer(moves,{complete:entree.complete!==false});
  return {experimental:true,fen,themes:motifs.map(({numero,theme,debut,fin})=>({numero,nom:theme,debut,fin})),
    ligne:moves.map(({after,route,captured,notation})=>({after,route,captured,notation}))};
}

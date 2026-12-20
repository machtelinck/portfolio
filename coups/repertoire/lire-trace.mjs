import {montage} from "./montage.mjs?v=2";
import {xy,pieces,prisesLocales,entreeLunette,enPiedDePoule,enDoubleChevron} from "./geometrie.mjs?v=6";
/** Petit pont : quelques observables calculables depuis prepare.py.
 * Une observation non calculée est absente, jamais présumée fausse. */
const fin=m=>m.route.at(-1);
const vec=(a,b)=>{const [u,v]=xy(a),[x,y]=xy(b);return [Math.sign(x-u),Math.sign(y-v)].join(",");};
const adjacent=(a,b)=>{const [u,v]=xy(a),[x,y]=xy(b);return Math.abs(x-u)===1&&Math.abs(y-v)===1;};

export function observationsLocales(moves){
 if(!Array.isArray(moves))throw Error("moves doit être une trace de prepare.py.");
 const out=[];
 for(let i=2;i<moves.length;i+=2){
  const [pose,reponse,rafle]=moves.slice(i-2,i+1);
  if(!reponse.captured?.length||!rafle.captured?.length)continue;
  const faits={reprise_immediate:true,victimes_prise:reponse.captured.length};
  const chain=rafle.captured.findIndex(n=>n===fin(reponse))+1;
  if(chain>0)faits.chaine_placee=chain;
  if(rafle.route.length>=3){
   faits.angle_debut_rafle=vec(rafle.route[0],rafle.route[1])!==vec(rafle.route[1],rafle.route[2]);
  }
  const autre=rafle.captured[chain===1?1:0];
  const geometrie={lunettes:entreeLunette(pose),premier:rafle.captured[0],second:rafle.captured[1],
    preneur:reponse.route[0],arrivee:fin(reponse),offre:fin(pose)};

  if([1,2].includes(chain)&&autre&&Array.isArray(reponse.offers)){
   const obs=reponse.offers.filter(o=>o.origin===autre&&o.victims.some(v=>v!==rafle.route[0]));
   const max=obs.length?Math.max(...obs.map(o=>o.victims.length)):null;
   if(max!==null&&max<reponse.captured.length){
    faits.concurrence_majoritaire_mutuelle=true;
    geometrie.concurrent=autre;
    geometrie.longueurs=[reponse.captured.length,max];
    const don=fin(pose);
    if(!reponse.captured.includes(don))faits.declencheur="absent";
    else if(chain===2){
     const avantPrise=reponse.before?pieces(reponse.before):null;
     const premier=obs.some(o=>o.victims[0]===don)
       &&(adjacent(don,autre)||avantPrise&&prisesLocales(avantPrise,autre).some(p=>p.victime===don));
     const deuxieme=adjacent(don,reponse.route[0])
       ||reponse.captured[0]===don&&avantPrise&&prisesLocales(avantPrise,reponse.route[0]).some(p=>p.victime===don);
     if(premier&&deuxieme)faits.declencheur="colle_1_et_2";
     else if(premier)faits.declencheur="colle_1";
     else if(deuxieme)faits.declencheur="colle_2";
     else faits.declencheur="hors_collage";
    }
    else if(chain===1){
     const contact=adjacent(don,autre);
     if(contact&&obs.some(o=>o.victims.includes(don))&&reponse.captured.at(-1)===don)faits.declencheur="colle_2";
     else if(!contact||(obs.some(o=>!o.victims.includes(don))&&reponse.captured[0]===don))faits.declencheur="hors_collage";
    }
    const a=vec(reponse.route.at(-2),fin(reponse)),b=vec(fin(reponse),rafle.route[0]);
    if(a===b)faits.arrivee_rafleur="axe";
    else if(adjacent(fin(reponse),rafle.route[0]))faits.arrivee_rafleur="laterale";
    if(chain===2){
     const rafleur=rafle.route[0], premier=rafle.captured[0];
     if(reponse.before){
      const avant=pieces(reponse.before);
      if(avant.has(rafleur)&&avant.has(premier)){
       faits.rafleur_pret_avant=prisesLocales(avant,rafleur).some(p=>p.victime===premier);
      }
     }
     const rivalEnPied=obs.some(o=>o.victims.length===2&&o.victims.every(v=>reponse.captured.includes(v)));
     faits.prise_pied_de_poule=enPiedDePoule(reponse.route)&&rivalEnPied;
     faits.forme_trajectoire=enDoubleChevron(reponse.route,rafle.route)?"double_chevron":"autre";
    }
   }
  }
  const avant=moves[i-3];
  let debutPlacement;
  if(avant?.captured?.length&&chain===1&&rafle.captured[1]===fin(avant)
    &&avant.captured.includes(fin(moves[i-4]))&&reponse.captured.includes(fin(pose))){
   debutPlacement=i-3; // premier don : index i-4, demi-coup i-3
   faits.ordre_placement="2_1";
   faits.offres_successives=2;
   faits.taille_offre_1=avant.captured.length;faits.taille_offre_2=reponse.captured.length;
  }
  const preuves={};
  montage(moves,i,faits,preuves);
  out.push({debut:i-1,fin:i+1,faits,debutPlacement,geometrie,preuves});
 }
 let serie=0,from=0,last=null;
 for(let i=1;i<moves.length;i+=2){
  const m=moves[i];
  if(m.captured?.length){
   if(serie&&m.route[0]===last)serie++;
   else{serie=1;from=i+1;}
   last=fin(m);
   if(serie>=3)out.push({debut:from,fin:i+1,faits:{nb_prises_adverses_consecutives_meme_piece:serie}});
  }else{serie=0;last=null;}
 }
 return out;
}

/** Le deuxième chaînon peut déjà être placé quelques temps avant la rafle.
 * On conserve ce lien seulement si les trois pièces restent sur leurs cases
 * et si les deux premiers sauts sont déjà possibles juste après le placement. */
export function jarnacInverseDiffere(moves){
 for(let i=4;i<moves.length;i+=2){
  const rafle=moves[i], [premier,second]=rafle.captured, rafleur=rafle.route[0];
  if(!second)continue;
  for(let j=i-3;j>=Math.max(1,i-5);j-=2){
   const prise=moves[j], pose=moves[j-1], offre=fin(pose);
   if(fin(prise)!==second||!prise.captured.includes(offre)||!prise.after)continue;
   const offreCourte=(prise.offers??[]).filter(o=>o.origin===premier);
   if(!offreCourte.some(o=>o.victims[0]===offre))continue;
   const max=Math.max(...offreCourte.map(o=>o.victims.length));
   if(max>=prise.captured.length)continue;
   const points=[premier,second,rafleur];
   if(moves.slice(j+1,i).some(m=>points.includes(m.route[0])||m.captured.some(p=>points.includes(p))))continue;
   const p=pieces(prise.after);
   const [,a,b]=rafle.route, piece=p.get(rafleur);
   if(!piece||!prisesLocales(p,rafleur).some(x=>x.victime===premier&&x.arrivee===a))continue;
   p.delete(rafleur);p.delete(premier);p.set(a,piece);
   if(!prisesLocales(p,a).some(x=>x.victime===second&&x.arrivee===b))continue;
   return {debut:j,fin:i+1,geometrie:{premier,second,arrivee:second,offre,
     preneur:prise.route[0],concurrent:premier,longueurs:[prise.captured.length,max],
     lunettes:entreeLunette(pose)},observations:{placement_differe:true}};
  }
 }
 return null;
}

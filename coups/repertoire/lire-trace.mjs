/** Petit pont : quelques observables calculables depuis prepare.py.
 * Une observation non calculée est absente, jamais présumée fausse. */
const fin=m=>m.route.at(-1), xy=n=>{const r=Math.floor((n-1)/5);return [2*((n-1)%5)+1-r%2,r];};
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
  if([1,2].includes(chain)&&autre&&Array.isArray(reponse.offers)){
   const obs=reponse.offers.filter(o=>o.origin===autre&&o.victims.length);
   if(obs.length && Math.max(...obs.map(o=>o.victims.length))<reponse.captured.length){
    faits.concurrence_majoritaire_mutuelle=true;
    const don=fin(pose);
    if(!reponse.captured.includes(don))faits.declencheur="absent";
    else if(chain===2&&adjacent(don,reponse.route[0]))faits.declencheur="colle_2";
    else if(chain===1){
     const contact=adjacent(don,autre);
     if(contact&&obs.some(o=>o.victims.includes(don))&&reponse.captured.at(-1)===don)faits.declencheur="colle_2";
     else if(!contact||(obs.some(o=>!o.victims.includes(don))&&reponse.captured[0]===don))faits.declencheur="hors_collage";
    }
    const a=vec(reponse.route.at(-2),fin(reponse)),b=vec(fin(reponse),rafle.route[0]);
    if(a===b)faits.arrivee_rafleur="axe";
    else if(adjacent(fin(reponse),rafle.route[0]))faits.arrivee_rafleur="laterale";
    // Rafleur déjà en prise : non inféré de la seule géométrie.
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
  out.push({debut:i-1,fin:i+1,faits,debutPlacement});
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

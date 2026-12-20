import {xy,lunettes,prisesLocales,directions,memeDirection,fin,debut,prise,notation,direction,determinant,longueur,voisin,estBord,pas,segment,parcourt,max,local,optionsSansPriorite,jouer,captureForcee,meme,ensemble} from "./plateau181.mjs";
const contient=(a,b)=>a.some(x=>b.includes(x));
const oppose=(a,b)=>a[0]===-b[0]&&a[1]===-b[1];
const colline=(a,b)=>determinant(a,b)===0;
const res=m=>m.route.at(-1);
const motifTrajet=m=>{
 const d=directions(m.route), tours=d.slice(1).map((u,i)=>determinant(d[i],u));
 return {d,tours,pli:tours.some(t=>t!==0),pied:tours.length===2&&tours[0]!==0&&tours[0]===tours[1]};
};
function croiser(A,B){
 const a=A.route,b=B.route;
 for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
  const [a0,a1,b0,b1]=[a[i-1],a[i],b[j-1],b[j]].map(xy);
  const orient=(x,y,z)=>determinant([y[0]-x[0],y[1]-x[1]],[z[0]-x[0],z[1]-x[1]]);
  if(orient(a0,a1,b0)*orient(a0,a1,b1)<0&&orient(b0,b1,a0)*orient(b0,b1,a1)<0)return true;
 }
 if(a.length>=3&&b.length>=3&&a[1]===b[1]){
  const c=a[1];return new Set([a[0],a[2],b[0],b[2]].map(u=>direction(c,u).join())).size===4;
 }
 return false;
}
const priseRep=(board,t,allie)=>{
 const q=jouer(board,t), rep=optionsSansPriorite(q,allie);
 return rep?.filter(m=>m.victims.includes(res(t)))??[];
};
const cle=p=>[...p.entries()].sort((a,b)=>a[0]-b[0]).map(([s,t])=>s+t.camp+(t.king?"K":"")).join(",");
const uniques=ls=>[...new Map(ls.map(m=>[m.route.join()+":"+m.victims.join(),m])).values()];

export function suites(moves,c,autres){
 const {p,allie,opp,trace,brut,pose,capt,mouvement,place,vacances,marquer,out,piste}=c;
 const placementsAdverses=new Map();
 for(let j=1;j<moves.length;j+=2){
  const A=moves[j-1],B=moves[j],R=moves[j+1],S=moves[j+2],U=moves[j+3];
  const d=debut(B),e=fin(B),x=fin(A),carte=p[j],id=trace[j].id;
  const opts=brut(j)??[], leg=uniques(opts.filter(b=>b.victims.length===B.captured.length&&b.victims.length));
  const distinct=[...new Set(leg.map(b=>b.origin))];
  const formes=motifTrajet(B), last=placementsAdverses.get(id)??[];
  const prec=last.at(-1);
  // Rappel et navettes : la continuité porte sur la pièce et non sur sa case.
  if(prec&&prise(B)&&e===debut(moves[prec])){
   const X=moves[prec], trajet=[...X.route,...B.route.slice(1)], point=trace[j].id;
   if(prec===j-2&&debut(B)===fin(X)){
    marquer(170,Math.max(0,prec-1),j,"La même pièce adverse revient en "+e+", sa case de départ.");
    if(X.captured.length===1&&B.captured.length===1)
     marquer(171,Math.max(0,prec-1),j,"Une prise fait l’aller, une deuxième ramène la même pièce sur sa case.");
    if(new Set(trajet).size>=4&&motifTrajet(X).pli&&motifTrajet(B).pli)
     marquer(173,Math.max(0,prec-1),j,"La même pièce revient sur sa case après un circuit.");
   }
  }
  if(prec===j-2&&prise(B)&&B.captured.length===1){
   const X=moves[prec], ch=X.route;
   if(X.captured.length===2&&ch[1]===e&&oppose(direction(ch[1],ch[2]),direction(d,e)))
    marquer(172,prec-1,j,"La même pièce avance de deux sauts et revient d’un saut, en "+e+".");
  }
  if(prise(B)&&last.length>=2){
   const h=last.at(-2), X=moves[h];
   if(e===debut(X)&&j-h===4&&new Set([...X.route,...moves[j-2].route,...B.route]).size>=4)
    marquer(173,Math.max(0,h-1),j,"La même pièce retrouve son départ par un circuit de trois prises.");
  }
  last.push(j);placementsAdverses.set(id,last);

  if(B.captured.length===2&&formes.pli){
   marquer(161,j-1,j,"Deux pièces sont offertes sur deux diagonales, en renversé.");
   const min=opts.filter(t=>t.origin!==d&&t.victims.length===1);
   if(B.captured.every(v=>min.some(t=>t.victims[0]===v)))
    marquer(162,j-1,j,"Les deux victimes du renversé peuvent aussi être prises séparément par des prises minoritaires.");
   const l=lunettes(A.before).find(l=>l.centre===x&&l.type==="bicolore");
   const lunetteRenversee=prise(A)&&A.captured.includes(B.route[1])&&B.captured[1]===x;
   if(lunetteRenversee||l&&B.captured.includes(x)&&l.bords.every(v=>carte.has(v)))
    marquer(163,j-1,j,"La lunette renversée libère le premier atterrissage et le pion entré en "+x+" est offert avec l’autre.");
   if(prise(A)&&B.captured.includes(x)&&formes.d.some(d=>oppose(direction(...A.route.slice(-2)),d)))
    marquer(164,j-1,j,"La prise alliée en sens opposé déclenche l’offre de deux pièces en renversé.");
   const miroir=leg.find(t=>t.origin!==d&&ensemble(t.victims,B.captured)&&motifTrajet(t).pli&&t.victims[0]!==B.captured[0]);
   if(miroir)marquer(165,j-1,j,"Les preneurs "+d+" et "+miroir.origin+" peuvent prendre les deux mêmes pions en ordre opposé.");
  }
  if(B.captured.length===2&&!formes.pli&&opts.some(t=>t.origin!==d&&t.victims.length===1&&B.captured.includes(t.victims[0])))
   marquer(178,j-1,j,"La rafle prend deux pions alignés ; un autre preneur n’en prendrait qu’un.");
  if(B.captured.length===3){
   const t=formes.tours, type=t.every(x=>x===0)?"aligné":formes.pied?"en pied-de-poule":t.every(x=>x!==0)?"en serpentin":null;
   if(type)marquer(166,j-1,j,"L’offre donne trois pions, "+type+".");
   if(formes.pied&&opts.some(o=>o.origin!==d&&o.victims.length<3&&o.victims.some(v=>B.captured.includes(v))))
    marquer(167,j-1,j,"Trois pions en pied-de-poule l’emportent sur une prise concurrente qui partage une victime.");
   if(t[0]===0&&t[1]!==0)marquer(168,j-1,j,"La prise dessine un L : deux sauts droits puis un virage.");
   if(t[0]!==0&&t[1]===0)marquer(169,j-1,j,"La prise dessine le L en sens inverse : virage puis deux sauts alignés.");
  }
  if(prise(A)&&carte.get(d)?.king&&!p[j-1].get(debut(A))?.king&&B.captured.includes(x)&&
      direction(...A.route.slice(-2)).every((v,k)=>v===direction(B.route[0],B.route[B.captured.indexOf(x)+1])[k])&&
      parcourt(B).includes(debut(A)))
   marquer(179,j-1,j,"Le pion prend, puis la dame adverse le reprend sur la même diagonale et dans le même sens.");
  // Deux offres ordonnées de part et d'autre, avec les mêmes preneurs.
  if(j>=7){
   const h=j-7, q=[1,3,5,7].map(k=>moves[h+k]);
   const t=[1,3,5,7].map(k=>trace[h+k].id), a=[0,2,4,6].map(k=>moves[h+k]);
   const F=q.map(m=>direction(debut(m),fin(m)));
   const quatre=q.every((b,k)=>b.captured.length===1&&!prise(a[k])&&b.captured[0]===fin(a[k]));
   const heurte=moves.findIndex((r,k)=>k>j&&k<=j+5&&k%2===0&&
      q.slice(2).every((_,z)=>trace[k].victimes.includes(trace[h+5+z*2].id)));
   const ferme=heurte>=0||R&&prise(R)&&q.some(b=>R.captured.includes(fin(b)));
   if(quatre&&ferme&&t[0]===t[3]&&t[1]===t[2]&&t[0]!==t[1]&&
      memeDirection(F[0],F[1])&&memeDirection(F[2],F[3])&&!memeDirection(F[0],F[2]))
    marquer(181,h,j,"Quatre offres d’un pion : les deux preneurs alternent selon l’ordre A–B–B–A et dessinent deux chevrons.");
  }

  if(prise(B)&&R&&prise(R)){
   const t=trace[j].id, c1=R.captured[0], depart=debut(R), ancien=trace[j+1].avant.get(c1);
   if(ancien===t&&e===c1&&prise(A)&&B.captured.includes(fin(A))){
    marquer(143,j-1,j+1,"La première rafle se donne à reprendre ; cette réponse place le premier chaînon de la seconde en "+c1+".");
    const a=motifTrajet(A), r=motifTrajet(R), dirA=direction(debut(A),fin(A));
    const dirB=direction(d,e), dirR=direction(debut(R),R.route[1]);
    const dirFin=r.d.at(-1);
    if(colline(dirA,dirB)&&!colline(dirB,dirR)&&memeDirection(dirA,dirR.map((n,k)=>k===1?-n:n))||
       !colline(dirA,dirB)&&!colline(dirB,dirR)&&memeDirection(dirR,dirA))
      marquer(144,j-1,j+1,"Les deux reprises avancent sur des diagonales parallèles séparées par un changement de marche.");
    if(oppose(dirR,dirA)&&determinant(dirA,dirB)!==0&&(R.route.length>=3||xy(debut(A))[1]===xy(fin(R))[1]))
      marquer(145,j-1,j+1,"Le ricochet revient dans la direction opposée et referme un trajet en O.");
    if(croiser(A,R)||R.route[1]===debut(A)&&determinant(dirA,dirR)!==0||fin(A)===fin(R)&&xy(debut(A))[1]===xy(debut(R))[1]&&debut(A)!==debut(R))
      marquer(146,j-1,j+1,"Les trajectoires des rafles du ricochet se croisent en X.");
    if(determinant(dirA,dirR)!==0&&(r.pli&&oppose(dirB,dirFin)||fin(A)===fin(R)&&xy(debut(A))[0]===xy(debut(R))[0]&&debut(A)!==debut(R)))
      marquer(147,j-1,j+1,"Les directions du ricochet divergent autour du même chaînon, en fourche.");
    if(j>=3&&prise(moves[j-3])&&prise(moves[j-2])&&moves[j-2].captured.includes(fin(A))||
       j>=5&&prise(moves[j-3])&&prise(moves[j-2])&&moves[j-3].captured.length>=2&&
        moves[j-3].route.at(-1)!==debut(A)&&R.captured.length>=2)
      marquer(148,j-3,j+1,"Une offre lance le mécanisme direct, mais la première reprise sert d’abord à préparer le ricochet.");
    const q=vacances(j+1).find(q=>q.c===R.route[1]&&q.j>=j-5&&q.j<j&&q.retiree&&q.camp===opp);
    const occupe=q&&moves.slice(q.j,j).some((m,k)=>p[q.j+k].get(c1)?.camp===allie);
    if(q&&occupe)
      marquer(149,q.j,j+1,"Une prise préparatoire enlève le premier palier en "+q.c+" ; une pièce alliée occupait le futur premier chaînon.",[q]);
   }
   for(const q of vacances(j+1).filter(t=>t.j>=j-4&&t.j<j&&t.camp===opp&&t.quitte)){
    const o=moves[q.j], f=moves[q.j-1];
    if(f&&o.captured.includes(fin(f)))
      marquer(140,Math.max(0,q.j-1),j+1,"Le pion gênant quitte "+q.c+" sur une offre ; la rafle passe ensuite par cette case.",[q]);
   }
   const remplace=trace[j+1].victimes.findIndex((v,k)=>{
    const c=R.captured[k], h=pose(v,j+1,j-6);
    return h>=1&&h%2===1&&moves.slice(Math.max(0,h-6),h).some((m,k)=>{
     const q=Math.max(0,h-6)+k;return debut(m)===c&&p[q].get(c)?.camp===opp&&trace[q].id!==v;
    });
   });
   if(remplace>=0){
    const c=R.captured[remplace],h=pose(trace[j+1].victimes[remplace],j+1,j-6);
    marquer(141,Math.max(0,h-2),j+1,"Une autre pièce adverse reprend en "+c+" la place laissée libre pour la rafle.");
   }
   if(prec!==undefined&&prec===j-2&&trace[prec].id===id&&!prise(A)&&B.captured.length>=1&&
      B.captured.includes(x)&&R.captured.includes(e)&&
      colline(direction(debut(moves[prec]),fin(moves[prec])),direction(d,e))===false)
    marquer(142,prec-1,j+1,"Le preneur adverse est redirigé puis absorbe les offres utiles à la rafle.");
   if(prec!==undefined&&prec<j-2&&R.captured.includes(e)){
    const X=moves[prec], piece=trace[prec].id;
    const menace=(brut(prec)??[]).some(t=>t.origin===debut(X)&&t.victims.some(v=>
      trace[prec].avant.get(v)===trace[j+1].id));
    if(menace)marquer(139,Math.max(0,prec-1),j+1,"Une offre chasse la pièce qui aurait pu prendre le futur rafleur.");
   }
   for(let h=Math.max(1,j-5);h<j;h+=1){
    const t=moves[h], s=debut(t), id=trace[h].id;
    const actuelle=place(id,j);
    if(h%2!==1||!prise(t)||!actuelle||carte.has(s)||!voisin(s,x)||!B.captured.includes(x))continue;
    const copie=new Map(carte);copie.delete(actuelle);copie.set(s,carte.get(actuelle));
    if(local(copie,s,x))marquer(139,h-1,j+1,"Le pion chassé de "+s+" aurait pu prendre l’offre en "+x+" s’il était encore à sa place.");
   }
   if(prise(A)){
    const col=debut(A),piece=trace[j-1].id;
    if((brut(j-2)??[]).some(t=>t.victims.includes(col))&&!trace[j].victimes.includes(piece))
      marquer(139,Math.max(0,j-3),j+1,"Le pion allié menacé est déplacé avant la rafle.");
   }
  }
  if(j>2){
   for(const q of vacances(j).filter(q=>q.j>=j-4&&q.camp===allie&&q.quitte&&q.j<j-1)){
    if(Math.abs(q.j-j)<=4&&prise(B))
     marquer(140,q.j,j,"Le départ de la pièce alliée en "+q.c+" dégage un trajet de prise adverse.",[q]);
   }
  }

  // Les choix adverses sont comparés sur leurs routes effectives, avant
  // toute interprétation du résultat. Les répliques sont légales.
  if(leg.length>=2){
   const org=leg.filter(t=>t.origin===d), same=leg.filter(t=>t.victims.includes(x));
   const convergences=leg.flatMap((u,i)=>leg.slice(i+1).filter(v=>v.origin!==u.origin&&res(u)===res(v)).map(v=>[u,v]));
   for(const [k,t] of leg.entries())for(const q of leg.slice(k+1)){
    if(t.origin!==q.origin&&contient(t.victims,q.victims)&&t.route.slice(1).some(v=>q.route.slice(1).includes(v)))
      marquer(156,j-1,j,"Les prises de deux adversaires se rejoignent sur une même case et partagent une victime.");
   }
   for(const [u,v] of convergences){
    marquer(155,j-1,j,"Les preneurs "+u.origin+" et "+v.origin+" convergent vers "+res(u)+".");
    if(contient(u.victims,v.victims))marquer(156,j-1,j,"Deux preneurs convergent vers "+res(u)+" et prennent au moins une même pièce.");
   }
   for(const [i,t] of leg.entries())for(const q of leg.slice(i+1)){
    if(t.origin!==q.origin&&croiser(t,q)&&!autres.some(s=>s.faits.mecanique_99&&s.fin===j+1))
     marquer(157,j-1,j,"Les deux routes de prises se croisent, sans temps de repos établi.");
   }
   const memeVictime=[...new Set((same.length>1?same:leg).flatMap(u=>u.victims))].find(v=>
     [...new Set(leg.filter(t=>t.victims.includes(v)).map(t=>t.origin))].length>=2);
   if(memeVictime!==undefined){
    const g=leg.filter(t=>t.victims.includes(memeVictime));
    const reps=g.map(t=>priseRep(carte,t,allie));
    if(g.length<=10&&reps.every(t=>t.length)){
     const finPreuve=R&&prise(R)?j+1:j;
     const couple=reps[0].find(r=>reps.slice(1).every(rs=>rs.some(s=>
       s.victims.length===r.victims.length&&colline(direction(...s.route.slice(0,2)),direction(...r.route.slice(0,2))))));
     if(couple)marquer(150,j-1,finPreuve,"Les deux prises du même pion sont reprises par des trajets parallèles de même longueur.");
     const miroir=reps[0].some(r=>reps.slice(1).every(rs=>rs.some(s=>
      s.origin!==r.origin&&s.victims.length===r.victims.length&&
      direction(...s.route.slice(0,2))[0]===-direction(...r.route.slice(0,2))[0]&&
      direction(...s.route.slice(0,2))[1]===direction(...r.route.slice(0,2))[1])));
     if(miroir)marquer(151,j-1,finPreuve,"Deux pièces alliées différentes donnent des reprises symétriques du même pion offert.");
     if(!couple||reps.some(rs=>!rs.some(s=>s.origin===couple.origin)))
      marquer(152,j-1,finPreuve,"Les deux prises du même pion ont des répliques distinctes qui reprennent le preneur.");
     const pivot=reps[0].find(r=>reps.slice(1).every(rs=>rs.some(s=>s.origin===r.origin&&
      !memeDirection(direction(...s.route.slice(0,2)),direction(...r.route.slice(0,2))))));
     if(pivot)marquer(138,j-1,finPreuve,"La même pièce en "+pivot.origin+" reprend dans une direction différente selon le choix adverse.");
    }
    if(distinct.length>=3&&convergences.length){
     const reps=leg.slice(0,10).map(t=>priseRep(carte,t,allie));
     if(leg.length<=10&&reps.every(g=>g.length)){
      const groupes=new Set(reps.map(g=>g[0].origin));
      marquer(groupes.size===1?153:154,j-1,prise(R)?j+1:j,"Trois preneurs adverses, dont deux convergent ; les reprises légales couvrent les trois choix.");
     }
    }
   }
   if(org.length>=2&&org.length<=8&&new Set(org.map(res)).size>=2&&R&&prise(R)){
    const cases=org.map(t=>({t,rep:priseRep(carte,t,allie)}));
    if(cases.every(c=>c.rep.length)){
      const autrePrend=cases.every(({t},i)=>{
       const alt=cases.find((_,k)=>k!==i)?.t.victims.find(v=>!t.victims.includes(v));
       if(alt===undefined)return false;
       const q=jouer(carte,t);
       return optionsSansPriorite(q,allie)?.some(m=>{
        const qq=jouer(q,m);
        return (optionsSansPriorite(qq,opp)??[]).some(n=>n.origin!==res(t)&&n.victims.includes(alt));
       });
      });
      if(autrePrend)marquer(158,j-1,Math.min(j+2,moves.length-1),"Quel que soit le choix de ce preneur, une autre pièce adverse prend l’offre laissée.");
      const reponses=cases.map(({t,rep})=>rep.map(m=>cle(jouer(jouer(carte,t),m))));
      if(reponses[0].some(k=>reponses.slice(1).every(s=>s.includes(k))))
        marquer(159,j-1,j+1,"Les deux trajets de la même pièce mènent à la même position après la reprise.");
    }
   }
   if(leg.length<=8&&org.length>=2&&new Set(org.map(res)).size>=2&&carte.get(d)?.king){
    const reponses=org.map(t=>{
     const q=jouer(carte,t);
     return (optionsSansPriorite(q,allie)??[]).filter(m=>m.victims.includes(res(t))||
       !m.victims.length&&captureForcee(jouer(q,m),opp,allie,res(t),4,450)===true);
    });
    const pivot=reponses[0].find(r=>reponses.slice(1).every(rs=>rs.some(s=>s.origin===r.origin&&
      !memeDirection(direction(...s.route.slice(0,2)),direction(...r.route.slice(0,2))))));
    if(pivot)marquer(138,j-1,Math.min(j+1,moves.length-1),"La pièce en "+pivot.origin+" change de direction selon la prise de la dame ; chaque réponse mène à sa capture.");
    else if(reponses.every(x=>x.length))
      piste(138,j-1,j,"Des réponses existent pour chaque trajet de la dame, mais le pivot commun n’est pas établi.");
   }
   if(distinct.length===3&&convergences.length&&memeVictime!==undefined&&leg.length<=8){
    const repr=leg.map(t=>captureForcee(jouer(carte,t),allie,allie,res(t),5,900));
    if(repr.every(x=>x===true))marquer(154,j-1,Math.min(j+1,moves.length-1),"Trois preneurs en patte-d’oie : deux visent le même pion, deux convergent ; chaque preneur est capturable.");
    else piste(154,j-1,j,"Trois réponses forment une patte-d’oie, mais leur réfutation n’est pas prouvée pour toutes les branches.");
   }
   if(distinct.length===2&&leg.length===2&&!contient(leg[0].victims,leg[1].victims)){
    const ret=leg.map((u,k)=>{
     const v=leg[1-k], q=jouer(carte,u), a=optionsSansPriorite(q,allie)??[];
     return a.flatMap(m=>{
      if(m.victims.includes(v.origin))return [];
      const qq=jouer(q,m);
      return (optionsSansPriorite(qq,opp)??[]).filter(n=>n.origin===v.origin&&ensemble(n.victims,v.victims))
       .map(n=>cle(jouer(qq,n)));
     });
    });
    if(ret[0].some(k=>ret[1].includes(k)))
      marquer(160,j-1,Math.min(j+2,moves.length-1),"Deux prises indépendantes peuvent s’inverser et aboutissent à la même position.");
    else if(ret.every(t=>t.length))
      piste(160,j-1,j,"Les deux prises peuvent s’inverser ; la convergence vers une même position n’est pas établie.");
   }
  }
  if(!prise(A)){
   const l=lunettes(A.before).find(l=>l.centre===x&&l.bords.every(v=>carte.has(v)));
   if(l&&R&&debut(R)===x&&l.bords.includes(R.captured[0]))
    marquer(176,j-1,j+1,"La pièce entre entre les deux pions en "+x+", puis prend l’un des bords.");
   if(l&&carte.get(d)?.king&&parcourt(B).includes(x)&&B.captured.includes(x))
    marquer(177,j-1,j,"L’entrée en "+x+" attire la dame adverse à travers l’intervalle.");
  }
 }

 // Fourche, enfilade, opposition, ou prise en chaîne des deux pièces.
 for(let i=0;i<moves.length;i+=2){
  const a=moves[i], d=fin(a), apres=p[i+1], pion=apres.get(d);
  if(!pion||pion.camp!==allie)continue;
  const uniques=[...new Set(prisesLocales(apres,d).map(t=>t.victime))];
  if(!uniques.length)continue;
  const menaces=(optionsSansPriorite(apres,allie)??[]).filter(r=>r.origin===d);
  for(const u of uniques){
   const di=direction(d,u);
   const orteil=Array.from({length:8},(_,k)=>pas(u,di,k+1)).filter(Boolean).find(v=>apres.has(v));
   if(!orteil||apres.get(orteil).camp!==opp||menaces.some(r=>r.victims.includes(u)&&r.victims.includes(orteil)))continue;
   const h=moves.findIndex((m,k)=>k>=i+2&&k<=i+4&&trace[k].id===trace[i].id&&m.captured.includes(u));
   if(h>=0)marquer(135,i,h,"La pièce en "+orteil+" se trouve dans l’enfilade de "+u+". Les deux ne peuvent pas être prises dans la même rafle.");
  }
  for(let j=0;j<uniques.length;j++)for(let k=j+1;k<uniques.length;k++){
   const [u,v]=[uniques[j],uniques[k]], A=direction(d,u),B=direction(d,v);
   if(pose(trace[i].apres.get(u),i+1,i-4)<0&&pose(trace[i].apres.get(v),i+1,i-4)<0&&
      local(p[i],debut(a),u)&&local(p[i],debut(a),v))continue;
   const suite=menaces.find(m=>m.victims.includes(u)&&m.victims.includes(v));
   if(suite&&pion.king)marquer(137,i,i,"La dame attaque "+u+" et "+v+" et peut les prendre dans une seule rafle.");
   if(!suite&&oppose(A,B))marquer(136,i,i,"Deux pièces en opposition sont attaquées en "+u+" et "+v+" ; aucune rafle ne les prend ensemble.");
   if(!suite&&colline(A,B)&&!oppose(A,B))marquer(135,i,i,"Deux pièces sont menacées le long de la même diagonale, sans prise en chaîne.");
   if(!suite&&determinant(A,B)!==0)marquer(134,i,i,"Deux directions de prise : les pièces en "+u+" et "+v+" forment la fourche.");
  }
 }
 for(let i=0;i<moves.length;i++){
  const m=moves[i],d=debut(m);
  if(m.captured.length>=4&&fin(m)===d){
   const choix=(brut(i)??[]).filter(t=>t.origin===d&&res(t)===d&&ensemble(t.victims,m.captured)&&!meme(t.route,m.route));
   const a=direction(d,m.route[1]);
   for(const t of choix){
    const b=direction(d,t.route[1]);
    if(oppose(a,b))marquer(174,Math.max(0,i-1),i,"La rafle revient en "+d+" ; le tour inverse part dans la direction opposée.");
    if(!colline(a,b))marquer(175,Math.max(0,i-1),i,"La rafle fait le tour complet ; l’autre sens s’engage en fourche.");
   }
  }
 }
 // Le damier final d'un préfixe peut déjà prouver les deux sens
 // d'une boucle ou plusieurs reprises, sans choisir une suite imprimée.
 const z=moves.length,last=moves.at(-1), optsFin=brut(z)??[], legFin=optsFin.filter(t=>t.victims.length===max(optsFin));
 if(optsFin.length>=2){
  for(const a of legFin.filter(t=>t.origin===res(t)&&t.victims.length>=4)){
   const t=legFin.find(b=>b.origin===a.origin&&res(b)===a.origin&&ensemble(a.victims,b.victims)&&
    !memeDirection(direction(...a.route.slice(0,2)),direction(...b.route.slice(0,2))));
   if(!t)continue;
   const o=oppose(direction(...a.route.slice(0,2)),direction(...t.route.slice(0,2)));
   marquer(o?174:175,Math.max(0,z-2),z-1,"Le dernier damier vérifié offre deux tours complets légaux : "+
      a.route.join("×")+" ou "+t.route.join("×")+". Aucune des deux suites n’est imposée.");
  }
 }
 if(z%2===1&&legFin.length>=2&&legFin.length<=12){
  const groupes=legFin.filter(t=>t.victims.includes(fin(last)));
  if(new Set(groupes.map(t=>t.origin)).size===2){
   const reponses=groupes.map(t=>priseRep(p[z],t,allie));
   if(reponses.every(r=>r.length)){
    const commun=reponses[0].find(r=>reponses.slice(1).every(rs=>rs.some(s=>s.origin===r.origin&&s.victims.length===r.victims.length)));
    if(commun)marquer(150,Math.max(0,z-2),z-1,"Deux adversaires peuvent prendre le même pion ; dans les deux cas, la pièce en "+commun.origin+" peut reprendre autant de pièces.");
    else marquer(152,Math.max(0,z-2),z-1,"Les deux prises possibles du pion offert ont des reprises légales distinctes.");
   }
  }
  if(new Set(legFin.map(t=>t.origin)).size===1&&new Set(legFin.map(res)).size>=2&&legFin.length<=5){
   const autresPreneurs=legFin.every(t=>{
    const alt=legFin.find(k=>k!==t)?.victims.find(v=>!t.victims.includes(v));if(!alt)return false;
    const q=jouer(p[z],t);
    return (optionsSansPriorite(q,allie)??[]).some(a=>(optionsSansPriorite(jouer(q,a),opp)??[]).
       some(n=>n.origin!==res(t)&&n.victims.includes(alt)));
   });
   if(autresPreneurs)marquer(158,Math.max(0,z-2),z-1,"Les deux trajets de la même pièce laissent une offre que peut prendre un autre adversaire.");
  }
 }
 const rappels=out.filter(e=>e.faits.trace_170);
 for(const a of rappels)for(const b of rappels){
    if(b.fin<=a.fin||b.debut-a.fin>9||b.fin-a.fin>10)continue;
    const ia=a.fin-1, ib=b.fin-1, pivot=debut(moves[ia]);
    const entreeA=ia-2, entreeB=ib-2;
    if(debut(moves[ib])===pivot&&estBord(pivot)&&trace[ia].id!==trace[ib].id&&
       fin(moves[entreeA])===pivot&&fin(moves[entreeB])===pivot&&
       (brut(entreeA)??[]).some(t=>t.origin===fin(moves[ib])&&res(t)===pivot))
      marquer(101,Math.max(0,entreeA-1),ib,"Deux pièces convergent vers le même pivot de bord, en "+pivot+", puis reviennent chacune par rappel.");
 }

 // Sablier : la divergence de tempo est liée au pion rappelé et au bord.
 for(const e of autres.filter(x=>x.fin&&[93,94,95,96,97,98].some(k=>x.faits["mecanique_"+k]))){
  const j=e.fin-1;
  const rappel=out.find(x=>x.faits.trace_170&&x.fin<=j+2&&x.fin>=j-5);
  const contact=out.find(x=>x.faits.trace_155&&x.fin<=j+2&&x.fin>=j-6);
  if(rappel&&contact&&moves.slice(Math.max(0,j-4),j+1).some(m=>m.route.some(estBord)))
   marquer(101,Math.min(rappel.debut-1,contact.debut-1,e.debut-1),Math.max(j,rappel.fin-1,contact.fin-1),
     "La convergence sur le bord et le rappel conduisent à deux prises possibles et libèrent le temps de repos.");
 }
}

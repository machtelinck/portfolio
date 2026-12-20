import {xy,prisesLocales,lunettes,fin,debut,prise,notation,direction,determinant,longueur,voisin,estBord,pas,prolonge,parcourt,segment,max,local,calmes,optionsSansPriorite,jouer,captureForcee} from "./plateau181.mjs";
const carteSupport=(p,o,v,e)=>p.get(o)?.camp===p.get(v)?.camp&&voisin(e,v)&&prolonge(e,v)===o;
const ligne=(a,b,c)=>!!a&&!!b&&!!c&&determinant(direction(a,b),direction(b,c))===0;

export function arrets(moves,c,autres){
 const {p,allie,opp,trace,brut,pose,capt,mouvement,place,vacances,marquer,piste}=c;
 const capturesDame=new Map(), gardes=new Map();
 const soutient=(pion,support,ennemi)=>voisin(pion,support)&&!!ennemi&&
   ligne(ennemi,pion,support)&&direction(pion,support).some((n,k)=>n!==direction(pion,ennemi)[k]);
 for(let j=1;j<moves.length;j+=2){
  const b=moves[j], a=moves[j-1],r=moves[j+1], B=debut(b),z=fin(b), id=trace[j].id;
  const etat=p[j], pre=p[j-1], apres=p[j+1], actives=brut(j)??[], Q=etat.get(B), aQ=apres.get(z);
  const maximales=actives.filter(o=>o.victims.length===b.captured.length&&o.victims.length);
  const rep=r&&r.captured.includes(z), vu=capt(id,j+1,Math.min(j+12,moves.length-1));
  const offert=fin(a), vac=vacances(j), vide=vac.find(e=>e.j===j-1&&e.quitte);
  if(aQ?.king&&!Q?.king&&prise(b)){
   const h=mouvement(id,j+1,Math.min(j+10,moves.length-1));
   if(h>=0&&prise(moves[h])){
    if(h===j+2&&!prise(r)&&(brut(h)??[]).some(t=>t.origin===debut(moves[h]))&&
       (brut(h)??[]).filter(t=>t.victims.length===moves[h].captured.length).every(t=>t.origin===debut(moves[h])))
       marquer(103,j-1,h,"La promotion forcée oblige la nouvelle dame à prendre et laisse un temps de repos.");
    const faitGagner=vu>h&&vu<=h+3&&moves[vu].captured.length>=1;
    const arrive=fin(moves[h]);
    const construit=faitGagner||moves[h+1]?.captured.includes(arrive)||vacances(h+1).some(q=>q.j===h);
    if(construit)marquer(114,j-1,faitGagner?vu:Math.min(h+1,moves.length-1),
      "L’adversaire est envoyé à dame, puis la prise de cette dame fournit la suite de la combinaison.");
   }
  }
  // Appui et aiguillage : on regarde les sauts avant et après le retrait
  // virtuel du pion d'appui, pas simplement deux pièces adjacentes.
  if(p[j].get(offert)?.camp===allie&&!prise(a)){
   for(const [e,piece] of etat){
    if(piece.camp!==opp)continue;
    for(const [v,t] of etat){
     if(t.camp!==allie||!voisin(e,v)||!voisin(v,offert)&&v!==offert)continue;
     const u=prolonge(e,v);
     if(u===undefined||etat.get(u)?.camp!==allie||local(etat,e,v))continue;
     const q=new Map(etat);q.delete(u);
     if(!local(q,e,v))continue;
     if(v===offert||u===offert)
      marquer(e===B&&prise(b)?105:104,j-1,j,"L’appui en "+u+" ferme la prise de "+v+" depuis "+e+
        (e===B&&prise(b)?" et oriente le preneur vers une autre route.":"."),[{c:u,j:j-1}]);
    }
   }
  }
  if(prise(b)){
   const sans=new Map(etat);sans.delete(offert);
   const variantes=optionsSansPriorite(sans,opp)??[];
   const dirige=variantes.find(t=>t.origin!==B&&t.victims[0]===b.captured[0]&&t.route[1]===offert);
   if(dirige&&carteSupport(etat,offert,b.captured[0],dirige.origin))
      marquer(105,j-1,j,"L’appui en "+offert+" ferme cette direction de prise : l’adversaire prend le pion en "+b.captured[0]+" avec un autre preneur.",[{c:offert,j:j-1}]);
  }
  if(prise(a)&&prise(b)&&vide&&maximales.some(o=>o.origin===B)&&
    actives.some(o=>o.origin!==B&&o.victims.includes(offert)&&!b.captured.includes(offert)))
   marquer(102,j-1,j,"La prise alliée libère une trappe et laisse une prise séparée sur la pièce offerte.",[vide]);
  if(prise(b)&&r){
   for(const l of lunettes(b.before)){
    if(l.centre!==z||b.captured.some(x=>l.bords.includes(x))||r.captured.includes(z))continue;
    const soutien=l.bords.find(e=>etat.get(e)?.camp===opp), pion=l.bords.find(e=>etat.get(e)?.camp===allie);
    if(!soutien||!pion||!local(new Map([...apres].filter(([e])=>e!==soutien)),pion,z)||local(apres,pion,z))continue;
    const h=pose(trace[j].avant.get(soutien),j,j-8);
    if(h>=0)marquer(106,h,j,"L’appui adverse en "+soutien+" ferme la lunette ; la pièce entre en "+z+" sans être prise.",[{c:soutien,j:h}]);
   }
  }
  if(!Q?.king||!prise(b))continue;
  const V=b.route.at(-2), avantDerniere=b.captured.at(-1), rayon=direction(V,z);
  const prolongement=Array.from({length:9},(_,i)=>pas(z,rayon,i+1)).filter(Boolean);
  const bloc=prolongement.find(e=>apres.has(e)||b.captured.includes(e));
  const estFantome=bloc!==undefined&&b.captured.includes(bloc);
  const limite=bloc!==undefined&&(
    estFantome||apres.get(bloc)?.camp===opp||pas(bloc,rayon)===undefined||apres.has(pas(bloc,rayon)));
  if(limite&&estFantome&&b.captured.indexOf(bloc)<b.captured.length-1)
   marquer(109,j-1,j,"La dame s’arrête : la pièce déjà prise en "+bloc+" reste sur le damier jusqu’à la fin de la rafle.",[{c:bloc,j}]);
  if(limite&&!estFantome&&apres.get(bloc)?.camp===opp){
   const h=pose(trace[j].avant.get(bloc),j,Math.max(0,j-12));
   if(h>=0)marquer(107,Math.max(0,h-1),j,"Le pion adverse placé en "+bloc+" limite les cases d’atterrissage de sa dame.",[{c:bloc,j}]);
  }
  if(limite&&!rep&&!prise(a)&&vide)
   marquer(108,j-1,j,"Le déplacement ouvre la trappe et la dame s’arrête devant "+bloc+", sans être reprise aussitôt.",[vide,{c:bloc,j}]);
  if(limite&&bloc===offert&&!prise(a)&&voisin(z,bloc)&&
     (prisesLocales(apres,bloc).length||rep))
   marquer(113,j-1,rep?j+1:j,"Le pion collé en "+bloc+" limite la course de la dame.",[{c:bloc,j}]);
  if(rep){
   capturesDame.set(j,{r,z,id});
   const R=debut(r), appui=b.captured.find(e=>soutient(R,e,z));
   if(appui!==undefined){
    marquer(110,j-1,j+1,"La dame prend l’appui en "+appui+" ; le pion soutenu en "+R+" reprend la dame.",[{c:appui,j}]);
    if(estFantome||b.captured.slice(0,-1).some(e=>prolongement.includes(e)))
     marquer(111,j-1,j+1,"La dame est arrêtée par une pièce déjà prise et le pion privé d’appui la reprend.",[{c:appui,j}]);
   }
   const h=pose(id,j,j-12);
   if(h>=1&&h%2===1&&prise(moves[h])&&trace[h].id===id&&trace[j].id===id&&
      (trace[h].victimes.includes(trace[h-1].id)||trace[j].victimes.includes(trace[j-1].id)))
    marquer(115,h-1,j+1,"Deux offres font avancer la même dame jusqu’à la case "+z+", où elle est reprise.");
   if(b.captured.length>=2&&determinant(direction(...b.route.slice(0,2)),direction(b.route[1],b.route[2]))!==0)
    marquer(116,j-1,j+1,"Une seule offre donne "+b.captured.length+" pièces en renversé ; la dame est reprise en "+z+".");
  }
  const suivant=mouvement(id,j+1,Math.min(j+5,moves.length-1));
  if(suivant>=j+2&&prise(moves[suivant])){
   const victime=trace[suivant].victimes.find(v=>{const s=place(v,j);return b.captured.some(q=>voisin(s,q));});
   if(victime!==undefined&&vacances(suivant).some(e=>e.j===j||e.j===j+1))
    marquer(112,j-1,suivant,"La dame enlève d’abord l’appui, puis revient prendre le pion soutenu dans un deuxième temps.");
   const autresChoix=maximales.filter(x=>x.origin===B);
   if(autresChoix.length>=2&&prise(r)&&rep===false&&
     autresChoix.some(t=>t.victims[0]!==b.captured[0])){
     const finA=fin(moves[suivant]);
     const h=capt(id,suivant+1,Math.min(suivant+4,moves.length-1));
     if(h>=0&&autresChoix.every(t=>{
      const q=jouer(etat,t);
      return captureForcee(q,allie,allie,t.route.at(-1),4,500)===true;
     }))marquer(131,j-1,h,"La dame a deux ordres de prise ; les deux lui coûtent la dame dans l’horizon examiné.");
   }
  }
 }

 // Mobilité d'une seule pièce et conséquences de TOUTES les réponses
 // légales à un nœud. Un budget épuisé ne produit aucun thème universel.
 for(let i=0;i<moves.length;i+=2){
  const a=moves[i],b=moves[i+1], board=p[i+1], pre=p[i], R=fin(a);
  for(const [O,t] of board){
   if(t.camp!==opp)continue;
   const id=trace[i].apres.get(O), origin=place(id,i), calme=calmes(board,opp).filter(s=>s.origin===O);
   const voisins=[[1,1],[1,-1],[-1,1],[-1,-1]].map(d=>pas(O,d)).filter(Boolean);
   const appuis=voisins.filter(v=>board.get(v)?.camp===allie);
   if(t.king&&!calme.length&&!prisesLocales(board,O).length){
    const avantMobile=calmes(pre,opp).some(s=>s.origin===origin)||prisesLocales(pre,origin??O).length;
    if(voisins.length>=1&&voisins.every(v=>board.get(v)?.camp===opp)&&
       (avantMobile||prise(a)||i===0))
     marquer(125,i,i,"La dame en "+O+" est enfermée par ses propres pièces et le bord.");
    if(appuis.length&&(avantMobile||appuis.includes(R)||i===0)){
     marquer(126,i,i,"La dame en "+O+" n’a plus de sortie ; les pièces en "+appuis.join(", ")+" la verrouillent.");
     const secondVerrou=appuis.includes(R)&&p[i].get(R)===undefined&&
       (appuis.length>=2||board.has(prolonge(O,R)));
     if(secondVerrou&&i>=2&&prise(moves[i-1]))
      marquer(127,Math.max(0,i-2),i,"Une offre attire la pièce qui forme le second verrou ; le pion en "+R+" ferme alors la sortie de la dame.");
    }
   }
   const vieille=origin!==undefined?gardes.get(id):undefined;
   if(vieille&&b?.route[0]===O&&prise(b)&&i-vieille.i>=2&&i-vieille.i<=14&&
      (b.captured.includes(R)||vacances(i+1).some(q=>q.j===i&&vieille.appuis.includes(q.c))))
     marquer(128,vieille.i,i+1,"La pièce en "+O+" était doublement bloquée. L’offre différée lui ouvre une prise.");
   const appuiDouble=appuis.length>=2||appuis.some(v=>{
     const derriere=prolonge(O,v);
     return derriere!==undefined&&board.get(derriere)?.camp===allie;
   });
   if(!calme.length&&!prisesLocales(board,O).length&&appuiDouble){
     if(!vieille||i-vieille.i>14)gardes.set(id,{i,appuis:[...appuis,...appuis.map(v=>prolonge(O,v)).filter(Boolean)]});
   }
   const fwd=voisins.filter(v=>direction(O,v)[1]===(opp==="B"?1:-1));
   if(!t.king&&fwd.length&&!calme.length&&!prisesLocales(board,O).length&&fwd.some(v=>board.get(v)?.camp===allie)){
    const avait=calmes(pre,opp).some(s=>s.origin===origin);
    if(avait||fwd.includes(R)||i===0)
     marquer(123,i,i,"Le pion en "+O+" n’a plus d’avance ; le camp allié ferme "+fwd.filter(v=>board.get(v)?.camp===allie).join(", ")+".");
    const j=pose(id,i,i-4);
    if(j>=0&&j%2===1&&fin(moves[j])===O)
     marquer(124,Math.max(0,j-1),i,"Le pion adverse arrive en "+O+" et se bute contre une pièce alliée.");
   }
  }
  const options=optionsSansPriorite(board,opp);if(!options?.length)continue;
  for(const O of new Set(options.map(o=>o.origin))){
   const t=board.get(O),id=trace[i].apres.get(O);
   const k=capt(id,i+1,Math.min(i+11,moves.length-1));
   const perso=options.filter(x=>x.origin===O);
   const fuites=perso.filter(o=>!o.victims.length), prendQ=perso.filter(o=>o.victims.length);
   if(!t||perso.length>15||(k<0&&i!==moves.length-1&&b?.route[0]!==O))continue;
   if(!t.king&&(fuites.length!==2||p[i+1].size>15&&k<0))continue;
   if(t.king&&!fuites.length&&prendQ.length<2)continue;
   const branchesProuvees=perso.every(m=>captureForcee(jouer(board,m),allie,allie,m.route.at(-1),5,1600)===true);
   if(!branchesProuvees){
    if(t.king&&prendQ.length>=2&&new Set(prendQ.map(t=>t.route.at(-1))).size>=2)
     piste(129,i,i,"La dame a plusieurs prises légales ; leur issue n’est pas démontrée pour toutes les lignes.");
    if(t.king&&fuites.length>=2)
     piste(132,i,i,"La dame peut fuir par plusieurs cases ; leur réfutation n’est pas démontrée.");
    if(!t.king&&fuites.length===2&&fuites.every(m=>opp==="B"?m.route.at(-1)>=46:m.route.at(-1)<=5))
     piste(133,i,i,"Deux promotions sont possibles, mais elles ne sont pas toutes les deux réfutées à l’horizon examiné.");
    continue;
   }
   const h=k>=0?k:i;
   if(t.king&&fuites.length){
    const txt="Toutes les "+fuites.length+" sortie(s) légales de cette dame en "+O+" permettent de la capturer dans les cinq demi-coups examinés.";
    marquer(118,i,h,txt);
    const couloirs=new Set(fuites.map(m=>direction(O,m.route[1]).join()));
    if(couloirs.size===1)marquer(121,i,h,txt+" Elles passent toutes par le même couloir.");
    if(fuites.length>=2)marquer(132,i,h,txt);
    if(k>=0&&[...capturesDame].some(([j,o])=>j>i&&j<k&&o.id===id&&pose(id,j,j-8)>=i+1))
      marquer(119,i,k,txt+" La fuite est suivie des offres de la coulisse.");
    if(autres.some(e=>e.faits.trace_138&&Math.abs(e.debut-1-i)<=2))
      marquer(120,i,h,txt+" Les réponses pivotent autour de la même pièce alliée.");
    const obstacle=[...board].find(([v,z])=>z.camp===opp&&!z.king&&voisin(O,v)&&
      [...board].some(([c,pion])=>pion.camp===allie&&local(board,c,v)));
    if(obstacle&&capturesDame.has(k-1)&&moves[k-1].captured.length>=2)
      marquer(117,i,h,"Un pion adverse attaqué ferme une direction ; la dame ne peut éviter le trébuchet en fuyant.");
   }
   if(!t.king&&fuites.length===2)marquer(122,i,h,"Les deux sorties légales de ce pion permettent de le reprendre dans l’horizon examiné.");
   if(!t.king&&fuites.length===2&&fuites.every(m=>opp==="B"?m.route.at(-1)>=46:m.route.at(-1)<=5))
     marquer(133,i,h,"Les deux cases de promotion sont légales ; dans les deux cas, la pièce promue est capturable.");
   if(t.king&&prendQ.length>=2){
    const issues=new Set(prendQ.map(t=>t.route.at(-1)));
    if(issues.size>=2)marquer(129,i,h,"La dame a plusieurs prises, mais chacune permet sa capture dans l’horizon examiné.");
    if(issues.size>=2&&prendQ.every(t=>t.route.every(c=>xy(c).reduce((a,b)=>a+b)===9)))
     marquer(130,i,h,"Les prises de la dame suivent les deux sens de la grande diagonale ; leur réfutation est vérifiée à court terme.");
   }
  }
 }
}

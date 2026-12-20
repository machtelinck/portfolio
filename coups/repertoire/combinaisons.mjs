import {xy,pieces,prisesLocales,entreeLunette,directions,memeDirection} from "./geometrie.mjs?v=6";

const fin=m=>m.route.at(-1), prend=m=>!!m?.captured?.length;
const ecrit=m=>m.route[0]+(prend(m)?"×":"–")+fin(m);
const dir=(a,b)=>{const [u,v]=xy(a),[x,y]=xy(b);return [Math.sign(x-u),Math.sign(y-v)];};
const det=(a,b)=>a[0]*b[1]-a[1]*b[0];
const adj=(a,b)=>{if(!a||!b)return false;const [x,y]=xy(a),[u,v]=xy(b);return Math.abs(x-u)===1&&Math.abs(y-v)===1;};
const dist=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
const saut=(p,o,v,z)=>prisesLocales(p,o).some(x=>x.victime===v&&(z===undefined||x.arrivee===z));
const cases=new Map(Array.from({length:50},(_,i)=>[xy(i+1).join(),i+1]));
function chemin(a,b){
 const [x,y]=xy(a),[u,v]=xy(b),[dx,dy]=dir(a,b);
 if(Math.abs(x-u)!==Math.abs(y-v))return [];
 return Array.from({length:Math.abs(x-u)},(_,k)=>cases.get([x+(k+1)*dx,y+(k+1)*dy].join()));
}
function axeArriere(pion,rafle){
 const r=rafle.route;
 return adj(pion,r[0])&&memeDirection(dir(pion,r[0]),dir(r[0],r[1]));
}
function croise(a,b){
 const A=a.route,B=b.route;
 for(let i=1;i<A.length;i++)for(let j=1;j<B.length;j++){
  const [a0,a1,b0,b1]=[A[i-1],A[i],B[j-1],B[j]].map(xy);
  const orient=(x,y,z)=>det([y[0]-x[0],y[1]-x[1]],[z[0]-x[0],z[1]-x[1]]);
  if(orient(a0,a1,b0)*orient(a0,a1,b1)<0&&orient(b0,b1,a0)*orient(b0,b1,a1)<0)return true;
 }
 return false;
}

// Prises théoriques avant la priorité majoritaire. Les pièces prises restent
// des obstacles jusqu'à la fin de la rafle (règle internationale).
export function branches(p,camp){
 const out=[];let visite=0;
 function parcourir(etat,id,route,victimes){
  if(++visite>3000)throw RangeError("trop de branches");
  const o=route.at(-1);
  const ps=prisesLocales(etat,o).filter(({victime})=>!victimes.includes(victime));
  if(!ps.length&&victimes.length)out.push({origin:route[0],route,victims:victimes});
  for(const {victime,arrivee} of ps){
   const q=new Map(etat);q.delete(o);q.set(arrivee,id);
   parcourir(q,id,[...route,arrivee],[...victimes,victime]);
  }
 }
 try{for(const [c,id] of p)if(id.camp===camp)parcourir(p,id,[c],[]);}
 catch(e){if(e instanceof RangeError)return null;throw e;}
 return out;
}
const plusLong=(array)=>Math.max(0,...array.map(x=>x.victims.length));
const premierSaut=(a)=>a.route.slice(0,2);
const maxParOrigine=(offres)=>{
 const m=new Map();
 for(let o of offres)if(plusLong([o])>(m.get(o.origin)??0))m.set(o.origin,o.victims.length);
 return m;
};

export function episodesCombinaisons(moves){
 if(!moves.length||!moves.every(m=>m.before&&m.after&&Array.isArray(m.captured)))return [];
 const p=[pieces(moves[0].before),...moves.map(m=>pieces(m.after))];
 const camp=moves[0].before[0], adverse=camp==="W"?"B":"W";
 const ids=new Map([...p[0]].map(([c])=>[c,c]));
 const trace=moves.map((m,i)=>{
  const avant=new Map(ids), o=m.route[0], id=ids.get(o), prises=m.captured.map(c=>ids.get(c));
  ids.delete(o);for(const n of m.captured)ids.delete(n);ids.set(fin(m),id);
  return {avant,id,prises};
 });
 const out=[], trappes=new Map(), bombes=new Map(), inv=new Map();
 const preuve=(n,j,k,detail,ev=[])=>{
   if(!Number.isInteger(j)||!Number.isInteger(k)||j<0||j>=k||k>=moves.length)return;
   out.push({debut:j+1,fin:k+1,faits:{["mecanique_"+n]:true},
    geometrie:{paliers:ev.map(({c,j})=>({c,demiCoup:j+1}))},preuves:{[n]:{debut:j+1,detail}}});
 };
 const pose=(id,i,min=0)=>{for(let j=i-1;j>=Math.max(0,min);j--)if(trace[j].id===id)return j;return -1;};
 const trouvePrise=(id,j,k)=>trace.findIndex((t,h)=>h>=j&&h<=k&&t.prises.includes(id));
 // Cases nécessaires à la rafle, hors pièces réellement prises.
 const libres=m=>new Set(m.route.slice(1).flatMap((b,i)=>chemin(m.route[i],b))
   .filter(c=>c!==m.route[0]&&!m.captured.includes(c)));
 const memoVacances=new Map();
 const vacances=(i)=>{
   if(memoVacances.has(i))return memoVacances.get(i);
   const m=moves[i], b=libres(m), res=[];
   for(const c of b)for(let j=i-1;j>=0;j--){
     if(p[j+1].has(c))break;
     if(!p[j].has(c))continue;
     res.push({c,j,camp:p[j].get(c).camp,id:trace[j].avant.get(c),sortie:moves[j].route[0]===c,
        prise:moves[j].captured.includes(c)});
     break;
   }
   res.sort((a,b)=>b.j-a.j);memoVacances.set(i,res);return res;
 };
 const bloquePar=(b,origin,v,piece)=>{
   // Contrefactuel local, uniquement pour distinguer l'appui d'une présence fortuite.
   const copy=new Map(b);copy.delete(piece);
   return !saut(b,origin,v)&&saut(copy,origin,v);
 };

 for(let j=0;j<moves.length;j++){
  const a=moves[j],b=moves[j+1],r=moves[j+2],x=fin(a),d=a.route[0],after=p[j+1],before=p[j];
  if(j%2===0&&b&&prend(b)){
   const ob=b.offers??[],o=b.route[0],long=b.captured.length;
   const candidats=ob.filter(z=>z.origin!==o&&z.victims[0]===x);
   const id=trace[j].id;
   const garde=!trace[j+1].prises.includes(id);
   const repond=r?.route[0]===x&&prend(r);
   const local=prisesLocales(after,x);
   const colis=local.filter(q=>adj(x,q.victime));
   const fut=trouvePrise(id,j+3,Math.min(moves.length-1,j+8));
   for(const c of candidats){
    if(!garde||!repond||!colis.some(s=>s.victime===c.origin))continue;
    const longueur=plusLong(ob.filter(z=>z.origin===c.origin));
    if(long<=longueur)continue;
    const mutuel=c.victims.some(y=>b.captured.includes(y));
    preuve(mutuel?52:51,j,j+2,"Le pion collé en "+x+" échappe à "+c.origin+" ("+longueur+" prise(s) contre "+long+"), puis le prend.");
    const q=after.get(o);
    if(!mutuel&&q?.king){
     const libre=new Map(after);libre.delete(o);
     const rallonge=branches(libre,adverse)?.some(t=>t.origin===c.origin&&t.victims[0]===x&&t.victims.length>longueur);
     if(rallonge||[...after].some(([z,s])=>s.camp===camp&&z!==x&&bloquePar(after,c.origin,z,o)))
      preuve(53,j,j+2,"La dame en "+o+" bouche un saut de la prise minoritaire et impose sa propre rafle.",[{c:o,j:j+1}]);
    }
   }
   if(repond&&garde&&after.get(o)?.king){
    const z=fin(b), apresB=p[j+2];
    const c=r.captured[0], v=b.route.at(-2), prolonge=chemin(v,z);
    const dernier=dir(v,z),[u,w]=xy(z);
    const suite=cases.get([u+dernier[0],w+dernier[1]].join());
    if(colis.some(s=>s.victime===c)&&((suite===x)||apresB.has(x)&&adj(z,x)&&
     (prolonge.length>2||b.captured.length>=2)&&c!==z&&!saut(apresB,z,x)))
      preuve(54,j,j+2,"Le pion collé en "+x+" arrête la dame et joue ensuite sa propre prise.");
   }
   const touche=[...after].filter(([z,s])=>s.camp===adverse&&adj(x,z)
      &&(saut(after,z,x)||saut(after,x,z))).map(([z])=>z);
   if(garde&&fut>=0&&touche.length){
    const leur=moves[fut], poseur=trace[fut].id;
    const rival=touche.some(z=>trace[j+1].avant.get(z)===poseur);
    if(rival||candidats.length)preuve(55,j,fut,"Le pion collé en "+x+" reste en jeu après la première réponse et n’est repris qu’au demi-coup "+(fut+1)+".");
    if(rival&&leur.captured.length>=2&&leur.captured.some(v=>v!==x)&&candidats.length)
      preuve(57,j,fut,"Le pion collé survit au premier temps ; une nouvelle offre prolonge ensuite la prise du même adversaire.");
   }
   if(repond&&garde&&candidats.some(c=>colis.some(s=>s.victime===c.origin))){
    const alliés=[...after].filter(([z,s])=>s.camp===camp&&z!==x&&dist(z,x)<=2);
    const partenaire=alliés.find(([z])=>ob.some(q=>q.origin!==o&&q.origin!==candidats[0].origin&&q.victims[0]===z)
      &&trouvePrise(trace[j+1].avant.get(z),j+3,Math.min(j+6,moves.length-1))>=0);
    if(partenaire)preuve(56,j,trouvePrise(trace[j+1].avant.get(partenaire[0]),j+3,Math.min(j+6,moves.length-1)),
      "Deux collages : le pion en "+x+" prend, celui en "+partenaire[0]+" est offert plus tard.");
   }
   const maxi=maxParOrigine(ob), arb=[...maxi.entries()].filter(x=>x[1]===long);
   if(!prend(a)&&arb.length===2&&arb.some(([c])=>ob.some(q=>q.origin===c&&q.victims[0]===x)&&adj(c,x)))
      preuve(58,j,j+1,"Deux preneurs sont à égalité : "+arb.map(([c])=>c).join(" et ")+" prennent chacun "+long+" pièce(s).");
   // Fourche : même preneur, deux pions d'offre sur la même rangée.
   if(!prend(a)){
    const offresPour=ob.filter(c=>c.origin===o).map(c=>c.victims[0]);
    const v=b.captured[0],v2=offresPour.find(z=>z!==v&&adj(o,v)&&adj(o,z)&&xy(v)[1]===xy(z)[1]);
    if(v2!==undefined&&[v,v2].includes(x))preuve(59,Math.max(0,j-2),j+1,
      "Le même pion en "+o+" peut prendre en fourche les pions "+v+" et "+v2+".");
    const autre=ob.find(t=>t.origin!==o&&t.victims[0]===x&&adj(o,t.origin)&&adj(t.origin,x));
    if(autre&&b.captured[0]!==x&&r?.route[0]===x&&r.captured.includes(autre.origin))
      preuve(60,j,j+2,"Deux prises liées : "+o+" prend un premier pion tandis que "+autre.origin+" menace celui en "+x+".");
    const serre=[...new Set(ob.filter(t=>t.victims[0]===x&&adj(t.origin,x)).map(t=>t.origin))];
    for(let u=0;u<serre.length;u++)for(let v=u+1;v<serre.length;v++){
     const [cu,cv]=[serre[u],serre[v]], [x1,y1]=xy(cu),[x2,y2]=xy(cv);
     if(!garde||plusLong(ob.filter(t=>[cu,cv].includes(t.origin)))>=long)continue;
     if(x1===x2&&y1!==y2&&repond&&r.captured.some(n=>[cu,cv].includes(n)))
      preuve(61,j,j+2,"Le pion en "+x+" est offert aux deux bords de la tenaille, en "+cu+" et "+cv+".");
     if(y1===y2&&x1!==x2)preuve(63,j,j+1,"Le pion en "+x+" entre dans le carré : "+cu+" et "+cv+" peuvent le prendre.");
    }
    const l=entreeLunette(a).find(l=>l.type==="bicolore"&&l.bords.some(z=>after.get(z)?.camp===adverse&&dist(z,o)<=2));
    if(l&&b.captured[0]===x&&r?.captured.includes(fin(b))&&l.bords.some(z=>after.get(z)?.camp===adverse&&z!==o))
     preuve(62,j,j+2,"L’entrée en lunette en "+x+" relie les deux preneurs ; la reprise vise le pion arrivé en "+fin(b)+".");
   }
   const ge=after.get(x);
   if(garde&&repond&&ge&&!ge.king&&touche.some(z=>z!==r.captured[0])){
    const dv=dir(x,r.route[1]), estArriere=ge.camp==="W"?dv[1]>0:dv[1]<0;
    if(estArriere&&r.captured.includes(fin(b)))preuve(64,j,j+2,"Le pion collé en "+x+" prend en arrière une autre pièce, arrivée en "+fin(b)+".");
   }
   if(garde&&!prend(a)&&touche.length&&r?.route[0]===x){
    const avance=dir(d,x)[1]===dir(x,r.route[1])[1];
    if(avance&&(prend(r)||moves[j+4]?.route[0]===fin(r)))
      preuve(65,j,prend(r)?j+2:j+4,"Le pion en "+x+" ne se laisse pas prendre : il poursuit sa progression.");
   }
  }

  if(j%2===1&&prend(a)){
   const victim=a.captured[0], O=a.route[0], z=a.route[1], V=vacances(j), step=chemin(O,z);
   const lib=V.find(q=>q.j===j-1&&step.includes(q.c)&&!saut(p[j-1],O,victim,z)&&p[j-1].has(victim)
       &&p[j-1].get(victim).camp===camp);
   const plus=V.find(q=>q.j===j-1&&p[j-1].has(victim));
   const reprise=b&&b.captured.includes(fin(a)), h=j-1, ouvre=moves[h];
   if(lib||plus){
    const q=lib??plus;
    trappes.set(j,{q,lib:!!lib,reprise});
    const txt=ecrit(ouvre)+" libère la case "+q.c+" ; "+ecrit(a)+" devient possible.";
    if(prend(ouvre)){
      preuve(66,h,j,txt,[q]);
      const avant=trappes.get(j-2);
      if(avant&&prend(moves[j-3]))preuve(67,j-3,j,"Deux prises alliées ouvrent successivement deux trappes.",[avant.q,q]);
      if(reprise)preuve(68,h,j+1,txt+" Le preneur est repris à son arrivée.",[q]);
      if(reprise&&(axeArriere(fin(ouvre),b)||axeArriere(fin(ouvre),{route:[z,O]})))
       preuve(69,h,j+1,txt+" Le premier rafleur sert d’appui au suivant.",[q]);
    }
    if(!prend(ouvre)&&q.sortie){
      preuve(81,h,j,txt,[q]);
      if(p[h].get(q.c)?.king)preuve(83,h,j,"La dame quitte la case "+q.c+" et libère la trappe.",[q]);
    }
    if(p[j].get(O)?.king&&chemin(O,victim).includes(q.c)&&q.c!==victim)
      preuve(82,h,j,"L’effacement libère la diagonale de la dame avant le pion offert.",[q]);
    if(q.camp===adverse&&q.prise&&prend(ouvre))
      preuve(85,h,j,"La prise alliée enlève le pion adverse en "+q.c+" qui bloquait la trappe.",[q]);
    const pv=pose(trace[j].avant.get(victim),j-1,j-7);
    if(pv>=0&&pv%2===0&&adj(victim,O)&&saut(p[pv+1],victim,O)){
      preuve(70,pv,j,"Le pion de la trappe est placé en "+victim+", d’où il peut prendre "+O+". Le dégagement permet la réponse adverse.",[q]);
      if(reprise&&prend(ouvre)&&axeArriere(fin(ouvre),b))preuve(71,pv,j+1,"Le pion placé sous la trappe et l’appui du premier rafleur relient le Prince au talon-éponge.",[q]);
    }
    if(prend(ouvre)){
      const amont=j-2, id=trace[j].id, placement=pose(id,j-1,Math.max(0,j-8));
      const placant=ouvre.captured[0], plac=pose(trace[h].avant.get(placant),h,Math.max(0,h-8));
      const ferme=lib&&q.c===ouvre.route[0]&&adj(O,victim)&&adj(victim,q.c);
      if(ferme&&placement>=1&&plac===amont&&placement<plac){
        // Bras inverse de la lunette : le coup qui déclenche le placement du
        // chaînon libère la prise du pion-appui vers la pièce trappée, sans
        // ouvrir encore le bras direct. Si les deux restent fermés, le
        // chaînon peut arriver indépendamment, comme dans Labrosse I.
        const offre=moves[plac-1];
        const inverse=saut(p[plac],victim,O);
        const nouveau=offre&&inverse&&!saut(p[plac-1],victim,O);
        if(nouveau)preuve(72,placement,reprise?j+1:j,
         "La pièce trappée en "+O+" est mise en place d’abord. L’offre "+ecrit(offre)+" libère l’autre bras de la lunette en amenant le premier chaînon en "+placant+".",[q]);
        if(!inverse)preuve(73,placement,reprise?j+1:j,
         "La pièce trappée est placée en "+O+". Le premier chaînon arrive en "+placant+" sans ouvrir l’autre bras de la lunette.",[q]);
      }
      if(plac===amont&&amont>=1){
        const precedent=vacances(amont).find(v=>v.j===placement);
        if(placement>=1&&placement<plac&&precedent)
          preuve(74,placement,j,"Le pion sous la trappe est placé d’abord. Sa prise libère la case "+precedent.c+" utilisée pour amener le premier chaînon.",[precedent,q]);
        if(prend(moves[amont-1])&&moves[amont].captured.includes(fin(moves[amont-1])))
         preuve(75,amont-1,j,"Une première prise fait venir le chaînon de la prise qui ouvre la trappe.",[q]);
      }
      if(placement>=1&&placement===amont&&prend(moves[amont-1])&&moves[placement].captured.includes(fin(moves[amont-1])))
       preuve(77,amont-1,j,"Une première prise offre elle-même le pion qui fait venir l’adversaire sous la trappe.",[q]);
      if(plac===amont&&entreeLunette(moves[amont-1]??ouvre).length&&reprise&&b.captured.length>=2)
       preuve(79,amont-1,j+1,"Une entrée en lunette place la première victime ; la trappe fournit ensuite une pièce de la deuxième rafle.",[q]);
      if(reprise&&b.captured[2]!==undefined){
       const idAvant=trace[j+1].avant.get(b.captured[2]);
       const pal=vacances(h).find(e=>e.c===ouvre.route[1]&&e.id===idAvant&&e.camp===adverse);
       if(pal)preuve(80,pal.j,j+1,"Le premier palier libéré en "+pal.c+" est repris en troisième dans la deuxième rafle.",[pal,q]);
      }
    }
    if(!prend(ouvre)&&p[h].get(q.c)?.king&&p[j].get(O)?.king)
      preuve(83,h,j,"La dame alliée libère la diagonale de la dame enfermée.",[q]);
   }
   for(const q of V.filter(e=>e.j===j-2&&e.c!==victim)){
    if(q.camp===adverse&&q.sortie&&prend(moves[q.j])&&p[q.j].has(O))
     preuve(84,Math.max(0,q.j-1),j,"Une prise chasse le pion adverse de "+q.c+" et ouvre la trappe de "+O+".",[q]);
    if(q.camp===camp&&q.prise&&p[q.j].has(O))
     preuve(86,Math.max(0,q.j-1),j,"La prise adverse enlève en "+q.c+" la pièce alliée qui bloquait l’autre preneur.",[q]);
   }
   const temp=moves[j-1], inter=moves[j+1], renvoi=moves[j+2], rr=moves[j+3];
   if(temp&&!prend(temp)&&prend(inter)&&prend(renvoi)&&prend(rr)&&
       trace[j].id===trace[j+2].id&&inter.route[0]===fin(temp)&&
       saut(p[j],fin(temp),inter.captured[0],inter.route[1])&&libres(renvoi).has(fin(temp))&&
       rr.captured.includes(fin(renvoi)))
     preuve(78,j-1,j+3,"Le pion placé en "+fin(temp)+" sert de butée à la prise adverse. Il effectue sa rafle, puis la même pièce adverse peut reprendre.",[{c:fin(temp),j:j+1}]);
  }
 }
 for(let i=2;i<moves.length;i+=2){
  const a=moves[i], b=moves[i+1], r=moves[i+2];
  if(!prend(a)||!prend(b)||!r||!prend(r))continue;
  const ouverte=trappes.get(i+1);
  const x=fin(a), ca=a.route[0], B=b.route[0];
  const avail=b.offers??[];
  const sous=avail.find(z=>z.origin!==B&&z.victims[0]===x&&r.captured.includes(z.origin));
  if(ouverte&&trace[i].id===trace[i+2].id&&(sous||adj(x,r.captured[0])&&saut(p[i+1],x,r.captured[0]))){
   bombes.set(i,ouverte.q);
   preuve(87,i,i+2,"La première rafle ouvre la trappe et place le même rafleur en "+x+" pour la deuxième prise.",[ouverte.q]);
  }
  const q=vacances(i).find(e=>e.c===a.route[1]&&e.sortie&&e.j%2===1&&prend(moves[e.j])&&e.camp===adverse);
  // Même adversaire : expulsé du premier palier, puis remis en jeu par la trappe.
  if(q&&ouverte&&(trace[i+1].id===q.id||trace[i+2].prises.includes(q.id))){
   inv.set(i,q);
   preuve(88,Math.max(0,q.j-1),i+2,"Le pion évincé du premier palier en "+q.c+" participe à la trappe qui relie les deux rafles.",[q,ouverte.q]);
   if(axeArriere(x,r))preuve(89,Math.max(0,q.j-1),i+2,"Le pion-palier déclenche la trappe et le premier rafleur s’aligne derrière le second, en appui.",[q,ouverte.q]);
   if(r.route[4]&&a.captured.includes(r.route[4]))
     preuve(90,Math.max(0,q.j-1),i+2,"La première rafle enlève aussi l’obstacle du quatrième saut de la seconde, en "+r.route[4]+".",[q,ouverte.q]);
   if(trace[i+2].prises[1]===q.id)
     preuve(91,Math.max(0,q.j-1),i+2,"Le pion évincé en "+q.c+" devient le deuxième chaînon de la seconde rafle.",[q,ouverte.q]);
  }
 }
 for(const [i,q] of bombes)for(const d of [-2,2,4]){
   const j=i+d, t=inv.get(j);
   if(t)preuve(92,Math.min(i,t.j),Math.max(i+2,j+2),"Une bombe et une bombe inversée s’enchaînent dans le même passage.",[q,t]);
 }

 for(let i=0;i<moves.length;i+=2){
  const a=moves[i], b=moves[i+1], r=moves[i+2];
  if(!prend(a)&&p[i].get(a.route[0])?.king){
   const q=fin(a), apres=p[i+1];
   const dame=[...apres].find(([k,id])=>id.camp===adverse&&id.king&&[...apres].some(([v,pion])=>
     pion.camp===camp&&!pion.king&&bloquePar(apres,k,v,q)));
   if(dame)preuve(83,Math.max(0,i-2),i,"La dame alliée ferme la prise en "+q+" et laisse la dame adverse en "+dame[0]+" sous la menace de trappe.",[{c:q,j:i}]);
  }
  if(a&&b&&r&&prend(a)&&prend(b)&&!prend(r)&&prend(moves[i+3])&&prend(moves[i+4])){
   const suite=moves[i+3], dernier=moves[i+4];
   const reuse=vacances(i+3).find(q=>q.j===i&&a.captured.includes(q.c));
   if(reuse&&trace[i+1].id===trace[i+3].id&&suite.captured.includes(fin(a))&&dernier.captured[0]===fin(suite))
    preuve(76,Math.max(0,i-2),i+4,"Le chaînon est pris d’abord, en "+a.captured[0]+". Deux prises du même adversaire l’amènent ensuite sous la trappe ouverte en "+reuse.c+".",[reuse]);
  }
  if(!prend(a)&&b&&prend(b)&&r?.captured[0]===fin(b)&&prend(moves[i+3])){
   const jeu=entreeLunette(a).find(l=>moves[i+3].captured.some(c=>l.bords.includes(c)));
   if(jeu){
    const acteur=trace[i+3].id;
    const h=trace.findIndex((t,k)=>k>=i+4&&k<=i+8&&k%2===0&&t.prises[1]===acteur);
    if(h>=0)preuve(79,i,h,"L’entrée en lunette en "+fin(a)+" place un premier chaînon. L’un des bords est ensuite pris par la pièce qui deviendra le deuxième chaînon de la deuxième rafle.");
   }
  }
  if(r&&prend(r)&&r.route.length>=5){
   const q=vacances(i+2).find(e=>e.c===r.route[4]&&e.sortie&&e.j%2===1&&prend(moves[e.j-1])&&
       moves[e.j].captured.includes(fin(moves[e.j-1]))&&e.j>=i-3);
   if(q&&prend(b)&&r.captured.includes(fin(b)))
    preuve(90,Math.max(0,q.j-1),i+2,"La prise préparatoire force le départ du pion en "+q.c+". Cette case est utilisée au quatrième saut de la dernière rafle.",[q]);
  }
 }

 // Temps de repos : le coup libère une prise et en laisse une autre.
 // On compare les deux routes distinctes et non une liste de coups légaux
 // déjà filtrée par la majorité.
 for(let i=0;i<moves.length;i+=2){
  const a=moves[i], b=moves[i+1], d=a.route[0], x=fin(a);
  if(prend(a))continue;
  const o=p[i+1];
  const brut=branches(o,adverse);
  if(!brut?.length)continue;
  const prisesMax=brut.filter(t=>t.victims.length===plusLong(brut));
  for (const A of prisesMax)for(const B of prisesMax){
   if(A.origin===B.origin||A.route[1]!==B.route[1]||A.route.length<3||B.route.length<3||
      ![A.victims[0],B.victims[0]].includes(x))continue;
   const c=A.route[1];
   const rayons=new Set([A.origin,B.origin,A.route[2],B.route[2]].map(u=>dir(c,u).join()));
   if(rayons.size===4)preuve(99,b?i:Math.max(0,i-1),b?i+1:i,"Les deux prises convergent en "+c+" puis repartent sur les deux autres diagonales.",[{c,j:i+1}]);
  }
  const ouverture=brut.filter(t=>t.route[1]===d&&p[i].get(t.victims[0])?.camp===camp);
  if(!ouverture.length)continue;
  const dirA=dir(d,x), max=plusLong(brut);
  // Une ouverture ne compte pas comme un temps de repos si elle est la
  // seule prise au damier ; il faut une autre origine avec une autre offre
  // ou une menace sur le pion qu'on vient de déplacer.
  for(const on of ouverture.filter(t=>t.victims.length===plusLong(ouverture.filter(z=>z.origin===t.origin)))){
   const others=brut.filter(t=>t.origin!==on.origin&&(t.victims.includes(x)||on.victims.includes(x)||
      saut(p[i],t.origin,t.victims[0],t.route[1])));
   if(!others.length)continue;
   const best=Math.max(...others.map(t=>t.victims.length));
   if(Math.max(best,on.victims.length)!==max)continue;
   const opts=others.filter(t=>t.victims.length===best);
   const second=opts[0], dl=dir(...premierSaut(on)), oppose=det(dirA,dl)!==0;
   const etat=on.victims.length<best?"minoritaire":on.victims.length>best?"majoritaire":"à égalité";
   const n=(oppose?96:93)+(etat==="minoritaire"?0:etat==="majoritaire"?1:2);
   const jusqua=b?i+1:i;
   const start=b?i:Math.max(0,i-1);
   const txt="Le coup "+ecrit(a)+" ouvre la prise de "+on.origin+" en "+d+". Elle est "+etat+
     " ("+on.victims.length+" contre "+best+" pour "+second.origin+"), en "+(oppose?"renversé":"aligné")+".";
   preuve(n,start,jusqua,txt,[{c:d,j:i}]);
   if(opts.some(t=>croise(on,t)))preuve(99,start,jusqua,
    "Les deux routes de prises possibles, depuis "+on.origin+" et "+second.origin+", se croisent.",[{c:d,j:i}]);
   const major=etat==="majoritaire"?[on]:etat==="minoritaire"?opts:[];
   if(major.some(t=>o.get(t.origin)?.king))preuve(100,start,jusqua,txt+" La prise majoritaire est effectuée par une dame.",[{c:d,j:i}]);
  }
 }
 return out;
}

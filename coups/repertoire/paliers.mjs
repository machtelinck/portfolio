import {xy,pieces,prisesLocales,directions,memeDirection} from "./geometrie.mjs?v=6";
import {ouverture} from "./montage.mjs?v=2";

const arrivee=m=>m.route.at(-1);
const cap=m=>!!m?.captured?.length;
const dire=m=>m.route[0]+(cap(m)?"×":"–")+arrivee(m);
const menace=(p,r,c,z)=>prisesLocales(p,r).some(x=>x.victime===c&&(z===undefined||x.arrivee===z));
const perpendiculaire=(a,b)=>a[0]*b[0]+a[1]*b[1]===0;
const suit=(a,b)=>Math.abs(a[0]-b[0])===1&&Math.abs(a[1]-b[1])===1;
const dernier=(a,pred)=>a.findLast(pred);
const trajet=r=>r.route.slice(1).map((c,k)=>({c,rang:k+1})).filter(({c},k,a)=>a.findIndex(x=>x.c===c)===k);

// Une identité traverse les déplacements : deux pions n'occupent pas
// forcément la même case tout au long de la combinaison.
function tracer(moves,boards){
 const ids=new Map([...boards[0]].map(([c])=>[c,c]));
 const trace=[];
 for(const m of moves){
  const before=new Map(ids), from=m.route[0], to=arrivee(m), id=ids.get(from);
  const victimes=m.captured.map(c=>ids.get(c));
  ids.delete(from);
  for(const c of m.captured)ids.delete(c);
  ids.set(to,id);
  trace.push({before,id,victimes});
 }
 return trace;
}
function palier(ctx,i){
 const {moves,boards,trace}=ctx,m=moves[i],r=m.route[0], k=boards[i].get(r)?.camp;
 // Pour l'heure on ne classe que les cases d'atterrissage, pas toutes les
 // cases traversées par une dame. La vacance doit persister jusqu'à la rafle.
 return trajet(m).filter(({c})=>c!==r&&!m.captured.includes(c)).flatMap(({c,rang})=>{
  for(let j=i-1;j>=0;j--){
   if(boards[j+1].has(c))break;
   const o=boards[j].get(c);if(!o)continue;
   if(o.camp===k)return [];
   const v=moves[j];
   if(v.route[0]===c&&j%2===1&&cap(v))
    return [{c,rang,j,genre:"tiroir",id:trace[j].id}];
   if(v.captured.includes(c)&&j%2===0)
    return [{c,rang,j,genre:"percée",id:trace[j].before.get(c)}];
   return [];
  }
  return [];
 });
}
function placement(ctx,i,rang){
 const {moves,boards,trace}=ctx,m=moves[i], c=m.captured[rang-1];
 if(!c||!boards[i].has(c))return null;
 const id=trace[i].before.get(c);
 for(let j=i-1;j>=0;j--)if(trace[j].id===id){
   if(arrivee(moves[j])!==c)return null;
   return {id,c,j,origine:moves[j].route[0],possible:menace(boards[j+1],m.route[0],c,m.route[1])};
 }
 return null;
}
function renverse(m){
 const d=directions(m.route);
 return d.length>=2&&perpendiculaire(d[0],d[1]);
}
const collante=(m,p)=>suit(xy(arrivee(m)),xy(p));
function alignes(cases){
 if(cases.length<3)return false;
 const [[x,y],[u,v],...suite]=cases.map(xy);
 return suite.every(([a,b])=>(a-x)*(v-y)===(b-y)*(u-x));
}

export function episodesPaliers(moves){
 if(!moves.length||!moves.every(m=>m.before&&m.after&&Array.isArray(m.captured)))return [];
 const boards=[pieces(moves[0].before),...moves.map(m=>pieces(m.after))];
 const trace=tracer(moves,boards), ctx={moves,boards,trace}, out=[];
 const events=moves.map((m,i)=>i%2===0&&cap(m)?{p:palier(ctx,i),p1:placement(ctx,i,1),p2:placement(ctx,i,2)}:null);
 for(let i=2;i<moves.length;i+=2){
  const r=moves[i],b=moves[i-1],a=moves[i-2];
  if(!cap(r))continue;
  const {p,p1,p2}=events[i], premier=p.find(q=>q.rang===1),
    lateraux=p.filter(q=>q.rang===2||q.rang===3);
  const [c1,c2]=r.captured, R=r.route[0];
  const k=r.captured.indexOf(arrivee(b))+1;
  const geom={premier:c1,second:c2,arrivee:arrivee(b),preneur:b.route[0],offre:arrivee(a)};
  const enregistrer=(n,ok,j,detail,ev=[])=>{
   if(!ok||!Number.isInteger(j)||j<0||j>=i)return;
   out.push({debut:j+1,fin:i+1,faits:{["mecanisme_"+n]:true},
    geometrie:{...geom,paliers:ev.map(({c,rang,j,genre})=>({c,rang,demiCoup:j+1,genre}))},
    preuves:{[n]:{debut:j+1,detail}}});
  };
  if(r.captured.length<2)continue;
  const ferme=q=>"La case "+q.c+" bloque l’atterrissage du saut "+q.rang+". "+dire(moves[q.j])+" la libère.";
  const arrive=c=>"La rafle prend le pion arrivé en "+c+" comme chaînon "+(1+r.captured.indexOf(c))+".";
  const premierPlace=p1&&p1.j<i-1&&p1.j%2===1&&cap(moves[p1.j])&&p1.possible;
  const ouvertureDerniere=cap(b)?ouverture(moves,i-1):null;
  const chenille=cap(a)&&ouvertureDerniere?.h===i-2;
  const croisee=ouvertureDerniere?.type==="capture_adverse"&&ouvertureDerniere.h>=i-5;
  // 31–34 : qui place le premier chaînon, et par quel mouvement arrive le second ?
  if(premierPlace&&[2,3].includes(k)&&i>=4){
   const f=moves[i-4],rep=moves[i-3];
   const ouvre=cap(rep)?ouverture(moves,i-3):null;
   enregistrer(31,p1.j===i-3&&!cap(f)&&cap(a)&&a.route[0]===arrivee(f)
    &&menace(boards[i-3],a.route[0],a.captured[0],a.route[1])
    &&ouvre?.h===i-4&&b.captured.includes(arrivee(a)),i-4,
    "Le déplacement "+dire(f)+" prépare la première rafle et libère la prise qui place "+c1+". "+arrive(arrivee(b)));
   const deuxDames=boards[i].get(c1)?.king&&boards[i].get(c2)?.king;
   enregistrer(32,k===2&&deuxDames&&renverse(r)&&cap(a)&&b.captured.includes(arrivee(a)),p1.j,
    "Les deux premiers chaînons sont des dames, en "+c1+" et "+c2+". La rafle change de diagonale dès le deuxième saut.");
   enregistrer(33,k===2&&chenille,p1.j,
    "Le premier chaînon est placé en prise en "+c1+". La prise alliée "+dire(a)+" libère "+ouvertureDerniere?.retirees.join(", ")+".");
   const degageAvant=cap(a)&&r.route.slice(2).some(c=>b.captured.includes(c)&&c!==R);
   enregistrer(34,k===2&&!chenille&&(croisee||degageAvant),p1.j,
    "Le premier chaînon est placé en prise en "+c1+". Une prise adverse dégage le trajet ou l’atterrissage, puis fournit le deuxième chaînon.");
  }

  // 35–41 : premier palier et dépendances de ses captures.
  enregistrer(35,premier&&premier.j>=i-2,premier?.j-1,
    premier?ferme(premier):null,premier?[premier]:[]);
  if(premier){
   const attaques=moves.slice(premier.j+1,i).map((m,x)=>({m,j:x+premier.j+1}))
       .filter(({j,m})=>j%2===1&&cap(m));
   const paire=attaques.find(({j,m})=>j+2<i&&trace[j].id===trace[j+2].id&&
      cap(moves[j+2])&&r.captured.includes(arrivee(moves[j+2]))&&cap(m));
   const poseTiroir=attaques.filter(({j,m})=>r.captured.includes(arrivee(m))&&
      (p.some(q=>q.j===j)||j===p1?.j));
   const posesDistinctes=poseTiroir.length>=2&&new Set(poseTiroir.map(({j})=>trace[j].id)).size>=2;
   const premierSaut=directions(r.route)[0], secondSaut=directions(r.route)[1];
   enregistrer(36,(paire||posesDistinctes)&&(memeDirection(premierSaut,secondSaut)||alignes(r.captured.slice(0,3))||posesDistinctes),
    Math.max(0,premier.j-1),ferme(premier)+" Les prises suivantes accumulent des pièces sur le trajet de la rafle.",[premier]);
   for(const q of lateraux){
    const relie=(x,y)=>{
     if(x.genre!=="tiroir"||x.j>=y.j||y.j-x.j>4)return false;
     return trace.slice(x.j+1,y.j+1).some((t,idx)=>{
      const h=x.j+1+idx;
      if(h%2||!t.victimes.includes(x.id))return false;
      if(h===y.j)return true;
      return h===y.j-1&&moves[y.j].captured.includes(arrivee(moves[h]));
     });
    };
    enregistrer(37,relie(premier,q),Math.max(0,premier.j-1),
     "La pièce évincée du premier palier ("+premier.c+") est reprise pour dégager le palier "+q.rang+" en "+q.c+".",[premier,q]);
    enregistrer(38,relie(q,premier),Math.max(0,q.j-1),
     "La pièce évincée du palier "+q.rang+" ("+q.c+") est reprise pour dégager le premier, en "+premier.c+".",[q,premier]);
   }
   const repriseOuvre=premier.genre==="tiroir"&&premier.j===i-1&&cap(a)&&b.captured.includes(arrivee(a));
   enregistrer(39,repriseOuvre&&renverse(r),i-2,ferme(premier)+" Le pion qui libère la case reprend la première rafle ; la seconde tourne dès son deuxième saut.",[premier]);
   const depot=dernier(trace.slice(0,premier.j).map((t,j)=>({t,j})),({t,j})=>t.id===premier.id&&arrivee(moves[j])===premier.c);
   const croiseDepot=depot&&cap(moves[depot.j])&&perpendiculaire(directions(moves[depot.j].route).at(-1),directions(r.route)[0]);
   enregistrer(40,repriseOuvre&&croiseDepot,depot?.j,ferme(premier)+" Ce pion-palier avait été installé depuis une diagonale différente.",[premier]);
   // Dans Bonnard l'éviction est en général une offre sans capture alliée.
   enregistrer(40,premier.genre==="tiroir"&&premier.j===i-1&&croiseDepot&&!cap(a)&&b.captured.includes(arrivee(a)),
    depot?.j,ferme(premier)+" L’offre retire le pion-palier préalablement placé en renversé.",[premier]);
   // Talon : une prise ouvre une trappe reprise dans la rafle, ou sa reprise adverse ouvre elle-même la rafle.
   enregistrer(41,(repriseOuvre&&!renverse(r))||(premier.j===i-2&&chenille&&k===1),i-2,
    ferme(premier)+" Le dégagement utilise une prise préparatoire de la famille du talon.",[premier]);
  }

  // 42–49 : deux chronologies autour des paliers 2/3, puis les variantes.
  for(const q of lateraux){
   const avant=p1&&q.j<p1.j&&p1.j>=i-3&&p1.j%2===1&&cap(moves[p1.j]);
   enregistrer(42,avant,Math.max(0,q.j-1),ferme(q)+" Le premier chaînon est placé ensuite en "+c1+".",[q]);
   if(avant){
    const m=moves[q.j], prep=moves[q.j-1];
    // Le même pion, chassé d'une case qui gênait le dégagement, est repris
    // en tant que chaînon. Ne jamais identifier un pion par sa seule case.
    const lien=trace[i].victimes.map((id,k)=>({id,k})).find(({id})=>{
      const h=trace.slice(0,q.j).findIndex((t,j)=>t.id===id&&j%2===1&&cap(moves[j]));
      if(h<0)return false;
      const origine=moves[h].route[0];
      const obstacle=cap(m)&&[arrivee(m),...m.captured].includes(origine)
         ||prep&&[arrivee(prep),...prep.route.slice(1)].includes(origine);
      return obstacle&&!boards[q.j].has(origine)||obstacle&&boards[q.j].get(origine)?.camp!==boards[h].get(origine)?.camp;
    });
    if(lien){
     const h=trace.findIndex(t=>t.id===lien.id);
     enregistrer(43,true,Math.max(0,h-1),ferme(q)+" Le pion chassé auparavant devient un chaînon de la rafle, en "+r.captured[lien.k]+".",[q]);
    }
   }
   enregistrer(44,q.j===i-2&&chenille&&k===1,i-2,ferme(q)+" Cette même rafle libère la prise qui place le premier chaînon, en "+c1+".",[q]);
   const chaine=[p1,p2].find(x=>x&&x.j<q.j&&x.j%2===1&&cap(moves[x.j])&&q.j-x.j<=6
      &&(x===p1?x.possible:menace(boards[x.j+1],R,c1,r.route[1])));
   if(!chaine||q.j<i-4)continue;
   enregistrer(45,true,Math.max(0,chaine.j-1),arrive(chaine.c)+" Il était déjà placé avant le dégagement de la case "+q.c+".",[q]);
   const collage=q.genre==="tiroir"&&q.j>=1&&cap(moves[q.j-1])&&collante(moves[q.j-1],q.c)
      &&moves[q.j].captured.includes(arrivee(moves[q.j-1]));
   const prepCollage=moves[i-4];
   const percementColle=q.genre==="percée"&&q.j===i-2&&prepCollage&&!cap(prepCollage)&&
      arrivee(prepCollage)===a.route[0]&&a.captured[1]===q.c&&
      collante(prepCollage,a.captured[0])&&menace(boards[i-3],a.route[0],a.captured[0],a.route[1]);
   enregistrer(46,collage||percementColle,Math.max(0,Math.min(chaine.j-1,percementColle?i-4:i)),
    ferme(q)+(percementColle?" Le collage prépare la prise qui perce le palier.":" L’offre par capture se colle au pion-palier déjà en place."),[q]);
   const prepIdx=q.genre==="tiroir"?q.j-1:q.j;
   const prep=moves[prepIdx];
   const chasse=chaine===p1&&cap(prep)&&prep.route.slice(1).includes(chaine.origine)&&prepIdx>chaine.j;
   enregistrer(47,chasse&&q.genre==="tiroir",Math.max(0,chaine.j-1),
     ferme(q)+" La prise préparatoire utilise la case "+chaine.origine+" quittée par le premier chaînon.",[q]);
   enregistrer(48,chasse&&q.genre==="percée",Math.max(0,chaine.j-1),
     ferme(q)+" La prise préparatoire utilise la case "+chaine.origine+" quittée par le premier chaînon.",[q]);
   const troisieme=lateraux.find(v=>v.rang===3&&v.j>=q.j&&v.j<=q.j+1);
   const actionLiee=troisieme&&(troisieme.j===q.j||moves[troisieme.j].captured.includes(arrivee(moves[q.j])));
   enregistrer(49,chasse&&q.rang===2&&q.genre==="percée"&&actionLiee,Math.max(0,chaine.j-1),
    actionLiee?ferme(q)+" Le même enchaînement dégage aussi le troisième palier en "+troisieme.c+".":null,
    troisieme?[q,troisieme]:[]);
  }
 }
 // 50 : trois rafles liées, dont la dernière peut n’avoir qu’une prise.
 for(let i=6;i<moves.length;i+=2){
  if(!cap(moves[i])||!cap(moves[i-2])||!cap(moves[i-4]))continue;
  const depart=i-4,q1=events[i-2].p.find(q=>q.j===depart), c=events[i].p1;
  const q2=events[i].p.find(q=>q.j===i-2||q.j===i-1&&moves[i-1].captured.includes(arrivee(moves[i-2])));
  if(!q1||!q2||c?.j!==i-3)continue;
  const detail="La première rafle libère "+q1.c+" pour la deuxième et fait placer "+c.c+" pour la troisième. La deuxième libère "+q2.c+" pour la dernière.";
  out.push({debut:depart+1,fin:i+1,faits:{mecanisme_50:true},
   geometrie:{paliers:[q1,q2].map(({c,rang,j,genre})=>({c,rang,demiCoup:j+1,genre}))},
   preuves:{50:{debut:depart+1,detail}}});
 }
 return out;
}

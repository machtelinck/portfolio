import {xy,pieces,prisesLocales,entreeLunette} from "./geometrie.mjs?v=6";

const arrivee=m=>m.route.at(-1);
const menace=(p,r,c)=>prisesLocales(p,r).some(x=>x.victime===c);
const initial=(p,r,c,z)=>prisesLocales(p,r).some(x=>x.victime===c&&x.arrivee===z);
const garde=(moves,j,i,c)=>moves.slice(j+1,i).every(m=>m.route[0]!==c&&!m.captured.includes(c));
const coords=new Map(Array.from({length:50},(_,i)=>[xy(i+1).join(),i+1]));
function passages(route){
 const cases=new Set();
 for(let j=1;j<route.length;j++){
  const [x,y]=xy(route[j-1]),[u,v]=xy(route[j]);
  const dx=Math.sign(u-x),dy=Math.sign(v-y);
  for(let n=1;n<=Math.abs(u-x);n++)cases.add(coords.get([x+n*dx,y+n*dy].join()));
 }
 return cases;
}
// Seules les cases qui doivent être libres dans le trajet effectivement joué.
export function ouverture(moves,j){
 const m=moves[j],p=m.route[0],cases=passages(m.route);
 cases.delete(p);
 for(const v of m.captured)cases.delete(v);
 const avant=pieces(m.before);
 for(let h=j-1;h>=0;h--){
  const n=moves[h];
  const retirees=[n.route[0],...n.captured].filter(c=>cases.has(c)&&!avant.has(c)&&garde(moves,h,j,c)
    &&moves.slice(h+1,j).every(x=>arrivee(x)!==c));
  if(!retirees.length||!garde(moves,h,j,p)||(!pieces(n.before).has(p)&&arrivee(n)!==p))continue;
  return {h,retirees,type:n.captured.length?(h%2===0?"capture_alliee":"capture_adverse"):
    h%2===0?"deplacement_allie":"deplacement_adverse"};
 }
 return null;
}
function triangle(r,vs){
 if(vs.length!==3)return false;
 const [a,b,c]=vs.map(xy).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const [x,y]=xy(r);
 // Trois pions sur la base, le rafleur en face de celui du milieu.
 return (a[0]===c[0]&&Math.abs(c[1]-a[1])===4&&y===b[1]&&Math.abs(x-b[0])===2)||
   (a[1]===c[1]&&Math.abs(c[0]-a[0])===4&&x===b[0]&&Math.abs(y-b[1])===2);
}

export function montage(moves,i,faits,preuves){
 const r=moves[i], b=moves[i-1], a=moves[i-2];
 const k=faits.chaine_placee, [c1,c2]=r.captured, R=r.route[0], B=b.route[0];
 if(![2,3,4].includes(k)||!c1||!c2||!moves.slice(0,i+1).every(m=>m.before&&m.after))return;
 const [av,ap]=[a.before,b.before].map(pieces);
 const direct=b.captured.includes(arrivee(a));
 const pret=menace(av,R,c1), attaque=menace(ap,R,c1);
 const reciproque=attaque&&menace(ap,c1,R);
 const debutPlacement=(c)=>{
  for(let h=i-1;h>=0;h--){
   if(arrivee(moves[h])===c&&garde(moves,h,i,c))return h;
  }
  return null;
 };
 const poseR=debutPlacement(R),pose1=debutPlacement(c1),pose2=debutPlacement(c2);
 const ouverture2=ouverture(moves,i-1);
 const nouvelle=(!initial(av,B,b.captured[0],b.route[1])&&initial(ap,B,b.captured[0],b.route[1]));
 const chenille=!!(a.captured.length&&ouverture2?.h===i-2);
 const croisee=ouverture2?.type==="capture_adverse"&&ouverture2.h===i-3;
 const majorite=Array.isArray(b.offers)&&b.offers.some(o=>o.origin===c1&&o.victims[0]===R)
   &&Math.max(...b.offers.filter(o=>o.origin===c1).map(o=>o.victims.length))<b.captured.length;
 // La menace du premier chaînon contre le rafleur n'est pas à elle seule
 // le duel de prises du Jarnac : il doit pouvoir disputer au preneur une victime.
 const mutuelle=faits.concurrence_majoritaire_mutuelle===true&&b.offers.some(o=>
   o.origin===c1&&o.victims.some(v=>b.captured.includes(v)));
 const constat=(n,ok,j,detail)=>{
  // Ne pas déduire une absence du motif global à partir d'une seule fenêtre.
  if(!ok)return;
  faits["montage_"+n]=true;
  preuves[n]={debut:j+1,detail};
 };
 const position="La prise "+B+"×"+arrivee(b)+" installe le chaînon "+k+" en "+arrivee(b)+".";
 const premier="Le rafleur en "+R+" peut déjà sauter le premier chaînon, "+c1+".";
 const croise=()=> "Une prise adverse libère le trajet en "+ouverture2.retirees.join(", ")+".";
 const chenilleTxt=()=> "La prise alliée libère le trajet adverse en "+ouverture2.retirees.join(", ")+".";
 const creeAttaque=(h)=>menace(pieces(moves[h].after),R,c1)&&!menace(pieces(moves[h].before),R,c1);
 const creeContact=(h)=>{
  if(h===null)return false;
  const [avant,apres]=[moves[h].before,moves[h].after].map(pieces);
  return menace(apres,R,c1)&&menace(apres,c1,R)&&!(menace(avant,R,c1)&&menace(avant,c1,R));
 };
 const poseRafleur=poseR!==null&&poseR%2===0&&!moves[poseR].captured.length&&creeAttaque(poseR);
 constat(16,k===2&&mutuelle&&ap.has(R)&&!ap.get(R).king&&b.captured.every(c=>ap.has(c)&&!ap.get(c).king)&&triangle(R,b.captured),i-2,
  "Les pions donnés en "+b.captured.join(", ")+" forment la base du triangle ; le rafleur est en "+R+".");
 constat(17,[2,4].includes(k)&&pret&&!reciproque&&direct&&a.captured.length&&pose1!==i-3, i-2,premier+" "+position);
 constat(18,k===2&&pret&&!reciproque&&chenille&&!poseRafleur,i-2,chenille?premier+" "+chenilleTxt():null);
 constat(19,[2,3].includes(k)&&attaque&&!reciproque&&croisee&&!chenille,ouverture2?.h,croisee?croise()+" "+position:null);
 if(poseRafleur&&poseR<i-2&&direct&&a.captured.length){
  const suite=moves[poseR+1], premiere=moves[poseR+2], ouverture1=ouverture(moves,poseR+1);
  constat(20,ouverture1?.h===poseR&&premiere?.captured[0]===arrivee(suite)&&premiere.route[0]!==R,
    poseR,"Le déplacement du rafleur libère la première prise adverse en "+moves[poseR].route[0]+". "+position);
 }
 constat(21,k===2&&!reciproque&&chenille&&poseRafleur,poseR,chenille?chenilleTxt()+" Le rafleur avait été placé en "+R+".":null);
 constat(22,k===3&&pose2!==null&&pose2%2===1&&pose2<i-2&&moves[pose2].captured.length
   &&moves[pose2-1]?.captured.length&&moves[pose2].route[0]!==B
   &&menace(pieces(moves[pose2].after),R,c1)&&direct&&a.captured.length,
   pose2===null?null:pose2-1,"Le deuxième chaînon est placé en "+c2+", puis le troisième en "+arrivee(b)+". Entre les deux, le premier chaînon est en prise.");
 constat(23,[2,3].includes(k)&&reciproque&&majorite&&!mutuelle&&direct&&a.captured.length,i-2,
   "Le rafleur en "+R+" et le pion en "+c1+" sont en prise mutuelle. "+position);
 constat(24,k===2&&reciproque&&majorite&&!mutuelle&&chenille,i-2,chenille?chenilleTxt()+" "+position:null);
 constat(25,k===2&&reciproque&&majorite&&!mutuelle&&croisee&&!chenille,ouverture2?.h,croisee?croise()+" "+position:null);
 constat(26,k===2&&reciproque&&majorite&&!mutuelle&&creeContact(poseR),poseR,
   "Le rafleur se place lui-même en "+R+" et crée la prise mutuelle avec "+c1+".");
 constat(27,k===2&&reciproque&&majorite&&!mutuelle&&creeContact(pose1),pose1,
   "La première victime se place elle-même en "+c1+" et crée la prise mutuelle avec "+R+".");
 constat(28,k===2&&i>=4&&moves[i-3].captured.length&&!mutuelle&&!attaque&&Array.isArray(b.offers)&&b.offers.length&&direct&&!a.captured.length
   &&b.captured.length>=2&&nouvelle&&!b.offers.some(o=>o.origin===c1&&o.victims.includes(arrivee(a))),
   i-2,"L’offre en "+arrivee(a)+" déclenche la prise du "+B+" sans concurrence mutuelle des deux chaînons. "+position);
 const ancienne=moves[i-4], apres=moves[i+1];
 const bal=ancienne&&apres&&!ancienne.captured.length&&!a.captured.length&&entreeLunette(a).find(l=>
   l.bords.includes(arrivee(ancienne))&&l.bords.includes(apres.route[0])&&garde(moves,i-4,i-1,arrivee(ancienne))&&
   b.captured.includes(arrivee(ancienne))&&!b.captured.includes(arrivee(a))&&apres.captured.includes(arrivee(a)));
 constat(29,k===2&&bal,i-4,bal?"Entrée en lunette en "+arrivee(a)+". L’offre en "+arrivee(ancienne)+" est prise d’abord ; celle en "+arrivee(a)+" reste pour l’autre preneur.":null);
 if(faits.montage_29)preuves[29].fin=i+2;
 constat(30,[2,3].includes(k)&&pose1!==null&&pose1%2===1&&pose1<i-1&&moves[pose1].captured.length
   &&menace(pieces(moves[pose1].after),R,c1)&&pret&&direct&&a.captured.length,
   pose1===null?null:pose1-1,"La prise adverse place d’abord le premier chaînon en "+c1+", où il est en prise. "+position);
}

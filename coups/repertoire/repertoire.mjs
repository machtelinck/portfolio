import {installer} from "./atelier.mjs?v=1";
import {lunettes,entreeLunette} from "./geometrie.mjs?v=6";
import {lancerPassage,montrerDamier} from "../passage.mjs?v=5";
import {examples as bases} from "../data.mjs?v=10";
import {xy} from "../classifieur.mjs?v=10";
import {NOMS} from "./noms.mjs";
import {evaluer,comparer} from "./evaluer.mjs?v=11";

const $=id=>document.getElementById(id);
const mk=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const SOURCE="http://damier31.free.fr/Doubovy/Coups-basiques-Livret-2019-05-01.pdf";
const STATUT={retrouve:"Thème du livret retrouvé",ecart:"Écart à revoir",indetermine:"Indéterminé : observations manquantes",rejeu:"Rejeu à transcrire"};
const demos=new Map(bases.map(x=>[x.id,x]));
const positions=new Map(), groupes=new Map(), indisponibles=new Set();
function charger(theme){
  const n=String(Math.ceil(theme/10)).padStart(2,"0");
  if(!groupes.has(n))groupes.set(n,(async()=>{
    try {
      const http=await fetch("./positions/"+n+".json?v=11");
      if(!http.ok)throw Error("Diagrammes indisponibles.");
      const groupe=await http.json();
      for(const [id,[fen,credit,note,plans]] of Object.entries(groupe)){
        let avant=fen;
        const moves=plans.map(([after,route,captured,offres])=>{
          const m={before:avant,after,route,captured,offers:offres.map(([origin,victims])=>({origin,victims})),
            notation:route[0]+(captured.length?"x":"-")+route.at(-1)};
          avant=after;return m;
        });
        const x={fen,credit,note,moves};
        if(valide(x))positions.set(id,x);
      }
    }catch{groupes.delete(n);throw Error("Impossible de charger ce damier.");}
  })());
  return groupes.get(n);
}
let liste=[], index=[], current=null, exemple=null, step=0, timer=null, annulerPassage=null;
function draw(fen, move, animate, surbrillance=[], target=$("board")){
  const [turn,w,b]=fen.split(":");
  const piece={};
  for(const field of [w,b]) for(const p of field.slice(1).split(",")) if(p)piece[Number(p.replace(/^K/,""))]=[field[0],p.startsWith("K")];
  const route=move?.route ?? [], dest=route.at(-1), marks=new Set([...route,...surbrillance]);
  const pts=route.map(n=>xy(n).map(v=>10*v+5).join(",")).join(" ");
  let squares="",pieces="";
  for(let n=1;n<=50;n++){
    const [sx,sy]=xy(n), x=10*sx,y=10*sy;
    squares+=`<rect x="${x}" y="${y}" width="10" height="10" fill="${marks.has(n)?"#f9cc62":"#bd9569"}"/>`;
    if(!piece[n]){
      pieces+=`<text x="${x+0.9}" y="${y+2.9}" font-size="2.55" fill="#573e29">${n}</text>`;
      continue;
    }
    const [color,king]=piece[n];
    const white=color==="W";
    const path=route.map((s,i)=>{const [a,b]=xy(s);return (i?"L":"M")+((a-sx)*10)+","+((b-sy)*10);}).join(" ");
    pieces+=`<g data-square="${n}">${animate&&!reduce.matches&&dest===n?`<animateMotion path="${path}" dur=".38s"/>`:""}<circle cx="${x+5}" cy="${y+5}" r="4" fill="${white?"#fffae8":"#28332b"}" stroke="#483721" stroke-width=".5"/><circle cx="${x+5}" cy="${y+5}" r="2.85" fill="none" stroke="${white?"#8b704b":"#9ea88a"}" stroke-width="${king?".8":".35"}"/>${king?`<circle cx="${x+5}" cy="${y+5}" r="1" fill="${white?"#8b704b":"#bdc9a9"}"/>`:""}</g>`;
  }
  target.innerHTML=`<svg viewBox="0 0 100 100" role="img" aria-label="Damier. Trait aux ${turn==="W"?"blancs":"noirs"}"><rect width="100" height="100" fill="#f3e1bc"/>${squares}${route.length>1?`<polyline points="${pts}" fill="none" stroke="#543614" stroke-width=".8" stroke-dasharray="1.6 1.1"/>`:""}${pieces}</svg>`;
}

const fenOk=s=>typeof s==="string"&&/^[WB]:W(?:K?(?:[1-9]|[1-4]\d|50)(?:,K?(?:[1-9]|[1-4]\d|50))*)?:B(?:K?(?:[1-9]|[1-4]\d|50)(?:,K?(?:[1-9]|[1-4]\d|50))*)?$/.test(s);
const casesOk=(a,min=0)=>Array.isArray(a)&&a.length>=min&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=50);
const valide=x=>x&&fenOk(x.fen)&&Array.isArray(x.moves)&&x.moves.length<=160&&x.moves.every(m=>{
  if(!m||!fenOk(m.before)||!fenOk(m.after)||!casesOk(m.route,2)||!casesOk(m.captured)||typeof m.notation!=="string")return false;
  return Array.isArray(m.offers)&&m.offers.every(t=>t&&casesOk([t.origin])&&casesOk(t.victims));
});
function source(ex) {
  const a=mk("a","Voir le diagramme original (p. "+ex.page+")");
  a.href=SOURCE+"#page="+ex.page;a.target="_blank";a.rel="noopener noreferrer";return a;
}
function stop(){
  if(timer!==null)clearInterval(timer);
  annulerPassage?.();
  timer=annulerPassage=null;$("play").textContent="Lire";
}
function paint(n,animate=false,avantPassage=false,surbrillance=[]){
  const moves=exemple?.moves??[];
  step=Math.min(Math.max(0,n),moves.length);
  const move=moves[step-1];
  $("board").replaceChildren();
  if(exemple?.fen)draw(move?.after??exemple.fen,avantPassage?null:move,animate,surbrillance);
  $("move").textContent=!exemple?"":avantPassage?"Avant le demi-coup "+(step+1):step?step+" / "+moves.length+" demi-coups · "+move.notation.replaceAll("x","×"):"Position de départ · Trait aux "+(exemple.fen[0]==="W"?"blancs":"noirs");
  $("prev").disabled=$("reset").disabled=!step;
  $("next").disabled=step===moves.length;
  $("play").disabled=!moves.length;
}
function lirePassage(debut,fin,total,{surbrillance=[],paliers=[],finTexte="Fin du passage"}={}){
  stop();
  annulerPassage=lancerPassage({debut,fin,total,afficher:(n,anime,avant)=>paint(n,anime,avant,[...surbrillance,...paliers.filter(p=>p.demiCoup===n||p.demiCoup===n+1).map(p=>p.c)]),terminer:()=>{
    annulerPassage=null;
    $("play").textContent="Lire";
    $("move").append(document.createTextNode(" · "+finTexte));
  }});
  if(annulerPassage){
    $("play").textContent="Pause";
    montrerDamier($("board"),reduce.matches);
  }
}
function afficherLunettes(x){
  const bloc=$("analyse-lunettes"), statiques=$("positions-lunette");
  const entree=$("entrees-lunette"), departBloc=$("lunettes-depart");
  bloc.hidden=!x?.fen;
  entree.replaceChildren();
  departBloc.replaceChildren();
  statiques.hidden=true;statiques.open=false;
  if(!x?.fen)return;
  const depart=lunettes(x.fen);
  const entrees=(x.moves??[]).flatMap((m,i)=>entreeLunette(m).map(l=>({...l,i,m})));
  if(!entrees.length)
    entree.append(mk("p",x.moves?.length?"Aucune entrée détectée dans la ligne rejouable.":"Pas de ligne à rejouer pour vérifier les entrées."));
  for(const l of entrees){
    const row=mk("div","");row.className="lunette-entree";
    const numero=l.i+1;
    const b=mk("button","Rejouer l’entrée en lunette : "+l.m.notation.replaceAll("x","×"));
    b.className="primary";
    b.onclick=()=>lirePassage(numero,numero,x.moves.length,
      {surbrillance:[l.centre,...l.bords],finTexte:"Entrée en lunette"});
    row.append(b,mk("p","Demi-coup "+numero+" · case "+l.centre+
      " entre les pions "+l.bords.join(" et ")+" ("+l.type+")."));
    entree.append(row);
  }
  statiques.hidden=!depart.length;
  for(const l of depart){
    const row=mk("p","Case "+l.centre+" ("+l.type+"), entre "+l.bords.join(" et ")+". ");
    const b=mk("button","Montrer les cases");
    b.onclick=()=>{
      stop();paint(0,false,false,[l.centre,...l.bords]);
      $("move").textContent="Lunette au départ : case "+l.centre+" entre "+l.bords.join(" et ");
      montrerDamier($("board"),reduce.matches);
    };
    row.append(b);departBloc.append(row);
  }
}
function show(i){
  stop();
  current=liste[Math.min(Math.max(0,i),liste.length-1)]??null;
  $("results").replaceChildren();$("source").replaceChildren();$("expected").textContent="";
  $("pdn").textContent="";$("match").textContent="";
  $("prev-case").disabled=!current||i<=0;$("next-case").disabled=!current||i>=liste.length-1;$("case").disabled=!current;
  exemple=current?(positions.get(current.id)??demos.get(current.base)):null;
  if(current && !positions.has(current.id) && !indisponibles.has(current.id)){
    const id=current.id;
    charger(current.theme).then(()=>{
      if(!positions.has(id))indisponibles.add(id);
      if(current?.id===id && timer===null && !annulerPassage)show(liste.indexOf(current));
    },()=>{
      indisponibles.add(id);
      if(current?.id===id && timer===null && !annulerPassage)show(liste.indexOf(current));
    });
  }
  $("no-board").hidden=!!exemple;
  $("no-board").textContent=current?(indisponibles.has(current.id)?"Damier indisponible. Le lien vers le diagramme original reste accessible.":"Chargement du damier…"):"Aucun exemple pour ces filtres.";
  if(!current){afficherLunettes(null);paint(0);return;}
  $("case").value=current.id;
  afficherLunettes(exemple);
  const r=exemple?.moves?.length?evaluer(exemple.moves,{complete:!exemple.note}):null;
  const motifs=exemple?(r?.motifs??[]):current.motifs.map(numero=>({numero,theme:NOMS[numero]}));
  if(!motifs.length)$("results").append(mk("p","Aucun thème détecté par les règles actuelles."));
  for(const m of motifs){
    const c=mk("div","");c.className="card";c.append(mk("strong","Nº "+m.numero+" · "+m.theme));
    if(m.numero===1 && exemple && exemple.moves.length>3)
      c.append(mk("p","La rafle conclut le coup au 3e demi-coup. La reprise éventuelle du rafleur et les coups calmes restent visibles dans la solution."));
    const g=m.geometrie;
    if(m.numero>=10 && m.numero<=15 && g?.longueurs){
      c.append(mk("p","Le "+g.preneur+" prend "+g.longueurs[0]+" pièces contre "+g.longueurs[1]+
        " pour le "+g.concurrent+". L’arrivée en "+g.second+" fournit le deuxième chaînon."));
      if(m.observations?.placement_differe)c.append(mk("p","Le deuxième chaînon est placé avant une autre rafle. Il reste sur sa case jusqu’à la reprise montrée ici."));
      if(m.numero===13)c.append(mk("p","Le rafleur peut déjà prendre le premier chaînon avant la réponse adverse."));
      if(m.numero===14)c.append(mk("p","La prise adverse fait deux virages successifs du même côté."));
      if(m.numero===15)c.append(mk("p","Les deux trajets commencent par le même chevron."));
    }
    if(m.detail)c.append(mk("p",m.detail));
    if(m.fin){
      const b=mk("button","Rejouer le passage");
      b.onclick=()=>lirePassage(m.debut,m.fin,exemple.moves.length,{paliers:g?.paliers});
      c.append(mk("p","Demi-coups "+m.debut+" à "+m.fin),b);
    }
    $("results").append(c);
  }
  if(r?.pistes.length){
    const d=mk("details",""); d.append(mk("summary","Pistes non confirmées ("+r.pistes.length+")"));
    for(const piste of r.pistes){
      const p=mk("p","Nº "+piste.numero+" · "+NOMS[piste.numero]+". "+piste.detail);d.append(p);
    }
    $("results").append(d);
  }
  $("expected").textContent="Référence Doubovy : nº "+current.theme+" · "+NOMS[current.theme]+".";
  const statut=exemple?comparer(r,current.theme,exemple.note):current.statut;
  $("match").textContent=STATUT[statut];$("match").className="score";
  const note=exemple?(exemple.note??null):current.note;
  if(note)$("match").append(document.createTextNode(" · "+note));
  if(current.contraste)$("match").append(mk("p",current.contraste));
  $("source").append(source(current));
  const credit=exemple?.credit??exemple?.byline;
  if(credit)$("source").append(mk("span"," · "+credit));
  if(exemple)$("pdn").textContent=[exemple.fen,exemple.moves?.map(m=>m.notation).join(" ")||"Pas de ligne reconstruite"].join("\n\n");
  else $("pdn").textContent="La position et la notation figurent sur la page du livret.";
  paint(0);
  history.replaceState(null,"","#"+current.id);
}
function filtre(id){
  const t=Number($("theme").value), f=$("filter").value;
  liste=index.filter(x=>(!t||x.theme===t)&&(!f||x.statut===f));
  $("case").replaceChildren(...liste.map(x=>{
    const o=mk("option","Nº "+x.theme+" · Ex. "+x.ordinal+" · p. "+x.page);
    o.value=x.id;return o;
  }));
  $("count").textContent=liste.length+" / "+index.length+" exemples";
  show(Math.max(0,liste.findIndex(x=>x.id===id)));
}
$("case").onchange=()=>show(liste.findIndex(x=>x.id===$("case").value));
$("theme").onchange=()=>filtre(null);
$("filter").onchange=()=>filtre(current?.id);
$("prev-case").onclick=()=>show(liste.indexOf(current)-1);
$("next-case").onclick=()=>show(liste.indexOf(current)+1);
$("reset").onclick=()=>{stop();paint(0);};$("prev").onclick=()=>{stop();paint(step-1);};$("next").onclick=()=>{stop();paint(step+1,true);};
$("play").onclick=()=>{
  if(timer!==null||annulerPassage){stop();return;}
  if(!exemple?.moves.length)return;
  if(step>=exemple.moves.length)paint(0);
  $("play").textContent="Pause";
  const tick=()=>{paint(step+1,true);if(step>=exemple.moves.length)stop();};
  timer=setInterval(tick,1050);tick();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
const atelier=installer({draw,stop,charger,positions,NOMS});
try{
  const http=await fetch("./index-corpus.json?v=11");
  if(!http.ok)throw Error("Répertoire indisponible.");
  const d=await http.json();index=d.index;
  $("theme").append(new Option("Tous les thèmes",""));
  for(const [id,n] of Object.entries(NOMS).filter(([id])=>Number(id)<=181))$("theme").append(new Option("Nº "+id+" · "+n,id));
  atelier.ready(index);
  filtre(location.hash.slice(1));
}catch(e){atelier.failed();$("no-board").hidden=false;$("no-board").textContent="Répertoire indisponible : "+e.message;}
$("own-file").onchange=async()=>{
  const output=$("own-output");
  try{
    const file=$("own-file").files[0];if(!file)return;
    if(file.size>2*1024*1024)throw Error("Fichier trop volumineux.");
    const d=JSON.parse(await file.text());
    if(!valide(d)||!d.moves.length)throw Error("Il faut une position et une trace issue de prepare.py.");
    const r=evaluer(d.moves,{complete:d.complete!==false});
    output.textContent=r.motifs.length?r.motifs.map(m=>"Nº "+m.numero+" · "+m.theme).join(" ; "):"Aucun thème détecté par les règles actuelles.";
  }catch(e){output.textContent="Trace non classée : "+e.message;}
};

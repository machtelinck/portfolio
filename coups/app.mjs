import {lancerPassage,montrerDamier} from "./passage.mjs?v=5";
import {examples} from "./data.mjs?v=10";
import {classify, themes, xy} from "./classifieur.mjs?v=14";

const $=id=>document.getElementById(id);
const mk=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const SOURCE="http://damier31.free.fr/Doubovy/Coups-basiques-Livret-2019-05-01.pdf";
let index=0, step=0, timer=null, annulerPassage=null;

function draw(fen, move, animate){
  const [turn,w,b]=fen.split(":");
  const piece={};
  for(const field of [w,b]) for(const p of field.slice(1).split(",")) if(p)piece[Number(p.replace(/^K/,""))]=[field[0],p.startsWith("K")];
  const route=move?.route ?? [], dest=route.at(-1), marks=new Set(route);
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
  $("board").innerHTML=`<svg viewBox="0 0 100 100" role="img" aria-label="Damier. Trait aux ${turn==="W"?"blancs":"noirs"}"><rect width="100" height="100" fill="#f3e1bc"/>${squares}${route.length>1?`<polyline points="${pts}" fill="none" stroke="#543614" stroke-width=".8" stroke-dasharray="1.6 1.1"/>`:""}${pieces}</svg>`;
}

function paint(n,animate=false,avantPassage=false){
  const ex=examples[index];
  step=Math.min(Math.max(0,n),ex.moves.length);
  const move=ex.moves[step-1];
  draw(move?.after ?? ex.fen,avantPassage?null:move,animate);
  $("move").textContent=avantPassage?"Avant le demi-coup "+(step+1):step?`${step} / ${ex.moves.length} demi-coups · ${move.notation.replaceAll("x","×")}`:"Position de départ · Trait aux blancs";
  $("prev").disabled=$("reset").disabled=!step;
  $("next").disabled=step===ex.moves.length;
}
function stop(){
  if(timer!==null)clearInterval(timer);
  annulerPassage?.();
  timer=annulerPassage=null;$("play").textContent="Lire";
}
function toggle(){
  if(timer!==null||annulerPassage){stop();return;}
  if(step===examples[index].moves.length)paint(0);
  $("play").textContent="Pause";
  const tick=()=>{paint(step+1,true);if($("next").disabled)stop();};
  timer=setInterval(tick,1050);
  tick();
}
function lirePassage(debut,fin,total){
  stop();
  annulerPassage=lancerPassage({debut,fin,total,afficher:paint,terminer:()=>{
    annulerPassage=null;
    $("play").textContent="Lire";
    $("move").append(document.createTextNode(" · Fin du passage"));
  }});
  if(annulerPassage){
    $("play").textContent="Pause";
    montrerDamier($("board"),reduce.matches);
  }
}
function showCase(n){
  stop();
  index=Math.max(0,Math.min(n,examples.length-1));
  const ex=examples[index];
  $("case").value=ex.id;
  $("prev-case").disabled=index===0;
  $("next-case").disabled=index===examples.length-1;
  $("pdn").textContent=ex.fen+"\n\n"+ex.pdn;
  const src=mk("a",`Nicolas Doubovy, Coups basiques (2019), p. ${ex.page}`);
  src.href=SOURCE+"#page="+ex.page;
  $("source").replaceChildren(src);
  if(ex.byline)$("source").append(mk("span",` · ${ex.byline}`));
  const fallback=mk("a","Répertoire FFJD (2018)");
  fallback.href="https://www.ffjd.fr/forum/sujet.php?id_sujet=64297";
  $("source").append(document.createElement("br"),fallback);
  // Seule la trace validée est fournie au classifieur ; le verdict est calculé avant la comparaison.
  const detected=classify(ex.moves);
  $("results").replaceChildren();
  if(!detected.length)$("results").append(mk("p","Non classé par les règles actuelles."));
  for(const m of detected){
    const card=mk("div","");card.className="card";
    const btn=mk("button","Rejouer le passage");
    btn.onclick=()=>lirePassage(m.start+1,m.end+1,ex.moves.length);
    card.append(mk("strong",`Nº ${m.number} · ${m.name}`),mk("p",m.reason),
                mk("small",`Demi-coups ${m.start+1} à ${m.end+1} · ${m.payoff.replaceAll("x","×")}`),document.createElement("br"),btn);
    if(m.id!==ex.expected) {const note=mk("p","Motif supplémentaire à confirmer sur ce diagramme.");note.className="case-result-note";card.append(note);}
    $("results").append(card);
  }
  $("expected").textContent=`Dans le livret : ${themes[ex.expected].name}.`;
  const equal=detected.some(m=>m.id===ex.expected);
  $("match").textContent=equal?"La règle retrouve le thème du livret.":"À vérifier : la règle et le livret ne concordent pas.";
  $("match").className=equal?"verdict ok":"verdict";
  paint(0);
  if(location.hash!=="#fiches")history.replaceState(null,"","#"+ex.id);
}
examples.forEach((ex,i)=>{
  const o=mk("option",`${i+1} / ${examples.length} · ${ex.title}`);
  o.value=ex.id;$("case").append(o);
});
$("case").onchange=()=>showCase(examples.findIndex(ex=>ex.id===$("case").value));
$("prev-case").onclick=()=>showCase(index-1);
$("next-case").onclick=()=>showCase(index+1);
$("reset").onclick=()=>{stop();paint(0);};
$("prev").onclick=()=>{stop();paint(step-1);};
$("next").onclick=()=>{stop();paint(step+1,true);};
$("play").onclick=toggle;
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
for(const [id,t] of Object.entries(themes)){
  const d=mk("details",""); d.className="fiche";
  d.append(mk("summary",`Nº ${t.number} · ${t.name}`));
  for(const [label,value] of [["Définition",t.definition],["Règle testée",t.rule],["Limite",t.limit]]){
    const row=mk("p","");row.append(mk("strong",label+" : "),document.createTextNode(value));d.append(row);
  }
  const i=examples.findIndex(e=>e.expected===id);
  const a=mk("a","Voir les exemples sur le damier");
  a.href="#"+examples[i].id;
  a.onclick=e=>{e.preventDefault();history.replaceState(null,"",a.href);showCase(i);window.scrollTo(0,0);};
  const source=mk("a",`Doubovy, p. ${t.page}`);source.href=SOURCE+"#page="+t.page;
  const links=mk("p","");links.append(a,document.createTextNode(" · "),source);
  d.append(links);$("fiches-list").append(d);
}
showCase(examples.findIndex(ex=>"#"+ex.id===location.hash));

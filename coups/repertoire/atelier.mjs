import {nommerCoup} from './api.mjs?v=1';
const $=id=>document.getElementById(id);
const str=m=>m.route.join(m.captured.length?'×':'–');
const trait=fen=>'Trait aux '+(fen[0]==='W'?'blancs':'noirs');
const titles={repertoire:'Répertoire des coups',nommer:'Nommer un coup',visionneur:'Visionneur de combinaisons'};

function identification(draw){
  let result,step;
  function paint(i){
    step=i;
    const move=result.ligne[i-1];
    draw(move?.after??result.fen,move,false,[],$('personalBoard'));
    $('notation').textContent=move?i+' / '+result.ligne.length+' · '+str(move):trait(result.fen);
    $('before').disabled=!i;
    $('after').disabled=i===result.ligne.length;
  }
  function reset(){
    $('reply').textContent='';
    $('prediction').textContent='Position de départ';
    $('personalBoard').replaceChildren();
    $('notation').textContent='';
    $('before').disabled=$('after').disabled=true;
  }
  function sample(){
    $('ask').reset();reset();
    result={fen:$('fen').value,ligne:[]};
    paint(0);
  }
  $('before').onclick=()=>paint(step-1);
  $('after').onclick=()=>paint(step+1);
  $('sample').onclick=sample;
  $('ask').oninput=reset;
  $('ask').onsubmit=e=>{
    e.preventDefault();reset();
    try{
      result=nommerCoup({fen:$('fen').value,solution:$('solution').value});
      $('prediction').textContent='Thèmes proposés';
      if(!result.themes.length)$('reply').textContent='Aucun thème reconnu. Cela ne permet pas de conclure que la combinaison est sans nom.';
      for(const t of result.themes){
        const row=document.createElement('p');
        row.textContent='Nº '+t.numero+' · '+t.nom+(t.debut&&t.fin?' · demi-coups '+t.debut+' à '+t.fin:'');
        $('reply').append(row);
      }
      paint(0);
    }catch(error){
      $('prediction').textContent='Ligne à vérifier';
      $('reply').textContent=error.message;
    }
  };
  sample();
}

function visionneur({draw,charger,positions,NOMS}){
  let pool=[],bag=[],round=0,last,current,example,step=0,running=false,phase='idle';
  let deadline,total,remaining,task,loading=false,visible=false;
  const seconds=()=>$('duration').valueAsNumber*1000;
  const speed=()=>Number($('speed').value);
  const allow=()=>visible&&!document.hidden;
  function display(){
    const wait=phase==='think';
    $('phase').textContent=loading?'Chargement…':!example?'Prêt à jouer':!running?'En pause':wait?'Réflexion':phase==='show'?'Solution':'Prochaine position';
    $('toggle').textContent=!example?'Démarrer':running?'Pause':'Reprendre';
    $('toggle').disabled=loading||!pool.length;
    $('skip').disabled=loading||!example;
    $('again').disabled=loading||!example||wait;
    $('reveal').disabled=loading||!example||!wait;
    $('remaining').textContent=example&&!loading?(phase==='show'?step+' / '+example.moves.length:Math.ceil(remaining/1000)+' s'):'';
    $('timebar').value=!example||loading?0:phase==='show'?step/example.moves.length:Math.max(0,remaining/total);
  }
  function pause(){
    if(!running)return;
    remaining=Math.max(0,deadline-performance.now());
    clearInterval(task);running=false;display();
  }
  function tick(){
    if(!allow()){pause();return;}
    remaining=Math.max(0,deadline-performance.now());
    if(remaining>0){display();return;}
    if(phase==='end')return next();
    if(step<example.moves.length)return advance();
    $('topic').textContent='Nº '+current.theme+' · '+NOMS[current.theme];
    $('credit').textContent='N. Doubovy · p. '+current.page+' · Ex. '+current.ordinal+(example.credit?' · '+example.credit:'');
    $('exampleLink').href='./#'+current.id;
    $('answer').hidden=false;
    start('end',5000);
  }
  function start(name,ms){
    clearInterval(task);
    total=remaining=ms;
    phase=name;
    running=allow();
    deadline=performance.now()+ms;
    if(running)task=setInterval(tick,100);
    display();
  }
  function advance(){
    $('answer').hidden=true;
    const m=example.moves[step++];
    draw(m.after,m,true,[],$('randomBoard'));
    $('turn').textContent='Solution';
    $('step').textContent=str(m);
    start('show',speed());
  }
  function shuffle(){
    bag=pool.slice();
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]]=[bag[j],bag[i]];
    }
    if(bag.length>1&&bag.at(-1).id===last)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
  }
  async function next(){
    if(loading||!pool.length)return;
    pause();
    if(!$('duration').reportValidity())return;
    if(!bag.length)shuffle();
    loading=true;display();
    if(matchMedia('(max-width:720px)').matches)$('visionneur').scrollIntoView({block:'start'});
    const item=bag.pop();
    try{
      await charger(item.theme);
      const data=positions.get(item.id);
      if(!data?.moves?.length||data.note)throw Error('Ligne indisponible');
      example=data;current=item;last=item.id;
      loading=false;step=0;
      $('answer').hidden=true;
      $('turn').textContent=trait(data.fen);
      $('round').textContent='Position '+(++round);
      $('step').textContent='';
      draw(data.fen,null,false,[],$('randomBoard'));
      start('think',seconds());
      if(matchMedia('(max-width:720px)').matches)$('visionneur').scrollIntoView({block:'start'});
    }catch{
      loading=false;example=null;
      $('answer').hidden=true;$('randomBoard').replaceChildren();
      $('step').textContent='Chargement impossible. Cliquez sur Démarrer pour réessayer.';
      display();
    }
  }
  $('toggle').onclick=()=>{
    if(!example)return next();
    if(running)return pause();
    if(!allow())return;
    running=true;deadline=performance.now()+remaining;
    task=setInterval(tick,100);display();
  };
  $('skip').onclick=next;
  $('reveal').onclick=advance;
  $('again').onclick=()=>{
    step=0;
    $('answer').hidden=true;$('step').textContent='';
    $('turn').textContent=trait(example.fen);
    draw(example.fen,null,false,[],$('randomBoard'));
    start('show',speed());
  };
  $('duration').onchange=()=>{
    if(!$('duration').checkValidity()||phase!=='think')return;
    total=remaining=seconds();deadline=performance.now()+total;display();
  };
  $('step').textContent='Choisissez un temps de réflexion, puis démarrez la série.';
  display();
  return {
    visibility(value){visible=value;if(!value)pause();},
    ready(index){
      pool=index.filter(e=>e.theme<=181&&!e.note&&e.statut!=='rejeu');
      if($('available'))$('available').textContent=pool.length;
      $('pool').textContent=pool.length+' positions · Tirage sans répétition avant la fin du cycle.';
      display();
    },
    failed(){$('pool').textContent='Positions indisponibles. Rechargez la page.';}
  };
}

export function installer(options){
  identification(options.draw);
  const player=visionneur(options);
  let mode,active=true;
  const embedded=window.parent!==window;
  document.querySelector('.legacy').hidden=embedded;
  const update=()=>{
    const visible=active&&!document.hidden;
    player.visibility(visible&&mode==='visionneur');
    if(!visible||mode!=='repertoire')options.stop();
  };
  const select=name=>{
    mode=Object.hasOwn(titles,name)?name:'repertoire';
    for(const id of Object.keys(titles))$(id).hidden=mode!==id;
    for(const a of document.querySelectorAll('[data-mode]')){
      if(a.dataset.mode===mode)a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    document.querySelector('h1').textContent=titles[mode];
    document.title=titles[mode]+' · Drush Tactics';
    update();window.scrollTo(0,0);
  };
  for(const a of document.querySelectorAll('[data-mode]'))a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const name=a.dataset.mode;
    select(name);
    const url=new URL(location.href);
    url.searchParams.set('mode',mode);
    history.replaceState(null,'',url);
    if(embedded)parent.postMessage({drushMode:mode},'*'); // Only the public tab name, never a user's position.
  };
  select(new URLSearchParams(location.search).get('mode'));
  document.addEventListener('visibilitychange',update);
  if(embedded){
    new IntersectionObserver(([entry])=>{active=entry.isIntersecting;update();}).observe(document.documentElement);
    window.addEventListener('message',e=>{
      if(e.source!==parent||!['https://kmacht.io','https://www.kmacht.io'].includes(e.origin))return;
      if(Object.hasOwn(titles,e.data?.drushMode)&&e.data.drushMode!==mode)select(e.data.drushMode);
    });
  }
  return player;
}

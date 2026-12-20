/** Rejoue exclusivement l'intervalle de preuve (demi-coups numérotés à partir de 1). */
export function lancerPassage({debut,fin,total,afficher,terminer,delai=950,
    programmer=setTimeout,annuler=clearTimeout}){
  if(![debut,fin,total].every(Number.isInteger)||debut<1||fin<debut||fin>total)return null;
  let etape=debut-1, actif=true, id;
  afficher(etape,false,true);
  function tic(){
    if(!actif)return;
    afficher(++etape,true,false);
    if(etape===fin){actif=false;terminer();return;}
    id=programmer(tic,delai);
  }
  id=programmer(tic,delai);
  return ()=>{actif=false;annuler(id);};
}

export function montrerDamier(board,reduced){
  const cadre=board.getBoundingClientRect();
  if(cadre.top<0||cadre.bottom>window.innerHeight)
    board.scrollIntoView({block:"start",behavior:reduced?"instant":"smooth"});
}

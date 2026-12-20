/** Géométrie du damier international. Les prises locales ne testent
 * pas la priorité majoritaire ; les offres concurrentes viennent du rejeu. */
export const xy=n=>{const r=Math.floor((n-1)/5);return [2*((n-1)%5)+1-r%2,r];};
const no=(x,y)=>x>=0&&x<10&&y>=0&&y<10&&(x+y)%2===1?y*5+Math.floor(x/2)+1:null;
const diagonales=[[1,1],[1,-1],[-1,1],[-1,-1]];
export function pieces(fen){
  const [,b,n]=fen.split(":");
  const p=new Map();
  for(const bloc of [b,n])for(const lieu of bloc.slice(1).split(","))if(lieu){
    const king=lieu.startsWith("K");
    p.set(Number(king?lieu.slice(1):lieu),{camp:bloc[0],king});
  }
  return p;
}
export function prisesLocales(p,depart){
  const origine=p.get(depart);if(!origine)return [];
  const [x,y]=xy(depart), res=[];
  for(const [a,b] of diagonales){
    let k=1, victime=null;
    for(let c;(c=no(x+k*a,y+k*b))!==null;k++){
      const piece=p.get(c);
      if(piece){
        if(victime!==null||piece.camp===origine.camp)break;
        victime=c;
      }else if(victime!==null){
        res.push({victime,arrivee:c});
        if(!origine.king)break;
      }else if(!origine.king)break;
    }
  }
  return res;
}
export function lunettes(fen){
  const p=pieces(fen), sorties=[];
  for(let centre=1;centre<=50;centre++){
    if(p.has(centre))continue;
    const [x,y]=xy(centre);
    for(const dy of [-1,1]){
      const a=no(x-1,y-dy),b=no(x+1,y+dy);
      const A=p.get(a),B=p.get(b);
      if(!A||A.king||!B||B.king)continue;
      sorties.push({centre,bords:[a,b],type:A.camp===B.camp?"simple":"bicolore"});
    }
  }
  return sorties;
}
export function entreeLunette(move){
  if(move.captured?.length||!move.before||!move.after)return [];
  const p=pieces(move.after), arrivee=move.route.at(-1), depart=move.route[0];
  return lunettes(move.before).filter(l=>l.centre===arrivee&&!l.bords.includes(depart)
    &&l.bords.every(b=>p.has(b)));
}
const vec=(a,b)=>{const [u,v]=xy(a),[x,y]=xy(b);return [Math.sign(x-u),Math.sign(y-v)];};
const det=([x,y],[a,b])=>x*b-y*a;
export const directions=route=>route.slice(1).map((b,i)=>vec(route[i],b));
export const memeDirection=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function enPiedDePoule(route){
  const d=directions(route);
  if(d.length!==3)return false;
  const a=det(d[0],d[1]), b=det(d[1],d[2]);
  return a!==0&&a===b;
}
export function enDoubleChevron(a,b){
  const d=directions(a),e=directions(b);
  return d.length>=2&&e.length>=2&&det(d[0],d[1])!==0
    &&memeDirection(d[0],e[0])&&memeDirection(d[1],e[1]);
}

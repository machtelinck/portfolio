/** Motifs de la première sous-famille de Doubovy. Aucun numéro d'exemple,
 * étiquette attendue ou source n'entre dans le calcul. */
export const themes = Object.freeze({
  direct: { number: 1, name: "Coup direct" },
  napoleon: { number: 2, name: "Coup Napoléon" },
  "double-bis": { number: 3, name: "Coup du double-bis" }
});

const end = move => move.route.at(-1);
export const xy = n => {
  const r = Math.floor((n - 1) / 5);
  return [2 * ((n - 1) % 5) + 1 - r % 2, r];
};
const direction = (a,b) => {
  const [x,y]=xy(a), [u,v]=xy(b);
  return [Math.sign(u-x),Math.sign(v-y)].join(",");
};
const isMan = (move, square) =>
  move.before.split(":").slice(1).some(side => side.slice(1).split(",").includes(String(square)));

function offer(play, reply) {
  return play && reply && !play.captured.length && isMan(reply,reply.route[0]) &&
    reply.captured.includes(end(play));
}

/** frames produits par prepare.py ; i et start sont des indices de demi-coups, base 0. */
export function classify(frames) {
  const results=[];
  for(let i=2;i<frames.length;i+=2){
    const payoff=frames[i], reply=frames[i-1], trigger=frames[i-2];
    const [first,second]=payoff.captured;
    if(second===undefined || first!==end(reply) || !offer(trigger,reply))continue;
    const early=frames[i-3], earlyTrigger=frames[i-4];
    const reversed=offer(earlyTrigger,early) && end(early)===second;
    const straight=direction(payoff.route[0],payoff.route[1])===direction(payoff.route[1],payoff.route[2]);
    let id, start, reason;
    if(reversed && early.captured.length===2 && reply.captured.length===2){
      id="double-bis"; start=i-4;
      reason=`Deux offres de deux pions placent d’abord le 2e chaînon (${second}), puis le 1er (${first}).`;
    }else if(reversed && early.captured.length===1 && reply.captured.length===1 && !straight){
      id="napoleon"; start=i-4;
      reason=`Le 2e chaînon (${second}) est placé avant le 1er (${first}) ; les deux premiers sauts changent de direction.`;
    }else if(straight && !reversed){
      id="direct"; start=i-2;
      reason=`L’offre place le premier chaînon en ${first} ; la reprise se fait aussitôt et commence en ligne droite.`;
    }else continue;
    results.push({id,...themes[id], start, end:i, reason, payoff:payoff.notation});
  }
  return results;
}

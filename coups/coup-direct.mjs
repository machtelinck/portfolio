/** Le don, la prise adverse du pion offert, puis la reprise terminent la ligne.
 * Une trace partielle de trois demi-coups ne permet pas de confirmer la fin. */
export function estCoupDirect(moves,{complete=true}={}) {
  if (moves.length>3 || (complete && moves.length!==3)) return false;
  if (moves.length<3) return null;
  const [don,prise,reprise]=moves;
  const pionOffert=don.route.at(-1), preneur=prise.route.at(-1);
  if (don.captured.length || !prise.captured.includes(pionOffert) ||
      reprise.captured[0]!==preneur) return false;
  return complete ? true : null;
}

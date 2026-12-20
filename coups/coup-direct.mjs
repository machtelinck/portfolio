/** Distingue la rafle qui conclut la combinaison d'une suite de conversion.
 * null = ligne incomplète ou autre phase de prises non interprétée. */
export function estCoupDirect(moves,{complete=true}={}) {
  if (moves.length<3) return complete ? false : null;
  const [don,prise,rafle]=moves;
  const pionOffert=don.route.at(-1), preneur=prise.route.at(-1);
  if (don.captured.length || !prise.captured.includes(pionOffert) ||
      !rafle.captured.includes(preneur)) return false;
  const apres=rafle.route.at(-1);
  for (let i=3;i<moves.length;i++){
    const captures=moves[i].captured;
    // Seule la reprise immédiate du rafleur est rattachée sans ambiguïté au coup.
    if (captures.length && (i!==3 || !captures.includes(apres))) return null;
  }
  return complete ? true : null;
}

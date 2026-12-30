import {nommerCoup,transcrire} from './api.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fen='W:W34,35,40,45:B3,13,23,25';
assert(nommerCoup({fen,solution:'1. 34-30 25×34 2. 40x9'}).themes.some(t=>t.numero===1));
assert.throws(()=>nommerCoup({fen,solution:'34-30 3-8'}),/obligatoire/);
assert.throws(()=>nommerCoup({fen:'W:W20:B20',solution:'20-14'}),/deux fois/);
assert.throws(()=>transcrire({fen:'W:WK46:B32,14',solution:'46x10'}),/ambigu/);
assert.equal(transcrire({fen:'W:WK46:B32,14',solution:'46x28x10'}).moves[0].captured.length,2);
assert.equal(transcrire({fen:'W:W6:B30',solution:'6-1'}).moves[0].after,'B:WK1:B30');
let n=0;
const seen=new Set();
for(let i=1;i<=19;i++){
 const group=JSON.parse(readFileSync(new URL('./positions/'+String(i).padStart(2,'0')+'.json',import.meta.url)));
 for(const [id,[fen,,note,plan]] of Object.entries(group)){
  if(+id.slice(1).split('-')[0]>181||note||!plan.length)continue;
  const solution=plan.map(([,r,c])=>r.join(c.length?'x':'-')).join(' ');
  const {ligne}=nommerCoup({fen,solution});
  for(const [k,m] of ligne.entries())assert.deepEqual(m.captured,plan[k][2],id);
  n++;seen.add(fen);
 }
}
console.log(n,'lignes complètes vérifiées,',seen.size,'positions initiales distinctes');

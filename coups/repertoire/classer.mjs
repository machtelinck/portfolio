import {REGLES} from "./regles.mjs?v=3";
import {NOMS} from "./noms.mjs";

const ATOME=/^(?<nom>[a-z][a-z0-9_]*)(?:(?<op>>=|<=|!=|=|>|<)(?<val>[-a-zA-Z0-9_]+))?$/;
const litt=(s)=>s==="true"?true:s==="false"?false:/^-?\d+$/.test(s)?Number(s):s;
const parse=(expr)=>expr.split("|").map(p=>p.split("&").map(e=>{
  const token=e.trim();
  if(/^@\d+$/.test(token))return {ref:Number(token.slice(1))};
  const m=ATOME.exec(token);
  if(!m)throw Error("Condition invalide : "+token);
  return {nom:m.groups.nom,op:m.groups.op??"=",val:m.groups.val===undefined?true:litt(m.groups.val)};
}));
const arbres=new Map(Object.entries(REGLES).map(([id,expr])=>[Number(id),parse(expr)]));
const et=(xs)=>xs.includes(false)?false:xs.includes(null)?null:true;
const ou=(xs)=>xs.includes(true)?true:xs.includes(null)?null:false;

function compare(fait,op,value){
  if(fait===null||fait===undefined)return null;
  if(op==="="||op==="!="){
    if(typeof fait!==typeof value)return null;
    return op==="="?fait===value:fait!==value;
  }
  if(typeof fait!=="number"||typeof value!=="number"||!Number.isFinite(fait))return null;
  if(op===">")return fait>value;
  if(op==="<")return fait<value;
  if(op===">=")return fait>=value;
  return fait<=value;
}
function evaluer(id,faits,memo,pile){
  if(memo.has(id))return memo.get(id);
  if(pile.has(id))throw Error("Référence circulaire au thème "+id);
  if(!arbres.has(id))throw Error("Thème inconnu : "+id);
  pile.add(id);
  const a=arbres.get(id);
  const value=ou(a.map(g=>et(g.map(t=>
    t.ref!==undefined?evaluer(t.ref,faits,memo,pile):
    compare(Object.hasOwn(faits,t.nom)?faits[t.nom]:undefined,t.op,t.val)))));
  pile.delete(id);memo.set(id,value);return value;
}

/** Évaluation tri-valuée : vrai, faux, ou null si une observation nécessaire manque. */
export function teste(numero,faits){
  if(!faits||typeof faits!=="object"||Array.isArray(faits))throw Error("Donnez un objet de faits.");
  return evaluer(Number(numero),faits,new Map(),new Set());
}

/** Plusieurs motifs peuvent être vrais dans le même passage. */
export function classer(faits){
  if(!faits||typeof faits!=="object"||Array.isArray(faits))throw Error("Donnez un objet de faits.");
  const memo=new Map(), motifs=[], indetermines=[], ecartes=[];
  for(const [id] of arbres){
    const value=evaluer(id,faits,memo,new Set());
    const row={numero:id,theme:NOMS[id]};
    (value===true?motifs:value===null?indetermines:ecartes).push(row);
  }
  return {motifs,indetermines,ecartes};
}

export const nomsDeFaits=Object.freeze([...new Set([...arbres.values()].flat(2)
 .map(x=>x.nom).filter(Boolean))].sort());

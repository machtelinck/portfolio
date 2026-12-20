import {contexte181} from "./plateau181.mjs";
import {suites} from "./suites181.mjs";
import {arrets} from "./arrets181.mjs";
export function episodes181(moves,anterieurs){
 const c=contexte181(moves);if(!c)return {episodes:[],pistes:[]};
 suites(moves,c,anterieurs);
 arrets(moves,c,[...anterieurs,...c.out]);
 return {episodes:c.out,pistes:c.pistes};
}

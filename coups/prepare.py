"""Rejoue FEN + PDN avec pydraughts ; exporte les faits, jamais le thème prédit."""
import argparse
import json
import re
from pathlib import Path
from draughts import Board

HERE=Path(__file__).parent

def trace(fen, pdn):
    text=re.sub(r"\{[^}]*\}|;[^\n]*", " ", pdn)
    while "(" in text:
        reduced=re.sub(r"\([^()]*\)", " ",text)
        if reduced==text:raise ValueError("Parenthèses non appariées.")
        text=reduced
    text=re.sub(r"\b\d+\.(?:\.\.)?", " ",text)
    text=re.sub(r"\s*(\*|2-0|0-2|1-0|0-1|1/2-1/2|\+|=)\s*$","",text)
    tokens=text.replace("×","x").replace("X","x").replace("–","-").replace("!","").replace("?","").split()
    if not tokens or len(tokens)>160 or any(not re.fullmatch(r"[1-9]\d?(?:[-x:][1-9]\d?)+",t) for t in tokens):
        raise ValueError("Indiquez les coups complets (ex. 26-21 28x37), sur 160 demi-coups au plus.")
    b=Board(variant="standard",fen=fen)
    results,visits=[],0
    def search(i,steps):
        nonlocal visits
        if len(results)>1:return
        visits+=1
        if visits>10000:raise ValueError("Trop de trajets : précisez les cases intermédiaires.")
        if i==len(tokens):
            results.append(steps)
            return
        token=tokens[i]
        route=tuple(map(int,re.split(r"[-x:]",token)))
        for m in b.legal_moves():
            path=tuple(m.steps_move)
            if bool(m.captures)!=("x" in token or ":" in token) or (path[0],path[-1])!=(route[0],route[-1]):continue
            if len(route)>2 and route!=path:continue
            before=b.fen
            # API interne, pydraughts 0.6.7 : inclut les prises écartées par la majorité,
            # contrairement à legal_moves(). Le rejeu, lui, n'utilise que legal_moves().
            routes, victims=b._game.get_moves()
            offers=[{"origin":r[0][0], "victims":list(c)}
                    for r,c in zip(routes,victims) if r and c and c[0] is not None]
            offers=list({(a["origin"],tuple(a["victims"])):a for a in offers}.values())
            b.push(m)
            search(i+1,steps+[{"before":before,"after":b.fen,"notation":token,"route":path,"captured":m.captures,"offers":offers}])
            b.pop()
    search(0,[])
    if not results: raise ValueError(f"Solution illégale depuis le FEN : {fen}")
    if len(results)>1:raise ValueError("Rafle ambiguë : préciser le trajet.")
    return results[0]

def build():
    records=json.loads((HERE/"examples.json").read_text(encoding="utf-8"))
    data=[]
    for ex in records:
        facts=trace(ex["fen"],ex["pdn"])
        data.append({**ex,"moves":facts})
    (HERE/"data.mjs").write_text("export const examples = "+json.dumps(data,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--fen")
    p.add_argument("--pdn")
    args=p.parse_args()
    if args.fen and args.pdn:
        print(json.dumps({"fen":args.fen,"moves":trace(args.fen,args.pdn)},ensure_ascii=False))
    elif not args.fen and not args.pdn: build()
    else:p.error("--fen et --pdn doivent être donnés ensemble")

"""Récupère seulement la ligne unique ou le préfixe partagé de toutes les relectures complètes."""
import collections,json,sys
from pathlib import Path
from draughts import Board
from importer import parse,token_match
root=Path(__file__).parent
doc=json.loads(Path(sys.argv[1]).read_text())
selected=set(sys.argv[2:])
for source in doc['examples']:
    theme=source['theme']; id=source['id']
    if id not in selected: continue
    short=source['short']
    steps=parse(short)
    if not steps or len(steps[::2])!=1+short.split('+')[0].count(','):
        print(id,'notation partielle',short); continue
    path=root/'positions'/f'{(theme+9)//10:02d}.json'
    group=json.loads(path.read_text())
    fen,credit,note,plans=group[id]
    if plans: continue
    b=Board(variant='standard',fen=fen)
    count=0; variants=0; prefix=None
    def visit(i,trail):
        global count,variants,prefix
        count+=1
        if count>30000: raise OverflowError
        if i==len(steps):
            variants+=1
            if prefix is None: prefix=trail
            else:
                j=0
                while j<min(len(trail),len(prefix)) and trail[j]==prefix[j]: j+=1
                prefix=prefix[:j]
            return
        for m in b.legal_moves():
            if steps[i] is not None and not token_match(steps[i],m): continue
            routes,victims=b._game.get_moves()
            offers=list(dict.fromkeys((r[0][0],tuple(v)) for r,v in zip(routes,victims) if r and v and v[0] is not None))
            b.push(m); visit(i+1,trail+[[b.fen,m.steps_move,m.captures,offers]]); b.pop()
    try:visit(0,[])
    except OverflowError: print(id,"limite"); continue
    if not prefix or len(prefix)<3: print(id,variants,"sans préfixe exploitable",short);continue
    print(id,variants,len(prefix),len(steps),short)
    group[id]=[fen,credit,None if variants==1 else "Rejeu partiel : début commun à plusieurs lignes légales",prefix]
    path.write_text(json.dumps(group,ensure_ascii=False,separators=(',',':')))
    idx=root/'index-corpus.json'
    data=json.loads(idx.read_text())
    next(x for x in data['index'] if x['id']==id)['note']=group[id][2]
    idx.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))

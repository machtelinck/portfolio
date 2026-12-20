"""Reprend les notations abrégées des 15 premières planches, sans deviner une branche."""
import json,re,sys
from pathlib import Path
from importer import parse,replay
def relire(doc):
    for ex in doc["examples"]:
        if ex["theme"]>15 or ex["moves"] or not re.search(r"\d[x×](?!\d)",ex["short"]):
            continue
        steps=parse(ex["short"])
        moves,note=replay(ex["fen"],steps)
        if moves and not note and len(steps[::2])==1+ex["short"].split("+")[0].count(","):
            ex["moves"],ex["note"],ex["partial"]=moves,None,False
    return doc
if __name__=="__main__":
    print(json.dumps(relire(json.loads(Path(sys.argv[1]).read_text())),ensure_ascii=False))

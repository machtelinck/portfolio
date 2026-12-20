"""Ne publie que les positions, les trajets reconstruits et les crédits."""
import json
from pathlib import Path
import sys
doc=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out=Path(__file__).with_name("positions")
out.mkdir(exist_ok=True)
groups={}
for x in doc["examples"]:
    moves=[[m["after"],m["route"],m["captured"],
            [[o["origin"],o["victims"]] for o in m["offers"]]]
           for m in x["moves"]]
    groups.setdefault((x["theme"]-1)//10+1,{})[x["id"]]=[
        x["fen"],x.get("credit",""),x.get("note"),moves
    ]
for key, group in groups.items():
    (out/f"{key:02d}.json").write_text(json.dumps(group,ensure_ascii=False,separators=(",",":")),encoding="utf-8")

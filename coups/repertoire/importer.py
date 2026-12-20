"""Lecture locale du livret original fourni par l'utilisateur (PyMuPDF, pydraughts 0.6.7)."""
import re, json, sys, collections
import fitz
from draughts import Board
ROM=r'[IVXL]+'
def words(page):
 for block in page.get_text('dict',flags=fitz.TEXTFLAGS_TEXT)['blocks']:
  for line in block.get('lines',[]):
   x0,y0,x1,y1=line['bbox']
   yield x0,y0,x1,y1,''.join(s['text'] for s in line['spans']).strip()
def cases(path):
 d=fitz.open(path)
 for no in range(1,187):
  p=d[no+8]
  imgs=sorted(p.get_image_info(xrefs=True),key=lambda it:(round(it['bbox'][1]/16),it['bbox'][0]))
  lines=list(words(p))
  for j,it in enumerate(imgs):
   x,y,_,b=it['bbox']
   col=[l for l in lines if abs(l[0]-x)<16]
   cap=sorted((l for l in col if b-2<=l[1]<b+33 and re.match(ROM+r'\s*[-–]\s*',l[4])),key=lambda t:t[1])
   title=(re.match(ROM,cap[0][4]).group() if cap else None)
   # Check duplicated or unexpected Roman numerals by using diagram order as the stable ID.
   notation=re.sub(r'^'+ROM+r'\s*[-–]\s*','',cap[0][4]) if cap else ''
   nextrow=min((a['bbox'][1] for a in imgs if abs(a['bbox'][0]-x)<16 and a['bbox'][1]>b),default=810)
   if cap:
    for l in sorted(col,key=lambda z:z[1]):
     if cap[0][1]<l[1]<min(nextrow-22,cap[0][1]+34) and re.match(r'^[(\d]',l[4]) and not re.fullmatch(r'\d{2,3}',l[4]):
      notation+=' '+l[4]
   attribution=sorted((l for l in col if -4<=y-l[3]<16 and re.match(r"^(?:[A-ZÉ]{1,4}\.\s*[^\W\d_]|Anonyme\b)",l[4])),key=lambda z:z[3])
   pix=fitz.Pixmap(d,it['xref'])
   if pix.width!=230 or pix.height!=230 or pix.n!=3: raise ValueError(f'Format de damier inconnu p. {no+9}')
   raw=pix.samples
   sq=[]
   for n in range(50):
    r,k=divmod(n,5); f=k*2+1-r%2
    tile=b''.join(raw[3*(230*(r*23+v)+f*23):3*(230*(r*23+v)+f*23+23)] for v in range(23))
    sq.append(tile)
   yield dict(theme=no,page=no+9,ordinal=j+1,roman=title,short=notation,credit=attribution[-1][4] if attribution else '',tiles=sq)
def fen_for(tiles,style):
 w,b=[],[]
 for n,k in enumerate(tiles,1):
  color,king=style[k]
  if color:(w if color=='W' else b).append(('K' if king else '')+str(n))
 return 'W:W'+','.join(w)+':B'+','.join(b)
def token_match(token,m):
 match=re.fullmatch(r'(\d+)(?:[-x×:](\d+))?([x×])?',token)
 if not match:return False
 digits,end,take=match.groups()
 a,z=m.steps_move[0],m.steps_move[-1]
 if (take or any(c in token for c in 'x×:')) and not m.captures:return False
 if end:return a==int(digits) and z==int(end)
 if len(digits)<=2:
  # Une capture abrégée comme 36x peut désigner la pièce qui prend.
  return z==int(digits) or bool(take) and a==int(digits)
 return any(a==int(digits[:cut]) and (z==int(digits[cut:]) or len(digits[cut:])==1 and z%10==int(digits[cut:])) for cut in (1,2) if 0<cut<len(digits))
def parse(s):
 s=s.replace('−','-').replace('–','-').replace('…','').strip()
 # The first branch only. Subsequent branches, if any, are not guessed.
 s=re.split(r'(?:\s*[-+]\s*\(?[A-Z]\b|[+]=?)',s,maxsplit=1)[0].strip().rstrip('=.!?')
 s=re.sub(r'[!?]','',s)
 s=re.sub(r'\(\s*(\d{1,2}[x×]?)\s*[A-Z](?:\s*[,/]\s*[A-Z])*\s*\)',r'(\1)',s)
 steps=[]
 for unit in s.split(','):
  pat=r'\s*(\d+(?:[-x×:]\d+)?[x×]?)\s*(?:\(\s*(\d+(?:[-x×:]\d+)?[x×]?)\s*\))?\s*'
  m=re.fullmatch(pat,unit)
  if not m:break
  steps.extend(m.groups())
 if steps and steps[-1] is None:steps.pop()
 return steps
def replay(fen,steps):
 if not steps:return [],'Notation à transcrire'
 b=Board(variant='standard',fen=fen); out=[]; count=0; best=0; limited=False
 def visit(i,path):
  nonlocal count,best,limited
  if limited:return
  count+=1
  if count>2700:
   limited=True;return
  if i>best:best=i;out.clear()
  if i==len(steps):
   if len(out)<8:out.append(path)
   return
  actions=[m for m in b.legal_moves() if steps[i] is None or token_match(steps[i],m)]
  if not actions and i==best and len(out)<8:out.append(path)
  for m in actions:
   old=b.fen
   routes,victims=b._game.get_moves()
   offers=[{'origin':r[0][0],'victims':list(c)} for r,c in zip(routes,victims) if r and c and c[0] is not None]
   offers=list({(a['origin'],tuple(a['victims'])):a for a in offers}.values())
   route=m.steps_move
   notation=str(route[0])+('x' if m.captures else '-')+str(route[-1])
   b.push(m)
   visit(i+1,path+[dict(before=old,after=b.fen,route=route,captured=m.captures,notation=notation,offers=offers)])
   b.pop()
   if best==len(steps) and len(out)>=2:break
 visit(0,[])
 if limited:return [],'Recherche de ligne interrompue'
 if not out or not best:return [],'Solution à transcrire'
 if best<len(steps):
  return [],'Solution abrégée non résolue'
 if len(out)>1:
  return [],'Plusieurs relectures légales'
 return out[0],None
def build(path):
 entries=list(cases(path))
 freq=collections.Counter(k for c in entries for k in c['tiles'])
 # Two raster palettes, no reliable distinct marker for a starting king.
 # The automatically reconstructed starting positions use men; check exceptions at source.
 style={}
 for i,(k,count) in enumerate(freq.most_common()):
  yellow=sum(k[j]>k[j+2]+40 for j in range(0,len(k),3))
  style[k]=(None,False) if i in (0,9) else ('W' if yellow else 'B',False)
 for c in entries:
  c['fen']=fen_for(c.pop('tiles'),style)
  steps=parse(c['short'])
  try: c['moves'],c['note']=replay(c['fen'],steps)
  except (ValueError,TypeError,IndexError) as err:c['moves'],c['note']=[],'Relecture à contrôler'
  c['partial']=bool(c['moves']) and (len(steps[::2])!=1+c['short'].split('+')[0].count(','))
  if c['partial'] and not c['note']:c['note']='Rejeu partiel : suite non transcrite'
  c['id']=f"d{c['theme']}-{c['ordinal']}"
 return entries
if __name__=='__main__':
 entries=build(sys.argv[1])
 out=dict(version=1,edition='Doubovy 2019',examples=entries)
 with open(sys.argv[2],'w',encoding='utf-8') as f:json.dump(out,f,ensure_ascii=False,separators=(',',':'))
 print(len(entries),collections.Counter(x['note'] for x in entries))

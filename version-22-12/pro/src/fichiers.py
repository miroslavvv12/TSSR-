# ---------- écriture des fichiers à part (dernière étape) ----------
import json
_F={}
for n,t in MODS.items(): _F[n]='js/%s-%s.js'%(n,hashlib.sha256(t.encode()).hexdigest()[:8])
_m=R('js/porte.js')+R('js/mod.js').replace('__FICHIERS__','{'+','.join(f"{n}:'{f}'" for n,f in _F.items())+'}')
r("</script>\n<script>\n/* Téléchargements : dans Claude","\n{const l=document.getElementById('polices'),f=()=>{l.media='all'};if(l.sheet)f();else l.onload=f}\n"+_m+"</script>\n<script>\n/* Téléchargements : dans Claude")
os.makedirs(D+'/js',exist_ok=True)
for n,t in MODS.items(): open(D+'/'+_F[n],'w',encoding='utf-8',newline='').write(t)
open(D+'/actuels.json','w',encoding='utf-8').write(json.dumps(list(_F.values())))
print('fichiers :',{n:len(t)//1000 for n,t in MODS.items()})

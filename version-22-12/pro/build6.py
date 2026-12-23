# new5.html (en ligne) -> new6.html : refonte du cadre, des volets, des pages
import sys,re,os
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D+'/src')
import jetons,coquille
from icones import ico
R=lambda f:open(D+'/src/'+f,encoding='utf-8').read()
s=open(D+'/../refonte/new5.html',encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,n,a[:140]);s=s.replace(a,b)
def rx(p,b,n=None,fl=0):
    global s
    s,k=re.subn(p,b,s,flags=fl);assert (k==n if n is not None else k),(k,n,p[:120])
def bloc(a,b,inc=True):
    """texte entre a (compris) et b (compris si inc)"""
    i=s.index(a);assert s.count(a)==1,a[:80];j=s.index(b,i);return i,j+(len(b) if inc else 0)
def ote(a,b,inc=True,met=''):
    global s
    i,j=bloc(a,b,inc);t=s[i:j];s=s[:i]+met+s[j:];return t

# ---------- feuille de style unique ----------
css='\n'.join([jetons.pose(R('1_socle.css')),R('0_ancien.css'),R('2_composants.css')]+[R(f) for f in ('3_pages.css','4_labs.css','8_cadrelab.css','9_simu.css','6_exos.css','7_memo.css','5_bip.css') if os.path.exists(D+'/src/'+f)])
i=s.index('<style>\n/* Layout : une colonne');j=s.index("<script>\n/* Téléchargements")
assert s[i:j].count('<style>')==s[i:j].count('</style>')>=7
s=s[:i]+'<style>\n'+css+'</style>\n<script>\n'+R('js/tete.js')+'</script>\n'+s[j:]
ote('<style>\n#clib .cl-top','</style>');ote('<style>\n#syncBan{','</style>\n');ote('<style>\n/* ===== PC : lisibilité','</style>')
r('family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600','family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600')

# ---------- cadre ----------
ote('<header><div class="hbar">','<nav class="subtabs" id="subTabs" aria-label="Pages de la rubrique" hidden></nav>\n',met=coquille.haut())
# pages qui ont maintenant leur propre section
bi=ote('  <div class="card bilanv" id="biCard" hidden>','  <div class="card" id="qcmCard">',False)
ex=ote('  <div class="card exam" id="exCard" hidden>','</div></div>\n');oral=ote('  <div class="card oral" id="orCard" hidden>','</div></div>\n');fi=ote('  <div id="fiCard" hidden>','</article></div>\n')
pied=ote('<p class="foot"><span id="autoSyncFoot">','</div></main>',False);assert pied.rstrip().endswith('</div>')
sec='<section id="qzExam" hidden>\n'+ex.replace(' hidden','',1)+'</section>\n\n<section id="qzOral" hidden>\n'+oral.replace(' hidden','',1)+'</section>\n\n<section id="qzFiche" hidden>\n'+fi.replace(' hidden','',1)+'</section>\n\n<section id="qzBilan" hidden>\n'+bi.replace(' hidden','',1)+pied+'</section>\n'
r('</div></main>',sec+coquille.bas())

# ---------- navigation ----------
ote('/* Menu latéral : sur PC il reste ouvert','window.scrollTo({top:0})});\n',met=R('js/cadre.js')+R('js/palette.js'))
exec(R('patchs.py'))
exec(R('patchs2.py'))
exec(R('patchs3.py'))
exec(R('patchs4.py'))
exec(R('patchs5.py'))
exec(R('patchs6.py'))
exec(R('patchs7.py'))
exec(R('patchs8.py'))
exec(R('patchs9.py'))
exec(R('patchs10.py'))
exec(R('patchs11.py'))
exec(R('patchs12.py'))
exec(R('patchs13.py'))
exec(R('fichiers.py'))
open(D+'/new6.html','w',encoding='utf-8',newline='').write(s);print('ok',len(s))

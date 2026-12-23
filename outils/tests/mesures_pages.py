"""Temps pour passer d'une rubrique à l'autre, processeur ralenti 4 fois : du clic à l'image suivante.

    python outils/tests/mesures_pages.py [DOSSIER ...]    (sans dossier : la racine ; avec deux dossiers : comparaison en alternance)

TSSR_CHROME choisit le navigateur (Edge par exemple). Sortie en erreur si la médiane dépasse 100 ms ou une rubrique 300 ms.
"""
import json, os, statistics, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('TSSR_PORT', '9349')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
import cdp
from serveur import allume, eteint
cdp.HERE = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'pages-vitesse')
os.makedirs(cdp.HERE, exist_ok=True)
DOS = [os.path.abspath(x) for x in sys.argv[1:]] or [os.path.dirname(os.path.dirname(ICI))]
CLIC = """(async()=>{Porte.ouvre();const o=[];for(const b of [...document.querySelectorAll('#navPages [data-tab]')]){
 const n=b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:''),t=performance.now();b.click();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 const pret=()=>{const e=[...document.querySelectorAll('.pane .wrap>section')].find(x=>!x.hidden);return e&&!e.classList.contains('charge')};
 for(let i=0;i<400&&!pret();i++)await new Promise(r=>setTimeout(r,5));o.push([n,performance.now()-t]);await new Promise(r=>setTimeout(r,10))}return JSON.stringify(o)})()"""
S = [allume(d, cdp.PORT + 1000 + i) for i, d in enumerate(DOS)]
R = [{} for _ in DOS]
p = cdp.Page(iso=True)
p.k.settimeout(40)
try:
    p.size(1366, 768)
    p.c('Emulation.setCPUThrottlingRate', rate=4)
    for tour in range(2):
        for i in range(len(DOS)):
            p.go('http://localhost:%d/entrainement.html' % (cdp.PORT + 1000 + i))
            p.js(CLIC)  # première visite : charge les modules
            for n, ms in json.loads(p.js(CLIC)):
                R[i].setdefault(n, []).append(ms)
finally:
    for s in S:
        eteint(s)
    p.fin()
    cdp.ferme()
mal = 0
for d, r in zip(DOS, R):
    m = {n: statistics.median(v) for n, v in r.items()}
    lent = sorted(m.items(), key=lambda x: -x[1])
    med = statistics.median(m.values())
    mal = med > 100 or lent[0][1] > 300
    print('%s : médiane %d ms ; les plus lentes : %s' % (os.path.basename(d) or d, med, ', '.join('%s %d' % x for x in lent[:9])))
print('TOUT EST BON' if not mal else 'TROP LENT')
sys.exit(1 if mal else 0)

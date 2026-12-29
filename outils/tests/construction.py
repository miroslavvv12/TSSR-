"""La construction doit s'arrêter quand une donnée est mauvaise : on abîme une copie en mémoire et on vérifie qu'elle le voit.

    python outils/tests/construction.py
"""
import json, os, re, subprocess, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(ICI))
sys.stdout.reconfigure(encoding='utf-8')
import construire as C

vrai = C.lire


def abime(fichier, f):
    def lire(x):
        t = vrai(x)
        return f(t) if x.replace('\\', '/').endswith(fichier) else t
    return lire


def question(f):
    def g(t):
        L = json.loads(t)
        f(L)
        return json.dumps(L, ensure_ascii=False)
    return g


Q, O = 'qcm/vlan.json', 'ouvertes/ouvertes.json'
CAS = [
    ('question sans source', Q, question(lambda L: L[0].update(s=' ')), 'pas de source'),
    ('question ouverte sans source', O, question(lambda L: L[0].update(s='')), 'pas de source'),
    ('question sans le champ source', Q, question(lambda L: L[0].pop('s')), 'champs'),
    ('bonne réponse vide', Q, question(lambda L: L[0]['o'].__setitem__(0, '')), '4 réponses'),
    ('deux réponses identiques', Q, question(lambda L: L[0]['o'].__setitem__(1, L[0]['o'][0])), '4 réponses'),
    ('question en double', Q, question(lambda L: L.append(dict(L[0]))), 'en double'),
    ('bonne réponse reconnaissable à sa longueur', Q, question(lambda L: L[0]['o'].__setitem__(0, L[0]['o'][0] + ', ' + max(L[0]['o'], key=len))), 'nettement plus longue'),
    ('explication « Non. »', Q, question(lambda L: L[0]['x'].__setitem__(1, 'Non.')), 'vide de sens'),
    ('explication « Rien à voir »', Q, question(lambda L: L[0]['x'].__setitem__(1, 'Rien à voir avec le Wi-Fi.')), 'vide de sens'),
    ('bonne réponse la plus longue presque partout', Q, question(lambda L: [x['o'].__setitem__(0, max(x['o'], key=len) + '..') for x in L]), 'est la plus longue dans'),
    ('bonne réponse la plus courte presque partout', Q, question(lambda L: [x['o'].__setitem__(k, x['o'][k] + ' ' + x['o'][0]) for x in L for k in (1, 2, 3)]), 'est la plus courte dans'),
    ('question ouverte sans réponse', O, question(lambda L: L[0].update(r='')), 'pas de réponse'),
    ('identifiant de page en double', 'page/glo.html', lambda t: t + '<p id="home"></p>', 'identifiant en double'),
    ('icône absente', 'page/glo.html', lambda t: t + '<svg><use href="#i-nimporte"/></svg>', 'icône absente'),
    ('bouton vers une page absente', 'page/glo.html', lambda t: t + '<button data-tab="perdue"></button>', 'page du menu absente'),
    ('lien en http', 'page/glo.html', lambda t: t + '<a href="http://exemple.fr/">x</a>', 'lien non sécurisé'),
    ('deux fonctions du même nom', 'js/app/39b-carnet-technique.js', lambda t: t + '\nfunction cmdModeApply(){}\n', 'deux fonctions du même nom'),
    ('moteur qui touche à la page', 'labs/1-linux-systeme.js', lambda t: t + '\ndocument.title="x";', 'moteur qui touche'),
]
mal = 0
_, _, err = C.tout_controler()
print('ok    source actuelle' if not err else 'ÉCHEC source actuelle : %s' % err[:5])
mal += bool(err)
for nom, fichier, f, attendu in CAS:
    C.lire = abime(fichier, f)
    _, _, err = C.tout_controler()
    ok = any(attendu in e for e in err)
    mal += not ok
    print(('ok    ' if ok else 'ÉCHEC ') + nom + ('' if ok else ' : %s' % err[:3]))
# Le dépôt est public : ni profil Chrome des tests, ni chemin d'un dossier personnel de ce PC.
RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
g = lambda *a: subprocess.run(['git', '-C', RACINE, *a], capture_output=True, encoding='utf-8', errors='replace')
suivis = g('ls-files').stdout.splitlines()
perso = [f for f in suivis if re.search(r'(^|/)chr\d+(/|\.pid$)|\.(db|sqlite|log|pid)$', f)]
perso += g('grep', '-lIiE', r'[a-z]:[\\/]+users[\\/]+dimit').stdout.splitlines()
ok = len(suivis) > 50 and not perso
mal += not ok
print('ok    aucun fichier personnel suivi par Git' if ok else 'ÉCHEC fichiers personnels suivis par Git : %d suivis, %s' % (len(suivis), perso[:5]))
# Design : couleurs, tailles de texte et arrondis viennent de 0-jetons.css. Les masques et images intégrées (url, mask) sont à part.
durs = []
for f in sorted(os.listdir(os.path.join(RACINE, 'source', 'css'))):
    if f.startswith('0-'):
        continue
    with open(os.path.join(RACINE, 'source', 'css', f), encoding='utf-8') as h:
        for i, l in enumerate(h, 1):
            l = re.sub(r'url\([^)]*\)|mask[^;}]*', '', l)
            for m in re.finditer(r':[^;{}]*?(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\()[^;{}]*[;}]|font-size:\d[\d.]*px|border-radius:[^;}]*\b(?:[4-9]|\d\d+)px', l):
                durs.append('%s:%d %s' % (f, i, m.group(0)[:50]))
mal += bool(durs)
print('ok    styles : aucune couleur, taille ou arrondi en dur' if not durs else 'ÉCHEC %d valeurs en dur : %s' % (len(durs), durs[:12]))
# Une icône demandée par le programme doit exister : sinon, un trou à l'écran, sans message.
html, js = [], []
for d, _, L in os.walk(os.path.join(RACINE, 'source')):
    for f in L:
        if f.endswith(('.html', '.js')):
            with open(os.path.join(d, f), encoding='utf-8') as h:
                (html if f.endswith('.html') else js).append((f, h.read()))
ICO = {i for _, t in html for i in re.findall(r'id="i-([a-z0-9-]+)"', t)}
trous = sorted({'%s : %s' % (f, a or b) for f, t in js for a, b in re.findall(r"svgI\('([a-z0-9-]+)'\)|(?<![\w.])ic:\s*'([a-z0-9-]+)'", t) if (a or b) not in ICO})
ok = len(ICO) > 50 and not trous
mal += not ok
print('ok    chaque icône demandée existe' if ok else 'ÉCHEC icônes absentes : %s' % trous[:8])
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

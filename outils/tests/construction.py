"""La construction doit s'arrêter quand une donnée est mauvaise : on abîme une copie en mémoire et on vérifie qu'elle le voit.

    python outils/tests/construction.py
"""
import json, os, sys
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
    ('question ouverte sans réponse', O, question(lambda L: L[0].update(r='')), 'pas de réponse'),
    ('identifiant de page en double', 'page/glo.html', lambda t: t + '<p id="home"></p>', 'identifiant en double'),
    ('icône absente', 'page/glo.html', lambda t: t + '<svg><use href="#i-nimporte"/></svg>', 'icône absente'),
    ('bouton vers une page absente', 'page/glo.html', lambda t: t + '<button data-tab="perdue"></button>', 'page du menu absente'),
    ('lien en http', 'page/glo.html', lambda t: t + '<a href="http://exemple.fr/">x</a>', 'lien non sécurisé'),
    ('moteur qui touche à la page', 'labs/1-linux-moteur.js', lambda t: t + '\ndocument.title="x";', 'moteur qui touche'),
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
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

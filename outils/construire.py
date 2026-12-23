"""Construit l'appli à partir de source/ (seule source).

    python outils/construire.py                 construit entrainement.html, js/ et sw.js à la racine
    python outils/construire.py --sortie DIR    construit ailleurs (pour comparer ou tester)

source/ordre.txt   : fichiers de la page, dans l'ordre ; une ligne <script>, </script>, <style> ou </style> est écrite telle quelle.
source/modules.json: fichiers chargés à la demande (js/<nom>-<empreinte>.js).
source/donnees/    : questions et fiches, contrôlées ici. La construction s'arrête à la première erreur.
"""
import argparse, glob, hashlib, json, os, re, shutil, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(RACINE, 'source')


def lire(f):
    with open(f, encoding='utf-8', newline='') as h:
        return h.read().replace('\r\n', '\n')


def ecrire(f, t):
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    with open(f, 'w', encoding='utf-8', newline='') as h:
        h.write(t)


CHAMPS = {'qcm': ({'t', 's', 'q', 'o', 'e', 'x', 'n'}, {'vf'}),
          'ouvertes': ({'t', 's', 'q', 'r', 'p', 'n'}, {'vf'}),
          'fiches': ({'t', 'src', 'intro', 'blocs', 'pieges'}, set())}


def charger(genre):
    obligatoires, facultatifs = CHAMPS[genre]
    L = []
    for f in sorted(glob.glob(os.path.join(SRC, 'donnees', genre, '*.json'))):
        for x in json.loads(lire(f)):
            x['_f'] = os.path.basename(f)
            L.append(x)
    err, vus = [], {}
    for x in L:
        f = x.pop('_f')
        nom = '%s/%s : %s' % (genre, f, x.get('q') or x.get('t'))
        c = set(x)
        if not (obligatoires <= c <= obligatoires | facultatifs):
            err.append(nom + ' : champs ' + str(sorted(c ^ obligatoires)))
            continue
        if not str(x.get('s', x.get('src')) or '').strip():
            err.append(nom + ' : pas de source')
        cle = x['t'] if genre == 'fiches' else x['t'] + '|' + x['q']
        if cle in vus:
            err.append(nom + ' : en double avec ' + vus[cle])
        vus[cle] = f
        if genre != 'fiches' and x['n'] not in range(6):
            err.append(nom + ' : niveau')
        if genre == 'qcm':
            if len(x['o']) != 4 or not all(str(o).strip() for o in x['o']) or len(set(x['o'])) != 4:
                err.append(nom + ' : il faut 4 réponses différentes et non vides')
            if len(x['x']) != 3 or not x['e'].strip():
                err.append(nom + ' : explications')
        if genre == 'ouvertes' and not (x['p'] and all(len(p) == 2 and p[1] for p in x['p'])):
            err.append(nom + ' : points attendus')
    return L, err


def compact(d):
    return json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def assembler(donnees):
    """Renvoie (page, {nom de fichier: code}) ; donnees = {'qcm':…, 'ouvertes':…, 'fiches':…}"""
    mods = {}
    for n, L in json.loads(lire(os.path.join(SRC, 'modules.json'))).items():
        code = ''.join(lire(os.path.join(SRC, f)) for f in L)
        mods[n] = ('js/%s-%s.js' % (n, hashlib.sha256(code.encode()).hexdigest()[:8]), code)
    page = []
    for l in lire(os.path.join(SRC, 'ordre.txt')).split('\n'):
        l = l.strip()
        if l and not l.startswith('#'):
            page.append(l + '\n' if l.startswith('<') else lire(os.path.join(SRC, l)))
    page = ''.join(page)
    jetons = {'modules': '{' + ','.join("%s:'%s'" % (n, f) for n, (f, _) in mods.items()) + '}'}
    jetons.update({k: compact(v) for k, v in donnees.items()})
    for k, v in jetons.items():
        assert page.count('{{%s}}' % k) == 1, 'jeton ' + k
        page = page.replace('{{%s}}' % k, v)
    return page, dict(mods.values())


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser()
    a.add_argument('--sortie', default=RACINE)
    a = a.parse_args()
    donnees, err = {}, []
    for g in CHAMPS:
        donnees[g], e = charger(g)
        err += e
    themes = {x['t'] for x in donnees['qcm']}
    err += ['fiche sans question : ' + x['t'] for x in donnees['fiches'] if x['t'] not in themes]
    if err:
        sys.exit('CONSTRUCTION ARRÊTÉE, %d erreur(s)\n' % len(err) + '\n'.join(err[:40]))
    page, js = assembler(donnees)
    ecrire(os.path.join(a.sortie, 'entrainement.html'), page)
    shutil.rmtree(os.path.join(a.sortie, 'js'), ignore_errors=True)
    for f, code in js.items():
        ecrire(os.path.join(a.sortie, f), code)
    print({k: len(v) for k, v in donnees.items()}, len(js), 'modules ; page', len(page.encode()) // 1024, 'ko')

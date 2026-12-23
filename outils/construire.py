"""Construit l'appli à partir de source/ (seule source).

    python outils/construire.py                 construit entrainement.html, js/, sw-appli.js et sw.js à la racine
    python outils/construire.py --sortie DIR    construit ailleurs (pour comparer ou tester)

source/ordre.txt   : fichiers de la page, dans l'ordre ; une ligne <script>, </script>, <style> ou </style> est écrite telle quelle.
source/modules.json: fichiers chargés à la demande (js/<nom>-<empreinte>.js).
source/version.txt : numéro affiché dans l'appli ; à augmenter à chaque publication.
source/moteurs.json: moteurs des simulateurs, qui ne doivent jamais toucher à la page.
source/donnees/    : questions et fiches, contrôlées ici. La construction s'arrête à la première erreur.
"""
import argparse, base64, glob, hashlib, json, os, re, shutil, sys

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
        if genre == 'ouvertes' and not x['r'].strip():
            err.append(nom + ' : pas de réponse')
        if genre == 'ouvertes' and not (x['p'] and all(len(p) == 2 and p[1] for p in x['p'])):
            err.append(nom + ' : points attendus')
    return L, err


def controler_page(page, js):
    """Ce qui casserait l'appli sans que rien ne le dise : identifiant en double, bouton ou icône vers rien, moteur qui touche à la page, lien non sécurisé."""
    err = []
    html = re.sub(r'<(script|style)\b.*?</\1>', '', page, flags=re.S)
    ids = re.findall(r'\sid="([^"]+)"', html)
    err += ['identifiant en double dans la page : ' + i for i in sorted({i for i in ids if ids.count(i) > 1})]
    ids = set(ids)
    tout = page + ''.join(js.values())
    err += ['icône absente : ' + i for i in sorted(set(re.findall(r'href="#(i-[\w-]+)"', tout)) - ids)]
    err += ['page du menu absente : ' + i for i in sorted(set(re.findall(r'data-tab="([\w-]+)"', html)) - ids)]
    err += ['étiquette sans champ : ' + i for i in sorted(set(re.findall(r'<label[^>]*\sfor="([^"]+)"', html)) - ids)]
    # Les adresses en http:// sont celles des exercices, jamais des liens à ouvrir
    err += ['lien non sécurisé : ' + i for i in sorted(set(re.findall(r'href=\\?["\'](http://[^"\'\\]+)', tout)))]
    for f in json.loads(lire(os.path.join(SRC, 'moteurs.json'))):
        code = re.sub(r'/\*[\s\S]*?\*/|^\s*//.*$', '', lire(os.path.join(SRC, f)), flags=re.M)
        for m in sorted(set(re.findall(r'\b(?:document\.\w+|window\.\w+|localStorage|LabUI)\b', code))):
            err.append('moteur qui touche à la page : %s utilise %s' % (f, m))
    return err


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
    js = dict(mods.values())
    version = lire(os.path.join(SRC, 'version.txt')).strip()
    empreinte = hashlib.sha256((page + ''.join(js.values())).encode()).hexdigest()[:8]
    for k, v in (('version', version), ('empreinte', empreinte)):
        assert page.count('{{%s}}' % k) == 1, 'jeton ' + k
        page = page.replace('{{%s}}' % k, v)
    return page, js, version, empreinte


# Sites que l'appli peut joindre : seulement pour télécharger la voix de Bip, et seulement si on le demande.
VOIX = 'https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co'


def proteger(page):
    """Ajoute la politique de sécurité (CSP) : le navigateur n'exécute que les scripts de l'appli, reconnus par leur empreinte.
    Un texte collé ou importé qui contiendrait du code ne peut donc pas s'exécuter, même s'il était mal échappé."""
    page = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', '', page)
    ici = ' '.join(sorted({"'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() for s in re.findall(r'<script>(.*?)</script>', page, re.S)}))
    regles = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval' blob: " + ici, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
              "connect-src 'self' blob: " + VOIX, "worker-src 'self' blob:", "media-src 'self' blob:", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'"]
    a = '<meta charset="utf-8">\n'
    assert page.count(a) == 1
    return page.replace(a, a + '<meta http-equiv="Content-Security-Policy" content="%s">\n' % '; '.join(regles))


# Fichiers de l'appli qui ne sont pas construits
FIXES = ['manifest-entrainement.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']
# Site de cours (à part) : sw.js le garde hors ligne. On ne fait que recalculer sa liste, sans toucher à ses fichiers.
COURS = ['./', 'index.html', 'manifest.webmanifest', 'keys.json', 'content.enc', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png']


def octets(f):
    with open(f, 'rb') as h:
        return h.read()


def sw_cours():
    """sw.js : même fonctionnement qu'avant, sans les fichiers de l'appli, et sans effacer leur réserve (tssr-appli-…)."""
    ver = {f: hashlib.sha1(octets(os.path.join(RACINE, 'index.html' if f == './' else f))).hexdigest()[:12] for f in COURS}
    code = lire(os.path.join(SRC, 'js', 'hors-ligne', 'sw-cours.js'))
    return (code.replace('{{cache}}', hashlib.sha1(json.dumps(ver).encode()).hexdigest()[:10])
            .replace('{{fichiers}}', json.dumps(COURS)).replace('{{versions}}', json.dumps(ver)))


def tout_controler():
    """Renvoie (données, page construite ou None, erreurs)."""
    donnees, err = {}, []
    for g in CHAMPS:
        donnees[g], e = charger(g)
        err += e
    themes = {x['t'] for x in donnees['qcm']}
    err += ['fiche sans question : ' + x['t'] for x in donnees['fiches'] if x['t'] not in themes]
    if err:
        return donnees, None, err
    r = assembler(donnees)
    return donnees, r, controler_page(r[0], r[1])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser()
    a.add_argument('--sortie', default=RACINE)
    a.add_argument('--apercu', action='store_true', help='pour un aperçu dans Claude, qui ajoute ses propres scripts : sans politique de sécurité')
    a = a.parse_args()
    donnees, r, err = tout_controler()
    if err:
        sys.exit('CONSTRUCTION ARRÊTÉE, %d erreur(s)\n' % len(err) + '\n'.join(err[:40]))
    page, js, version, empreinte = r
    if not a.apercu:
        page = proteger(page)
    ecrire(os.path.join(a.sortie, 'entrainement.html'), page)
    shutil.rmtree(os.path.join(a.sortie, 'js'), ignore_errors=True)
    for f, code in js.items():
        ecrire(os.path.join(a.sortie, f), code)
    ailleurs = os.path.abspath(a.sortie) != RACINE
    sommes = {'entrainement.html': page.encode(), **{f: c.encode() for f, c in js.items()}}
    for f in FIXES:
        sommes[f] = octets(os.path.join(RACINE, f))
        if ailleurs:
            os.makedirs(os.path.dirname(os.path.join(a.sortie, f)) or '.', exist_ok=True)
            shutil.copyfile(os.path.join(RACINE, f), os.path.join(a.sortie, f))
    contenu = {'version': version, 'empreinte': empreinte, 'fichiers': {f: hashlib.sha256(b).hexdigest() for f, b in sommes.items()}}
    ecrire(os.path.join(a.sortie, 'sw-appli.js'), lire(os.path.join(SRC, 'js', 'hors-ligne', 'sw-appli.js')).replace('{{contenu}}', json.dumps(contenu)))
    ecrire(os.path.join(a.sortie, 'sw.js'), sw_cours())
    print('version', version, empreinte, {k: len(v) for k, v in donnees.items()}, len(js), 'modules ; page', len(page.encode()) // 1024, 'ko')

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


CHAMPS = {'qcm': ({'t', 's', 'q', 'o', 'e', 'x', 'n'}, {'vf', 'k'}),
          'ouvertes': ({'t', 's', 'q', 'r', 'p', 'n'}, {'vf', 'k'}),
          'fiches': ({'t', 'src', 'intro', 'blocs', 'pieges'}, set())}


# Un QCM ne se devine pas à sa forme, et chaque mauvaise réponse a sa raison.
VIDE = re.compile(r"^(non|oui|faux|c'est faux|rien à voir.*|ça n'a pas de sens|ce n'est pas (ça|le cas)|pas la majorité"
                  r"|ce n'est pas (le but|la question|la raison|le problème|le bon développé|un sigle du cours|la définition du cours)"
                  r"|(ça|elle|il) n'existe pas)[ .]*$", re.I)


def forme(x):
    """Ce qui trahit la bonne réponse dans une question."""
    bonne, autres = len(x['o'][0]), [len(o) for o in x['o'][1:]]
    err = []
    if bonne >= max(autres) * 1.25 and bonne - max(autres) >= 8:
        err.append('la bonne réponse se devine : elle est nettement plus longue que les autres')
    err += ['explication vide de sens : « %s »' % r for r in x['x'] if len(r.strip()) < 10 or VIDE.match(r.strip())]
    return err


def forme_du_theme(f, L):
    """Dans un fichier, la bonne réponse ne doit pas être trop souvent la plus longue, ni la plus courte."""
    if len(L) < 10:
        return []
    n = {'longue': sum(len(x['o'][0]) > max(map(len, x['o'][1:])) for x in L),
         'courte': sum(len(x['o'][0]) < min(map(len, x['o'][1:])) for x in L)}
    return ['qcm/%s : la bonne réponse est la plus %s dans %d questions sur %d (40 %% au plus)' % (f, k, v, len(L))
            for k, v in n.items() if v > .4 * len(L)]


def charger(genre):
    obligatoires, facultatifs = CHAMPS[genre]
    L = []
    for f in sorted(glob.glob(os.path.join(SRC, 'donnees', genre, '*.json'))):
        for x in json.loads(lire(f)):
            x['_f'] = os.path.basename(f)
            L.append(x)
    err, vus, par_fichier = [], {}, {}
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
            else:
                err += [nom + ' : ' + e for e in forme(x)]
                par_fichier.setdefault(f, []).append(x)
        if genre == 'ouvertes' and not x['r'].strip():
            err.append(nom + ' : pas de réponse')
        if genre == 'ouvertes' and not (x['p'] and all(len(p) == 2 and p[1] for p in x['p'])):
            err.append(nom + ' : points attendus')
    for f in sorted(par_fichier):
        err += forme_du_theme(f, par_fichier[f])
    return L, err


def charger_competences(donnees):
    """Le référentiel : savoir-faire, prérequis, et ce que chaque activité prouve. Tout doit se répondre."""
    R = json.loads(lire(os.path.join(SRC, 'donnees', 'competences.json')))
    ids = [s['id'] for s in R['savoirs']]
    pre = {s['id']: s['pre'] for s in R['savoirs']}
    err = ['savoir-faire en double : ' + i for i in sorted({i for i in ids if ids.count(i) > 1})]
    for s in R['savoirs']:
        if set(s) != {'id', 'n', 'c', 'pre'} or not s['n'] or not s['c'] or not all(c in range(10) for c in s['c']):
            err.append('savoir-faire mal rempli : ' + s['id'])
        err += ['prérequis inconnu : %s demande %s' % (s['id'], p) for p in s['pre'] if p not in pre]
    if err:
        return R, err

    def anciens(i, chemin):
        if i in chemin:
            raise ValueError(' > '.join(chemin + (i,)))
        return {i}.union(*[anciens(p, chemin + (i,)) for p in pre[i]])
    for i in ids:
        try:
            loin = [p for p in pre[i] if any(p in anciens(q, ()) for q in pre[i] if q != p)]
            err += ['prérequis inutile, déjà demandé par un autre : %s demande %s' % (i, p) for p in loin]
        except ValueError as e:
            err.append('prérequis en boucle : ' + str(e))
            break
    themes = {x['t'] for x in donnees['qcm'] + donnees['ouvertes']}
    err += ['thème sans savoir-faire : ' + t for t in sorted(themes - set(R['themes']))]
    err += ['thème inconnu : ' + t for t in sorted(set(R['themes']) - themes)]
    cites = {k: 'thème ' + t for t, k in R['themes'].items()}
    for g in ('qcm', 'ouvertes'):
        cites.update({x['k']: 'question ' + x['q'] for x in donnees[g] if 'k' in x})
        err += ['savoir-faire répété, c\'est déjà celui du thème : ' + x['q'] for x in donnees[g] if x.get('k') == R['themes'].get(x['t'])]
    for g, A in R['activites'].items():
        if g not in R['genres']:
            err.append('genre inconnu : ' + g)
        for i, L in A.items():
            if not L or len(set(L)) != len(L):
                err.append('activité %s:%s : savoir-faire vides ou en double' % (g, i))
            cites.update({k: '%s:%s' % (g, i) for k in L})
    err += ['savoir-faire inconnu « %s », cité par %s' % (k, v) for k, v in cites.items() if k not in pre]
    err += ['savoir-faire que rien ne prouve : ' + i for i in ids if i not in cites]
    err += ['activité inconnue : ' + k for k in list(R['plafonds']) + R['jamais'] if k.split(':', 1)[1] not in R['activites'].get(k.split(':')[0], {})]
    for k, t in R['objectifs'].items():
        g, i = k.split(':', 1)
        if i not in R['activites'].get(g, {}):
            err.append('objectifs d\'une activité inconnue : ' + k)
        err += ['objectif de %s : savoir-faire inconnu « %s »' % (k, x) for x in t.split(' ') if x != '-' and x not in pre]
    err += ['série inconnue : ' + k for k in R['series'] if k not in R['genres'] and k.split(':', 1)[-1] not in R['activites'].get(k.split(':')[0], {})]
    err += ['à la fois déclarée et sans savoir-faire : ' + k for k in R['sans'] if k.split(':')[1] in R['activites'].get(k.split(':')[0], {})]
    err += ['activité retirée mal déclarée : ' + k for k, (n, L) in R['retires'].items() if not n or not L or k.split(':', 1)[1] in R['activites'].get(k.split(':')[0], {}) or any(x not in pre for x in L)]
    return R, err


def controler_page(page, js):
    """Ce qui casserait l'appli sans que rien ne le dise : identifiant en double, bouton ou icône vers rien, moteur qui touche à la page, lien non sécurisé."""
    err = []
    html = re.sub(r'<(script|style)\b.*?</\1>', '', page, flags=re.S)
    ids = re.findall(r'\sid="([^"]+)"', html)
    err += ['identifiant en double dans la page : ' + i for i in sorted({i for i in ids if ids.count(i) > 1})]
    err += fonctions_en_double()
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


def fonctions_en_double():
    """Les fichiers de js/app partagent les mêmes noms : une seconde fonction du même nom remplace la première partout, sans erreur. Celles rangées dans un bloc « X = (() => {…})() » sont à part."""
    ou, err = {}, []
    for f in sorted(x for x in lire(os.path.join(SRC, 'ordre.txt')).split() if x.startswith('js/app/')):
        t = re.sub(r'^(?:const|let|var) \w+=\(\(\)=>\{.*?\}\)\(\);?', '', lire(os.path.join(SRC, f)), flags=re.M | re.S)
        for n in re.findall(r'^(?:async )?function (\w+)', t, re.M):
            if n in ou:
                err.append('deux fonctions du même nom : %s (%s et %s)' % (n, ou[n], f))
            ou[n] = f
    return err


def tout_controler():
    """Renvoie (données, page construite ou None, erreurs)."""
    donnees, err = {}, []
    for g in CHAMPS:
        donnees[g], e = charger(g)
        err += e
    themes = {x['t'] for x in donnees['qcm']}
    err += ['fiche sans question : ' + x['t'] for x in donnees['fiches'] if x['t'] not in themes]
    if not err:
        donnees['competences'], err = charger_competences(donnees)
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

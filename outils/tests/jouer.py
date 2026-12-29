"""Construit l'appli dans un dossier temporaire et la teste dans un Chrome sans fenêtre (ni Node ni module à installer).

    python outils/tests/jouer.py            tout, en parallèle (un Chrome par série), environ une minute
    python outils/tests/jouer.py pages      une seule série (voir SERIES)

Les fichiers test_*.js sont écrits pour Node : ici, un faux « require » leur donne les moteurs déjà chargés dans la page.
"""
import concurrent.futures, json, os, re, subprocess, sys, tempfile, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

SERIES = ['pages', 'simulateurs', 'moteurs', 'construction', 'securite', 'accessibilite', 'sauvegarde', 'dossier', 'hors_ligne', 'ecrans', 'colonnes', 'colonnes_labs', 'clavier', 'deux_fenetres', 'linux_page', 'linux_complets', 'bash_vrai', 'vim_vrai', 'ps_vrai', 'ps_page', 'reseau_page', 'droits_page', 'gpo_page', 'exploit_page', 'pannes_page', 'parefeu_page', 'comptes_page', 'messagerie_page', 'entreprise_page', 'sujets_page', 'matinee_page', 'technicien_page', 'administrateur_page', 'brouillon_page', 'virtu_page', 'competences_page', 'preuves_page', 'cause_page', 'seance_page', 'positionnement_page', 'simule_page', 'comparer_page', 'inspecteur_page', 'switch_page', 'admin_page', 'ipv6_page', 'vpn_page', 'pannes_reseau_page', 'routes_page', 'mes_tp_page', 'cibles_page', 'filet_page', 'notes_page', 'niveau_page', 'assistant_page']
SEULS = ('moteurs', 'construction', 'hors_ligne', 'bash_vrai', 'vim_vrai', 'ps_vrai')  # n'ont pas besoin de la page de test
quoi = sys.argv[1] if len(sys.argv) > 1 else None
base = os.path.join(tempfile.gettempdir(), 'tssr-essai')
if not quoi:
    # Quelques séries à la fois, pour ne pas surcharger le PC ; les plus longues d'abord. « moteurs » calcule beaucoup.
    A_LA_FOIS = int(os.environ.get('TSSR_A_LA_FOIS') or max(2, min(4, (os.cpu_count() or 4) // 2)))
    ORDRE = ['hors_ligne', 'securite', 'accessibilite', 'pages', 'moteurs', 'simulateurs', 'sauvegarde', 'dossier', 'ecrans', 'colonnes', 'colonnes_labs', 'clavier', 'deux_fenetres', 'linux_page', 'linux_complets', 'bash_vrai', 'vim_vrai', 'ps_vrai', 'ps_page', 'reseau_page', 'droits_page', 'gpo_page', 'exploit_page', 'pannes_page', 'parefeu_page', 'comptes_page', 'messagerie_page', 'entreprise_page', 'sujets_page', 'matinee_page', 'technicien_page', 'administrateur_page', 'brouillon_page', 'virtu_page', 'competences_page', 'preuves_page', 'cause_page', 'seance_page', 'positionnement_page', 'simule_page', 'comparer_page', 'inspecteur_page', 'switch_page', 'admin_page', 'ipv6_page', 'vpn_page', 'pannes_reseau_page', 'routes_page', 'mes_tp_page', 'cibles_page', 'filet_page', 'notes_page', 'niveau_page', 'assistant_page', 'construction']
    assert sorted(ORDRE) == sorted(SERIES)

    def lance(s):
        t = time.time()
        r = subprocess.run([sys.executable, os.path.abspath(__file__), s], env={**os.environ, 'TSSR_PORT': str(9360 + SERIES.index(s)), 'PYTHONUTF8': '1'},
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8')
        return s, r.returncode, r.stdout, time.time() - t
    with concurrent.futures.ThreadPoolExecutor(A_LA_FOIS) as ex:
        R = list(ex.map(lance, ORDRE))
    for s, code, txt, t in R:
        print('====== %s (%d s)' % (s, t))
        print(txt)
        if code and os.environ.get('GITHUB_ACTIONS'):   # la cause s'affiche sur la page du test, sans ouvrir le journal
            utile = '\n'.join(x for x in txt.splitlines() if not x.startswith('ok '))[-3000:]
            print('::error title=%s::%s' % (s, utile.replace('%', '%25').replace('\n', '%0A')))
    mal = [s for s, code, _, _ in R if code]
    print('ÉCHEC : ' + ', '.join(mal) if mal else 'TOUT EST BON')
    sys.exit(1 if mal else 0)
assert quoi in SERIES, SERIES
if quoi in SEULS:
    sys.exit(subprocess.run([sys.executable, os.path.join(ICI, quoi + '.py')]).returncode)

d = os.path.join(base, quoi).replace('\\', '/')
cdp.HERE = d
os.makedirs(d, exist_ok=True)
subprocess.run([sys.executable, os.path.join(ICI, '..', 'construire.py'), '--sortie', d], check=True, stdout=subprocess.DEVNULL)
subprocess.run([sys.executable, os.path.join(ICI, 'page_de_test.py'), d], check=True)
if quoi in ('sauvegarde', 'dossier', 'securite', 'accessibilite', 'ecrans', 'colonnes', 'colonnes_labs', 'clavier', 'deux_fenetres', 'linux_page', 'linux_complets', 'ps_page', 'reseau_page', 'droits_page', 'gpo_page', 'exploit_page', 'pannes_page', 'parefeu_page', 'comptes_page', 'messagerie_page', 'entreprise_page', 'sujets_page', 'matinee_page', 'technicien_page', 'administrateur_page', 'brouillon_page', 'virtu_page', 'competences_page', 'preuves_page', 'cause_page', 'seance_page', 'positionnement_page', 'simule_page', 'comparer_page', 'inspecteur_page', 'switch_page', 'admin_page', 'ipv6_page', 'vpn_page', 'pannes_reseau_page', 'routes_page', 'mes_tp_page', 'cibles_page', 'filet_page', 'notes_page', 'niveau_page', 'assistant_page'):
    sys.exit(subprocess.run([sys.executable, os.path.join(ICI, quoi + '.py'), d]).returncode)

FAUX = open(os.path.join(ICI, 'faux_node.js'), encoding='utf-8').read()
echecs = 0
p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    for l, h in ((1366, 768), (1920, 1080), (683, 384)) if quoi == 'pages' else ():  # 683 = 1366 zoomé à 200 %
        p.size(l, h)
        r = json.loads(p.js("""(async()=>{const o=[];for(const b of [...document.querySelectorAll('#navPages [data-tab]')]){b.click();await new Promise(r=>setTimeout(r,80));
          const s=[...document.querySelectorAll('.pane .wrap>section')].find(x=>!x.hidden);o.push([b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:''),document.scrollingElement.scrollWidth-innerWidth,s?s.innerText.trim().length:0])}return JSON.stringify(o)})()"""))
        mal = [x for x in r if x[1] > 0 or x[2] < 20]
        er = p.js('__er.join(" / ")') or p.errs()
        echecs += len(mal) + bool(er)
        print('%d de large : %d pages, débordent ou vides : %s, erreurs : %s' % (l, len(r), mal or 'aucune', er or 'aucune'))
    if quoi == 'pages':
        p.size(1366, 768)
        n, mal = json.loads(p.js('__T(%s)' % json.dumps(open(os.path.join(ICI, 'donnees.js'), encoding='utf-8').read())))
        echecs += len(mal)
        print('%d contrôles sur les données, problèmes : %s' % (n, mal[:20] or 'aucun'))
        n, f, mal = json.loads(p.js(open(os.path.join(ICI, 'schemas.js'), encoding='utf-8').read()))
        echecs += len(mal)
        print('%d schémas de labs Cisco, %d fiches Cisco, problèmes : %s' % (n, f, mal or 'aucun'))
        # Téléphone : la page dit « Conçue pour PC » et rien d'autre
        p.c('Emulation.setDeviceMetricsOverride', width=390, height=844, deviceScaleFactor=3, mobile=True, screenWidth=390, screenHeight=844)
        p.c('Emulation.setTouchEmulationEnabled', enabled=True)
        p.go('file:///' + d + '/entrainement.html')
        r = p.js('document.body.innerText.trim()')
        echecs += r.split('\n')[0] != 'Conçue pour PC' or len(r) > 80
        print('téléphone :', r.replace('\n', ' / ')[:120])
    for f in ('test_atelier.js', 'test_exos.js', 'test_natguide.js', 'test_vmlabs.js') if quoi == 'simulateurs' else ():
        t = open(os.path.join(ICI, f), encoding='utf-8').read()
        r = p.js("(()=>{const o=[];try{(()=>{" + FAUX + "\n" + t + "\n})()}catch(e){o.push('ÉCHEC '+e.stack)}return o.join('\\n')})()")
        n = len(re.findall('^ÉCHEC', r, re.M))
        echecs += n
        print('--', f, ':', 'ok' if not n else '%d échec(s)' % n)
        print(r[:3000])
finally:
    cdp.ferme()
print('TOUT EST BON' if not echecs else '%d ÉCHEC(S)' % echecs)
sys.exit(1 if echecs else 0)

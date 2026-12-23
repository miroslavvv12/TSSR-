"""Construit l'appli dans un dossier temporaire et la teste dans un Chrome sans fenêtre (ni Node ni module à installer).

    python outils/tests/jouer.py            tout, en parallèle (un Chrome par série), environ une minute
    python outils/tests/jouer.py pages      une seule série : pages, simulateurs, sauvegarde ou hors_ligne

Les fichiers test_*.js sont écrits pour Node : ici, un faux « require » leur donne les moteurs déjà chargés dans la page.
"""
import json, os, re, subprocess, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

SERIES = ['pages', 'simulateurs', 'sauvegarde', 'hors_ligne']
quoi = sys.argv[1] if len(sys.argv) > 1 else None
base = os.path.join(tempfile.gettempdir(), 'tssr-essai')
if not quoi:
    L = [(s, subprocess.Popen([sys.executable, os.path.abspath(__file__), s], env={**os.environ, 'TSSR_PORT': str(9360 + i), 'PYTHONUTF8': '1'},
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8')) for i, s in enumerate(SERIES)]
    mal = []
    for s, pr in L:
        print('======', s)
        print(pr.communicate()[0])
        if pr.returncode: mal.append(s)
    print('ÉCHEC : ' + ', '.join(mal) if mal else 'TOUT EST BON')
    sys.exit(1 if mal else 0)
assert quoi in SERIES, SERIES
if quoi == 'hors_ligne':
    sys.exit(subprocess.run([sys.executable, os.path.join(ICI, 'hors_ligne.py')]).returncode)

d = os.path.join(base, quoi).replace('\\', '/')
cdp.HERE = d
os.makedirs(d, exist_ok=True)
subprocess.run([sys.executable, os.path.join(ICI, '..', 'construire.py'), '--sortie', d], check=True, stdout=subprocess.DEVNULL)
subprocess.run([sys.executable, os.path.join(ICI, 'page_de_test.py'), d], check=True)
if quoi == 'sauvegarde':
    sys.exit(subprocess.run([sys.executable, os.path.join(ICI, 'sauvegarde.py'), d]).returncode)

FAUX = """const S0=Object.assign(Object.create(CiscoSim),{LABS:CiscoLabs.LABS,Labs:CiscoLabs});
const global={},__dirname='',module={},process={argv:[],exit(){},set exitCode(v){}},console={log:(...a)=>o.push(a.join(' '))};
const require=f=>f==='path'?{join:(...a)=>a.join('/')}:/cisco_sim/.test(f)?S0:/vmlabs/.test(f)?__T('({VMLABS,VM_ERR})'):{};"""
echecs = 0
p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens']).then(()=>1)")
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
    for f in ('test_cisco.js', 'test_cisco_commandes.js', 'test_atelier.js', 'test_exos.js', 'test_natguide.js', 'test_vmlabs.js') if quoi == 'simulateurs' else ():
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

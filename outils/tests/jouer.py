"""Construit l'appli dans un dossier temporaire et la teste dans un Chrome sans fenêtre (ni Node ni module à installer).

    python outils/tests/jouer.py            pages (1366 et 1920 de large) + simulateur Cisco + NAT / PAT + labs sur VM

Les fichiers test_*.js sont écrits pour Node : ici, un faux « require » leur donne les moteurs déjà chargés dans la page.
"""
import json, os, re, subprocess, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

d = os.path.join(tempfile.gettempdir(), 'tssr-essai').replace('\\', '/')
cdp.HERE = d
os.makedirs(d, exist_ok=True)
subprocess.run([sys.executable, os.path.join(ICI, '..', 'construire.py'), '--sortie', d], check=True)
subprocess.run([sys.executable, os.path.join(ICI, 'page_de_test.py'), d], check=True)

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
    for l, h in ((1366, 768), (1920, 1080)):
        p.size(l, h)
        r = json.loads(p.js("""(async()=>{const o=[];for(const b of [...document.querySelectorAll('#navPages [data-tab]')]){b.click();await new Promise(r=>setTimeout(r,80));
          const s=[...document.querySelectorAll('.pane .wrap>section')].find(x=>!x.hidden);o.push([b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:''),document.scrollingElement.scrollWidth-innerWidth,s?s.innerText.trim().length:0])}return JSON.stringify(o)})()"""))
        mal = [x for x in r if x[1] > 0 or x[2] < 20]
        er = p.js('__er.join(" / ")') or p.errs()
        echecs += len(mal) + bool(er)
        print('%d de large : %d pages, débordent ou vides : %s, erreurs : %s' % (l, len(r), mal or 'aucune', er or 'aucune'))
    for f in ('test_cisco.js', 'test_natguide.js', 'test_vmlabs.js'):
        t = open(os.path.join(ICI, f), encoding='utf-8').read()
        r = p.js("(()=>{const o=[];try{(()=>{" + FAUX + "\n" + t + "\n})()}catch(e){o.push('ÉCHEC '+e.stack)}return o.join('\\n')})()")
        n = len(re.findall('^ÉCHEC', r, re.M))
        echecs += n
        print('--', f, ':', 'ok' if not n else '%d échec(s)' % n)
        print(r[:3000])
finally:
    try:
        cdp._get('/json/close/' + p.id)
    except Exception:
        pass
print('TOUT EST BON' if not echecs else '%d ÉCHEC(S)' % echecs)
sys.exit(1 if echecs else 0)

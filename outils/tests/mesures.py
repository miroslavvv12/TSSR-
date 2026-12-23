"""Mesure l'ouverture de l'appli et le temps de réponse des terminaux.

    python outils/tests/mesures.py [DOSSIER]     DOSSIER : une version construite (sinon on construit)

L'appli est servie depuis la copie locale, comme une fois installée. Le processeur est ralenti 4 fois pour imiter un portable ordinaire.
Médiane de 7 ouvertures. Sortie en erreur si l'accueil dépasse 1 s ou la commande médiane 100 ms. La plus lente est affichée : elle varie avec la charge du PC.
"""
import json, os, statistics, subprocess, sys, tempfile, time
ICI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('TSSR_PORT', '9345')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp
from serveur import allume, eteint

base = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'mesures')
os.makedirs(base, exist_ok=True)
cdp.HERE = base
d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(base, 'site')
if len(sys.argv) < 2:
    subprocess.run([sys.executable, os.path.join(ICI, '..', 'construire.py'), '--sortie', d], check=True, stdout=subprocess.DEVNULL)
port = cdp.PORT + 1000
s = allume(d, port)
U = 'http://localhost:%d/entrainement.html' % port
trop = 0
try:
    p = cdp.Page(iso=True)
    p.size(1366, 768)
    p.go(U)
    p.js("navigator.serviceWorker.ready.then(()=>1)")
    time.sleep(1)
    p.c('Emulation.setCPUThrottlingRate', rate=4)
    T = []
    for _ in range(8):
        p.go(U)
        T.append(json.loads(p.js("""(()=>{const n=performance.getEntriesByType('navigation')[0],f=performance.getEntriesByName('first-contentful-paint')[0];
          return JSON.stringify([f?f.startTime:0,n.domContentLoadedEventEnd,n.loadEventEnd,performance.memory?performance.memory.usedJSHeapSize/1048576:0])})()""")))
    T = T[1:]
    for i, nom in enumerate(('premier affichage', 'accueil utilisable', 'page chargée')):
        L = [t[i] for t in T]
        print('%-20s %4d ms  (de %d à %d)' % (nom, statistics.median(L), min(L), max(L)))
    trop += statistics.median(t[1] for t in T) > 1000
    print('%-20s %4d Mo' % ('mémoire', statistics.median(t[3] for t in T)))
    print('réseau pendant l\'ouverture :', [e['params']['request']['url'] for e in p.ev if e['method'] == 'Network.requestWillBeSent'] or 'rien')
    for page, lab, champ, cmds in (
            ('cisco', 'static', '#ciIn', ['enable', 'configure terminal', 'interface g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shutdown', 'end', 'show running-config', 'show ip route', 'show ip interface brief']),
            ('linux', 'arbo', '#lxIn', ['ls -la /etc', 'cd /home', 'pwd', 'cat /etc/passwd', 'find / -name passwd', 'ps aux'])):
        r = json.loads(p.js("""(async()=>{Porte.ouvre();document.querySelector('#navPages [data-tab=%s]').click();const w=f=>new Promise(async o=>{for(let i=0;i<200&&!f();i++)await new Promise(r=>setTimeout(r,50));o()});
          const t0=performance.now();await w(()=>document.querySelector('#%s .sc[data-v="%s"]'));const m=performance.now()-t0;document.querySelector('#%s .sc[data-v="%s"]').click();await new Promise(r=>setTimeout(r,600));
          const o=[];for(const c of %s){const i=document.querySelector('%s');i.value=c;const t=performance.now();i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>requestAnimationFrame(()=>{const k=new MessageChannel();k.port1.onmessage=r;k.port2.postMessage(0)}));o.push([c,performance.now()-t])}
          return JSON.stringify([m,o])})()""" % (page, page, lab, page, lab, json.dumps(cmds), champ)))
        L = [x[1] for x in r[1]]
        pire = max(r[1], key=lambda x: x[1])
        trop += statistics.median(L) > 100
        print('%-20s page prête en %d ms ; commande : %d ms, la plus lente %d ms (%s)' % (page, r[0], statistics.median(L), pire[1], pire[0]))
finally:
    eteint(s)
    cdp.ferme()
print('TOUT EST BON' if not trop else '%d OBJECTIF(S) DÉPASSÉ(S)' % trop)
sys.exit(1 if trop else 0)

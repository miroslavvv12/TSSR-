"""Test « vraie appli hors ligne », dans un Chrome sans fenêtre et un petit serveur local.

    python outils/tests/hors_ligne.py

1. Installe le site de cours, puis l'appli. 2. Coupe le serveur, ferme Chrome, le rouvre : toutes les pages, un lab par simulateur, la progression.
3. Met en ligne une version suivante : elle ne s'affiche pas seule, elle est refusée pendant un lab, acceptée ensuite, progression gardée.
4. Met en ligne une version cassée : l'ancienne reste. 5. Efface un fichier du cache : il est signalé, puis retéléchargé.
"""
import json, os, re, shutil, subprocess, sys, tempfile, time
ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
os.environ.setdefault('TSSR_PORT', '9337')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
import cdp, serveur
from serveur import eteint
sys.path.insert(0, os.path.dirname(ICI))
import construire

D = os.path.join(tempfile.gettempdir(), 'tssr-essai-hl', time.strftime('%H%M%S') + '-%d' % cdp.PORT)
SITE, NEUF = os.path.join(D, 'site'), os.path.join(D, 'neuf')
os.makedirs(SITE)
cdp.HERE = D
PORT = cdp.PORT + 1000
URL = 'http://localhost:%d/' % PORT
rates = 0


def bien(nom, ok, detail=''):
    global rates
    rates += not ok
    print(('ok    ' if ok else 'ÉCHEC ') + nom + (' : ' + str(detail)[:300] if detail != '' and not ok else ''))


allume = lambda: serveur.allume(SITE, PORT)


def ouvre(page='entrainement.html'):
    p = cdp.Page(new=True)
    p.k.settimeout(25)  # une réponse qui n'arrive pas = échec, pas une attente sans fin
    p.c('Network.enable')
    p.size(1366, 768)
    p.go(URL + page, 20)
    return p


def attend(p, code, s=30):
    t = time.time()
    while time.time() - t < s:
        r = p.js(code)
        if r is True:
            return True
        time.sleep(.25)
    return False


ETAT = """new Promise(async oui=>{const r=await navigator.serviceWorker.getRegistration('entrainement.html');const w=r&&/entrainement\\.html$/.test(r.scope)&&r.active;if(!w)return oui('null'); /* sans l'appli, le navigateur renvoie le site de cours */
  const c=new MessageChannel();c.port1.onmessage=e=>{if(!r.waiting)return oui(JSON.stringify({...e.data,attente:''}));const d=new MessageChannel();d.port1.onmessage=x=>oui(JSON.stringify({...e.data,attente:x.data.moi.version}));r.waiting.postMessage('etat',[d.port2])};w.postMessage('etat',[c.port2])})"""
etat = lambda p: json.loads(p.js(ETAT))
PRET = "(async()=>{const e=JSON.parse(await (%s));return !!e&&!e.manque.length})()" % ETAT
VERSION = "[...document.scripts].map(s=>(s.textContent.match(/VERSION='([^']+)'/)||[])[1]).find(Boolean)"
PAGES = """(async()=>{const o=[],att=f=>new Promise(async r=>{for(let i=0;i<100;i++){if(f())return r(true);await new Promise(x=>setTimeout(x,50))}r(false)});
  for(const b of [...document.querySelectorAll('#navPages [data-tab]')]){b.click();const n=b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:'');
    const s=()=>[...document.querySelectorAll('.pane .wrap>section')].find(x=>!x.hidden);
    if(!await att(()=>{const e=s();return e&&!e.classList.contains('charge')&&e.innerText.trim().length>20}))o.push(n)}
  return JSON.stringify([document.querySelectorAll('#navPages [data-tab]').length,o])})()"""


def lab(p, page, carte):
    return p.js("""(async()=>{document.querySelector('#navPages [data-tab="%s"]').click();for(let i=0;i<100;i++){const c=document.querySelector('%s');if(c){c.click();break}await new Promise(r=>setTimeout(r,50))}
      await new Promise(r=>setTimeout(r,500));const v=document.querySelector('#%s .labview');return !!v&&!v.hidden&&v.innerText.length>100})()""" % (page, carte, page))


def tape(p, champ, texte):
    p.js("document.querySelector('%s').focus();1" % champ)
    p.c('Input.insertText', text=texte)
    for t in ('keyDown', 'keyUp'):
        p.c('Input.dispatchKeyEvent', type=t, key='Enter', code='Enter', windowsVirtualKeyCode=13, text='\r' if t == 'keyDown' else '')
    time.sleep(.3)


def clic(p, sel):
    """Un vrai clic : l'appli n'enregistre rien avant un geste."""
    r = json.loads(p.js("(()=>{const e=document.querySelector('%s');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2])})()" % sel))
    for t in ('mousePressed', 'mouseReleased'):
        p.c('Input.dispatchMouseEvent', type=t, x=r[0], y=r[1], button='left', clickCount=1)
    time.sleep(.3)


def construit(version=None, casse=False):
    subprocess.run([sys.executable, os.path.join(RACINE, 'outils', 'construire.py'), '--sortie', NEUF], check=True, stdout=subprocess.DEVNULL)
    if version:
        # une vraie version suivante : le numéro change, donc le contenu et les empreintes aussi
        f = os.path.join(NEUF, 'entrainement.html')
        t = open(f, encoding='utf-8', newline='').read()
        t = re.sub(r"VERSION='[^']+',EMPREINTE='[^']+'", "VERSION='%s',EMPREINTE='%s'" % (version, version), t, count=1)
        t = construire.proteger(t)
        open(f, 'w', encoding='utf-8', newline='').write(t)
        import hashlib
        s = os.path.join(NEUF, 'sw-appli.js')
        c = open(s, encoding='utf-8', newline='').read()
        m = re.search(r'const V=(\{.*?\});\n', c)
        v = json.loads(m[1])
        v['version'] = v['empreinte'] = version
        v['fichiers']['entrainement.html'] = hashlib.sha256(t.encode()).hexdigest()
        if casse:
            v['fichiers']['js/absent-00000000.js'] = '0' * 64
        open(s, 'w', encoding='utf-8', newline='').write(c.replace(m[0], 'const V=' + json.dumps(v) + ';\n'))
    # Préparée à part, puis posée, sw-appli.js en dernier : le navigateur ne voit jamais une version à moitié écrite
    L = [os.path.relpath(os.path.join(d, f), NEUF) for d, _, F in os.walk(NEUF) for f in F]
    for f in sorted(L, key=lambda f: f == 'sw-appli.js'):
        os.makedirs(os.path.dirname(os.path.join(SITE, f)), exist_ok=True)
        os.replace(os.path.join(NEUF, f), os.path.join(SITE, f))


for f in ('index.html', 'manifest.webmanifest', 'keys.json', 'content.enc'):
    shutil.copyfile(os.path.join(RACINE, f), os.path.join(SITE, f))
shutil.copytree(os.path.join(RACINE, 'icons'), os.path.join(SITE, 'icons'))
construit()
s = allume()
try:
    print('-- Installation')
    c = ouvre('index.html')
    bien('site de cours : sa réserve est complète', attend(c, "(async()=>{const r=await navigator.serviceWorker.getRegistration('./');if(!r||!r.active)return false;const k=(await caches.keys()).find(k=>/^tssr-[0-9a-f]{10}$/.test(k));return !!k&&!!await (await caches.open(k)).match('content.enc')})()"))
    p = ouvre()
    bien('appli : tous les fichiers sont téléchargés', attend(p, PRET), p.js(ETAT))
    v1 = p.js(VERSION)
    ext = [e['params']['request']['url'] for e in p.ev if e['method'] == 'Network.requestWillBeSent' and not e['params']['request']['url'].startswith(URL)]
    bien('aucun lien de police ou de script vers un autre site', p.js("[...document.querySelectorAll('link[href],script[src],img[src]')].every(e=>new URL(e.href||e.src).origin===location.origin)") is True and not ext, ext)
    p.js("window.__csp=[];addEventListener('securitypolicyviolation',e=>__csp.push(e.violatedDirective+' '+e.blockedURI));document.body.insertAdjacentHTML('beforeend','<img id=piege src=x onerror=window.__perce=1>');1")
    p.js("(()=>{const s=document.createElement('script');s.textContent='window.__perce=2';document.head.append(s);const e=document.createElement('script');e.src='https://exemple.invalid/x.js';document.head.append(e)})()")
    time.sleep(.5)
    bien('politique de sécurité : un script glissé dans la page ne s\'exécute pas', p.js("window.__perce===undefined&&__csp.length>=3") is True, p.js("JSON.stringify([window.__perce,__csp])"))
    p.go(URL + 'entrainement.html')
    bien('manifest valide', not [e for e in p.c('Page.getAppManifest')['errors']], p.c('Page.getAppManifest')['errors'])
    bien('installable', not p.c('Page.getInstallabilityErrors')['installabilityErrors'], p.c('Page.getInstallabilityErrors')['installabilityErrors'])
    bien('progression : un lab Cisco s\'ouvre', lab(p, 'cisco', '#ciLabs .sc[data-v="vlan"]') is True)
    clic(p, '#ciIn')
    tape(p, '#ciIn', 'enable')
    tape(p, '#ciIn', 'configure terminal')
    tape(p, '#ciIn', 'vlan 10')
    ecrit = p.js("localStorage.getItem('tssr2-cisco')")
    bien('progression : le lab est enregistré', bool(ecrit) and 'vlan 10' in ecrit, ecrit)

    print('-- Réseau coupé, Chrome fermé puis rouvert')
    eteint(s)
    s = None
    cdp.ferme()
    p = ouvre()
    bien('l\'appli s\'ouvre', p.js(VERSION) == v1, p.js('document.title+location.href'))
    r = json.loads(p.js(PAGES))
    bien('les %d pages s\'affichent' % r[0], r[0] >= 37 and not r[1], r[1])
    for page, carte in (('cisco', '#ciLabs .sc[data-v="vlan"]'), ('linux', '#lxLabs .sc'), ('netlab', '#nlList .sc'), ('winsrv', '#winsrv .labpick .sc')):
        bien('un lab s\'ouvre dans ' + page, lab(p, page, carte) is True)
    bien('la progression est là', p.js("localStorage.getItem('tssr2-cisco')||''").count('vlan 10') > 0)
    bien('aucune erreur', not p.errs(), p.errs())
    c = ouvre('index.html')
    bien('le site de cours s\'ouvre aussi', c.js("document.title.length>0&&!!document.querySelector('input')") is True, c.js('document.body.innerText.slice(0,200)'))
    c.go(URL + 'entrainement.html')
    bien('le lien du site de cours vers l\'appli marche', c.js(VERSION) == v1)

    print('-- Nouvelle version')
    construit('9.9.1')
    s = allume()
    p = ouvre()
    p.js("navigator.serviceWorker.getRegistration('entrainement.html').then(r=>r.update()).then(()=>1)")
    bien('elle se télécharge en arrière-plan', attend(p, "navigator.serviceWorker.getRegistration('entrainement.html').then(r=>!!r.waiting)"))
    p.go(URL + 'entrainement.html')
    bien('elle ne s\'affiche pas toute seule', p.js(VERSION) == v1)
    bien('elle est proposée', attend(p, "!!document.querySelector('#majE')"))
    lab(p, 'cisco', '#ciLabs .sc[data-v="vlan"]')
    bien('la proposition disparaît pendant un lab', attend(p, "!document.querySelector('#majE')", 6))
    p.js("document.querySelector('#navPages [data-tab=\"hors\"]').click();document.querySelectorAll('.labview').forEach(v=>v.hidden=true);document.querySelector('#ciView').hidden=false;1")
    time.sleep(.6)
    bien('le bouton est bloqué pendant un lab', p.js("document.querySelector('#hlMaj [data-a=app]').disabled") is True, p.js("document.querySelector('#hlMaj').innerText"))
    for i in (1, 2):  # toutes les fenêtres fermées : le navigateur active la version en attente, l'affichage ne doit pas changer
        if i == 1:
            cdp.ferme()
            p = ouvre()
    bien('Chrome fermé et rouvert : toujours l\'ancienne', p.js(VERSION) == v1, p.js(VERSION))
    bien('elle est encore proposée', attend(p, "!!document.querySelector('#majE')"))
    avant = p.js("localStorage.getItem('tssr2-cisco')")
    clic(p, '#majE .btn.primary')
    time.sleep(2)
    bien('acceptée : la nouvelle s\'affiche', attend(p, "(%s)==='9.9.1'" % VERSION), p.js(VERSION))
    bien('la progression est identique', p.js("localStorage.getItem('tssr2-cisco')") == avant)
    m = json.loads(p.js("localStorage.getItem('tssr2-avant-maj')") or '{}')
    bien('une copie a été faite avant', m.get('cles', {}).get('tssr2-cisco') == avant)

    print('-- Version cassée en ligne')
    construit('9.9.2', casse=True)
    p.js("navigator.serviceWorker.getRegistration('entrainement.html').then(r=>r.update()).then(()=>1,()=>1)")
    time.sleep(4)
    p.go(URL + 'entrainement.html')
    e = etat(p)
    bien('elle est refusée, l\'actuelle reste complète', p.js(VERSION) == '9.9.1' and not e['manque'] and not e['attente'], e)

    print('-- Fichier manquant')
    construit('9.9.1')
    p.js("caches.open('tssr-appli-9.9.1').then(async c=>{for(const r of await c.keys())if(/js\\/nat-/.test(r.url))await c.delete(r)}).then(()=>1)")
    p.js("document.querySelector('#navPages [data-tab=\"hors\"]').click()")
    bien('il est signalé', attend(p, "/Il manque 1 fichier/.test(document.querySelector('#hlEtat').innerText)"), p.js("document.querySelector('#hlEtat').innerText"))
    p.shot(os.path.join(D, 'hors-ligne.png'))
    p.js("document.querySelector('#hlEtat [data-a=rep]').click()")
    bien('il est retéléchargé', attend(p, "/Tout est sur ton PC/.test(document.querySelector('#hlEtat').innerText)"), p.js("document.querySelector('#hlEtat').innerText"))
    p.shot(os.path.join(D, 'hors-ligne-ok.png'))
finally:
    cdp.ferme()
    if s:
        eteint(s)
print('TOUT EST BON' if not rates else '%d ÉCHEC(S)' % rates, '- captures dans', D)
sys.exit(1 if rates else 0)

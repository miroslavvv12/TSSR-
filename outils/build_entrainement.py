"""Construit entrainement.html (page autonome du site) à partir de outils/entrainement.frag.html,
puis l'ajoute au cache hors ligne de sw.js en changeant le nom du cache."""
import hashlib, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = lambda *a: os.path.join(ROOT, *a)

HEAD = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest-entrainement.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#121212">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}</style>
</head>
<body>
"""

# Questions des cours : tous les fichiers outils/quiz/*.json, injectés dans le fragment
# entre /*QUIZ_DEBUT*/ et /*QUIZ_FIN*/ (le fragment reste publiable tel quel).
import glob, json
quiz = []
for f in sorted(glob.glob(p('outils', 'quiz', '*.json'))):
    for x in json.load(open(f, encoding='utf-8')):
        assert set(x) == {'t', 's', 'q', 'o', 'e', 'x', 'n'} and len(x['o']) == 4 and len(x['x']) == 3 and x['n'] in range(6), (f, x.get('q'))
        quiz.append(x)
data = json.dumps(quiz, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
fp = p('outils', 'entrainement.frag.html')
frag = open(fp, encoding='utf-8').read()
frag = re.sub(r'/\*QUIZ_DEBUT\*/.*?/\*QUIZ_FIN\*/', lambda m: '/*QUIZ_DEBUT*/' + data + '/*QUIZ_FIN*/', frag, count=1, flags=re.S)

# Questions ouvertes : outils/ouvertes/*.json, injectées entre /*OUV_DEBUT*/ et /*OUV_FIN*/.
# Chaque question : t (cours), s (source), q, r (réponse modèle), p (points attendus : [libellé, [mots-clés]]).
ouv = []
for f in sorted(glob.glob(p('outils', 'ouvertes', '*.json'))):
    for x in json.load(open(f, encoding='utf-8')):
        assert set(x) == {'t', 's', 'q', 'r', 'p', 'n'} and x['p'] and x['n'] in range(6), (f, x.get('q'))
        assert all(len(pt) == 2 and isinstance(pt[0], str) and pt[1] for pt in x['p']), (f, x['q'])
        ouv.append(x)
data_ouv = json.dumps(ouv, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
frag = re.sub(r'/\*OUV_DEBUT\*/.*?/\*OUV_FIN\*/', lambda m: '/*OUV_DEBUT*/' + data_ouv + '/*OUV_FIN*/', frag, count=1, flags=re.S)

# Simulateur Cisco (terminal + labs) : outils/cisco_sim.js, injecté entre /*CISCO_DEBUT*/ et /*CISCO_FIN*/.
sim = open(p('outils', 'cisco_sim.js'), encoding='utf-8').read().replace('</', '<\\/')
assert '/*CISCO_DEBUT*/' in frag and '/*CISCO_FIN*/' in frag
frag = re.sub(r'/\*CISCO_DEBUT\*/.*?/\*CISCO_FIN\*/', lambda m: '/*CISCO_DEBUT*/\n' + sim + '\n/*CISCO_FIN*/', frag, count=1, flags=re.S)
# Fiches à retenir : outils/fiches/*.json, injectées entre /*FICHES_DEBUT*/ et /*FICHES_FIN*/.
fiches = []
for f in sorted(glob.glob(p('outils', 'fiches', '*.json'))):
    for x in json.load(open(f, encoding='utf-8')):
        assert set(x) == {'t', 'src', 'intro', 'blocs', 'pieges'} and x['blocs'], (f, x.get('t'))
        assert x['t'] in {q['t'] for q in quiz}, ('fiche sans thème de quiz', x['t'])
        fiches.append(x)
data_fi = json.dumps(fiches, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
frag = re.sub(r'/\*FICHES_DEBUT\*/.*?/\*FICHES_FIN\*/', lambda m: '/*FICHES_DEBUT*/' + data_fi + '/*FICHES_FIN*/', frag, count=1, flags=re.S)
print(len(fiches), 'fiches')
# Bibliothèques QR (outils/vendor/qrcode.js MIT, outils/vendor/jsQR.js Apache 2.0), injectées entre /*QRLIB_DEBUT*/ et /*QRLIB_FIN*/.
qrlib = '\n'.join(open(p('outils', 'vendor', f), encoding='utf-8').read() for f in ('qrcode.js', 'jsQR.js')).replace('</', '<\\/')
assert '/*QRLIB_DEBUT*/' in frag and '/*QRLIB_FIN*/' in frag
frag = re.sub(r'/\*QRLIB_DEBUT\*/.*?/\*QRLIB_FIN\*/', lambda m: '/*QRLIB_DEBUT*/\n' + qrlib + '\n/*QRLIB_FIN*/', frag, count=1, flags=re.S)
# Terminal Linux (outils/linux_sim.js), injecté entre /*LINUX_DEBUT*/ et /*LINUX_FIN*/.
lx = open(p('outils', 'linux_sim.js'), encoding='utf-8').read().replace('</', '<\\/')
assert '/*LINUX_DEBUT*/' in frag and '/*LINUX_FIN*/' in frag
frag = re.sub(r'/\*LINUX_DEBUT\*/.*?/\*LINUX_FIN\*/', lambda m: '/*LINUX_DEBUT*/\n' + lx + '\n/*LINUX_FIN*/', frag, count=1, flags=re.S)
# Bibliothèque de commandes Cisco (outils/ciscolib/fiches-*.js, appels F({...}) ; pourquoi.js, appels Y(id, questions)),
# injectée entre /*CISCOLIB_DEBUT*/ et /*CISCOLIB_FIN*/.
cl = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(p('outils', 'ciscolib', 'fiches-*.js'))) + [p('outils', 'ciscolib', 'pourquoi.js')]).replace('</', '<\\/')
assert '/*CISCOLIB_DEBUT*/' in frag and '/*CISCOLIB_FIN*/' in frag and cl
frag = re.sub(r'/\*CISCOLIB_DEBUT\*/.*?/\*CISCOLIB_FIN\*/', lambda m: '/*CISCOLIB_DEBUT*/\n' + cl + '\n/*CISCOLIB_FIN*/', frag, count=1, flags=re.S)
# Labs réels guidés sur machines virtuelles (outils/vmlabs/labs.js), injectés entre /*VMLABS_DEBUT*/ et /*VMLABS_FIN*/.
vml = open(p('outils', 'vmlabs', 'labs.js'), encoding='utf-8').read().replace('</', '<\\/')
assert '/*VMLABS_DEBUT*/' in frag and '/*VMLABS_FIN*/' in frag
frag = re.sub(r'/\*VMLABS_DEBUT\*/.*?/\*VMLABS_FIN\*/', lambda m: '/*VMLABS_DEBUT*/\n' + vml + '\n/*VMLABS_FIN*/', frag, count=1, flags=re.S)
# 15 soirs de révision (outils/soirs/soirs.js, généré par cours_prives/sessions_soir/export_app.py), injectés entre /*SOIRS_DEBUT*/ et /*SOIRS_FIN*/.
sj = open(p('outils', 'soirs', 'soirs.js'), encoding='utf-8').read().replace('</', '<\\/')
assert '/*SOIRS_DEBUT*/' in frag and '/*SOIRS_FIN*/' in frag
frag = re.sub(r'/\*SOIRS_DEBUT\*/.*?/\*SOIRS_FIN\*/', lambda m: '/*SOIRS_DEBUT*/\n' + sj + '\n/*SOIRS_FIN*/', frag, count=1, flags=re.S)
# Atelier ECF (outils/atelier/data.js, exercices.js, app.js : 2 séances Packet Tracer guidées + 5 exercices), injecté entre /*ATELIER_DEBUT*/ et /*ATELIER_FIN*/.
at = '\n'.join(open(p('outils', 'atelier', f), encoding='utf-8').read() for f in ('data.js', 'labs1.js', 'labs2.js', 'exos.js', 'labs3.js', 'exercices.js', 'verif.js', 'app.js')).replace('</', '<\\/')
assert '/*ATELIER_DEBUT*/' in frag and '/*ATELIER_FIN*/' in frag
frag = re.sub(r'/\*ATELIER_DEBUT\*/.*?/\*ATELIER_FIN\*/', lambda m: '/*ATELIER_DEBUT*/\n' + at + '\n/*ATELIER_FIN*/', frag, count=1, flags=re.S)
# NAT / PAT pas à pas (outils/natguide/data.js, app.js), injecté entre /*NATG_DEBUT*/ et /*NATG_FIN*/.
ng = '\n'.join(open(p('outils', 'natguide', f), encoding='utf-8').read() for f in ('data.js', 'app.js'))
# 🔐 Utilisateurs, groupes, droits et disques (outils/droits/app.js), dans le même bloc
ng = (ng + '\n' + open(p('outils', 'droits', 'winsim.js'), encoding='utf-8').read() + '\n' + open(p('outils', 'droits', 'srvsim.js'), encoding='utf-8').read() + '\n' + open(p('outils', 'droits', 'app.js'), encoding='utf-8').read()).replace('</', '<\\/')
assert '/*NATG_DEBUT*/' in frag and '/*NATG_FIN*/' in frag
frag = re.sub(r'/\*NATG_DEBUT\*/.*?/\*NATG_FIN\*/', lambda m: '/*NATG_DEBUT*/\n' + ng + '\n/*NATG_FIN*/', frag, count=1, flags=re.S)
# Simulateur réseau (outils/simu/engine.js, aide.js, ui.js + tests/test_simu.js pour SIMU_TESTS()), injecté entre /*SIMU_DEBUT*/ et /*SIMU_FIN*/.
sm = '\n'.join(open(p('outils', *f), encoding='utf-8').read() for f in (('simu', 'engine.js'), ('simu', 'natacl.js'), ('simu', 'ios.js'), ('simu', 'acces.js'), ('simu', 'aide.js'), ('simu', 'labs.js'), ('simu', 'pt.js'), ('simu', 'missions.js'), ('simu', 'ecf.js'), ('simu', 'casse.js'), ('simu', 'why.js'), ('simu', 'eigrp.js'), ('simu', 'compare.js'), ('simu', 'doc.js'), ('simu', 'routes.js'), ('simu', 'ui.js'), ('tests', 'test_simu.js'))).replace('</', '<\\/')
assert '/*SIMU_DEBUT*/' in frag and '/*SIMU_FIN*/' in frag
frag = re.sub(r'/\*SIMU_DEBUT\*/.*?/\*SIMU_FIN\*/', lambda m: '/*SIMU_DEBUT*/\n' + sm + '\n/*SIMU_FIN*/', frag, count=1, flags=re.S)
# 🎓 Examens blancs ECF (outils/examens/e*.js = sujets, app.js = rendu ; PC seulement), injectés entre /*EXB_DEBUT*/ et /*EXB_FIN*/.
xb = '\n'.join(open(f, encoding='utf-8').read() for f in [p('outils', 'examens', 'k.js')] + sorted(glob.glob(p('outils', 'examens', 'e[0-9]*.js')), key=lambda f: int(re.search(r'e(\d+)\.js$', f).group(1))) + [p('outils', 'examens', 'app.js')]).replace('</', '<\\/')
assert '/*EXB_DEBUT*/' in frag and '/*EXB_FIN*/' in frag
frag = re.sub(r'/\*EXB_DEBUT\*/.*?/\*EXB_FIN\*/', lambda m: '/*EXB_DEBUT*/\n' + xb + '\n/*EXB_FIN*/', frag, count=1, flags=re.S)
open(fp, 'w', encoding='utf-8').write(frag)
print(len(quiz), 'questions de cours,', len(ouv), 'questions ouvertes')
# Appli installable seule (PC : Edge / Chrome → « Installer ») et hors ligne : la page enregistre elle-même le service worker,
# et propose « Mettre à jour » quand une nouvelle version est arrivée.
SWJS = """<div id="updE" hidden style="position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:60;background:var(--accent);color:var(--accent-ink);padding:10px 14px;border-radius:10px;font:15px var(--f-ui);max-width:92vw;text-align:center"><span id="updEt">Nouvelle version disponible</span> · <a href="#" id="updEgo" style="color:inherit;font-weight:600">Mettre à jour</a></div>
<script>
/* Mise à jour (16/12/2026, « l'appli se met pas à jour ») : le bandeau s'affiche dès que le téléchargement commence (avec l'avancement),
   puis « Mettre à jour » quand c'est prêt, ou « Réessayer » si le téléchargement a échoué. On revérifie aussi quand l'appli revient au premier plan (iPhone). */
if('serviceWorker' in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('sw.js').then(reg=>{
 const E=document.getElementById('updE'),T=document.getElementById('updEt'),G=document.getElementById('updEgo');
 const st=(t,g)=>{E.hidden=false;T.textContent=t;G.hidden=!g;if(g)G.textContent=g};
 const ready=()=>st('Nouvelle version disponible','Mettre à jour');
 const watch=w=>{if(!w)return;if(navigator.serviceWorker.controller)st('⏳ Nouvelle version en téléchargement… garde l’appli ouverte');w.addEventListener('statechange',()=>{if(!navigator.serviceWorker.controller)return;if(w.state==='installed')ready();else if(w.state==='redundant'&&!reg.waiting)st('La nouvelle version n’a pas pu se télécharger','Réessayer')})};
 if(reg.waiting&&navigator.serviceWorker.controller)ready();else if(reg.installing)watch(reg.installing);
 reg.addEventListener('updatefound',()=>watch(reg.installing));
 navigator.serviceWorker.addEventListener('message',e=>{const d=e.data;if(d&&d.upd&&navigator.serviceWorker.controller&&!reg.waiting)st('⏳ Nouvelle version en téléchargement : '+d.upd+' / '+d.tot+' · garde l’appli ouverte')});
 G.onclick=e=>{e.preventDefault();if(reg.waiting){st('Mise à jour…');reg.waiting.postMessage('skip');setTimeout(()=>location.reload(),4000)}else if(G.textContent==='Réessayer'){st('⏳ Recherche de la nouvelle version…');reg.update().catch(()=>st('Pas de connexion Internet','Réessayer'))}else location.reload()};
 let last=Date.now();const chk=()=>{if(Date.now()-last>60000){last=Date.now();reg.update().catch(()=>{})}};
 reg.update().catch(()=>{});setInterval(()=>reg.update().catch(()=>{}),3600000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});window.addEventListener('focus',chk);window.addEventListener('online',()=>{last=0;chk()});
}).catch(()=>{});
 let r=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!r&&!document.getElementById('updE').hidden){r=true;location.reload()}});}
</script>"""
# Vitesse d'ouverture (demande du 11/12/2026) : les gros blocs <script> (> 30 ko) sortent de la page dans js/<nom>.<empreinte>.js,
# au même endroit et dans le même ordre (même comportement). Le navigateur garde ces fichiers en cache avec leur code déjà compilé :
# la page ne fait plus que ~60 ko et l'appli s'ouvre plus vite, surtout sur iPhone. Les QR codes (servent seulement au transfert) se chargent à part (async).
import shutil
page = HEAD + frag + '\n' + SWJS + '\n</body>\n</html>\n'
shutil.rmtree(p('js'), ignore_errors=True); os.makedirs(p('js'))
JS = []
def ext(m):
    code = m.group(1)
    if len(code) < 30000:
        return m.group(0)
    nom = next((n for k, n in (('/*QRLIB_DEBUT*/', 'qr'), ('/*ATELIER_DEBUT*/', 'atelier'), ('/*NATG_DEBUT*/', 'natpat'), ('/*SIMU_DEBUT*/', 'simu'), ('/*CISCO_DEBUT*/', 'cisco'), ('/*CISCOLIB_DEBUT*/', 'bibliotheque'), ('/*SOIRS_DEBUT*/', 'appli'), ('/*EXB_DEBUT*/', 'examens')) if k in code), 'bloc%d' % len(JS))
    f = 'js/%s.%s.js' % (nom, hashlib.sha1(code.encode('utf-8')).hexdigest()[:10])
    open(p(f), 'w', encoding='utf-8', newline='\n').write(code)
    JS.append(f)
    return '<script src="%s"%s></script>' % (f, ' async' if nom == 'qr' else '')
page = re.sub(r'<script>(.*?)</script>', ext, page, flags=re.S)
open(p('entrainement.html'), 'w', encoding='utf-8').write(page)
print(len(JS), 'fichiers js/ :', ', '.join(JS), '; page', len(page.encode('utf-8')) // 1024, 'ko')

sw = open(p('sw.js'), encoding='utf-8').read()
# Fichiers js/ dans le cache hors ligne : on retire les anciens, on ajoute ceux de cette construction.
m = re.search(r'const FILES=(\[.*?\]);', sw)
files = [f for f in json.loads(m.group(1)) if not f.startswith('js/')] + JS
sw = sw.replace(m.group(0), 'const FILES=' + json.dumps(files, ensure_ascii=False).replace('","', '", "') + ';')
if '"entrainement.html"' not in sw:
    sw = sw.replace('"index.html", ', '"index.html", "entrainement.html", ', 1)
if '"manifest-entrainement.webmanifest"' not in sw:
    sw = sw.replace('"manifest.webmanifest", ', '"manifest.webmanifest", "manifest-entrainement.webmanifest", ', 1)
h = hashlib.sha1(b''.join(open(p(f), 'rb').read() for f in ['entrainement.html', 'index.html', 'content.enc'] + JS)).hexdigest()[:10]
# Empreinte de chaque fichier (16/12/2026) : à la mise à jour, sw.js reprend de l'ancien cache les fichiers qui n'ont pas changé
# (content.enc fait 13 Mo) au lieu de tout retélécharger, et indique l'avancement à la page.
ver = {f: hashlib.sha1(open(p('index.html' if f == './' else f), 'rb').read()).hexdigest()[:12] for f in files}
sw = re.sub(r"const VER=\{.*?\};\n", '', sw)
sw = sw.replace('\nself.addEventListener(', '\nconst VER=' + json.dumps(ver) + ';\nself.addEventListener(', 1)
sw = re.sub(r"tssr-[0-9a-f]+", "tssr-" + h, sw, count=1)
open(p('sw.js'), 'w', encoding='utf-8').write(sw)
print('entrainement.html construit, cache', 'tssr-' + h)

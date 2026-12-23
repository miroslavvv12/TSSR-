"""Accueil, leçon et lab en cours : ce qu'ils montrent, le ton, la place, et les preuves de maîtrise.

    python outils/tests/ecrans.py DOSSIER
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0


def ok(nom, vrai, detail=''):
    global mal
    mal += not vrai
    print('ok   ' if vrai else 'ÉCHEC', nom, '' if vrai else detail)


INFANTILE = re.compile(r"\b(Bip|Oups|Bravo|Super|Bien joué|Pas de panique|Pas grave|Curieux|Initié|d'affilée)\b", re.I)
# deux images d'attente : les colonnes d'un lab se recalculent à l'image suivante quand la fenêtre change de taille
DEBORDE = "new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=document.querySelector('.pane.act .pbody');f([b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth])})))"
TEXTE = "document.querySelector('.app').innerText"
p = cdp.Page(new=True)


def tape(*cmds):
    for c in cmds:
        p.js("(()=>{const i=document.querySelector('#ciIn');i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))})()" % json.dumps(c))


def recouvre():
    """Des boutons, titres ou messages visibles de l'assistant se recouvrent-ils ?"""
    return p.js("""(()=>{const E=[...document.querySelectorAll('#ciBuddy .as-a button,#ciAsT')].filter(e=>e.offsetParent).map(e=>{const r=document.createRange();r.selectNodeContents(e);const a=e.tagName==='BUTTON'?e.getBoundingClientRect():r.getBoundingClientRect();return[a.left,a.top,a.right,a.bottom]});
      return E.some((a,i)=>E.some((b,j)=>j>i&&a[0]<b[2]-1&&b[0]<a[2]-1&&a[1]<b[3]-1&&b[1]<a[3]-1))})()""")


try:
    p.size(1366, 768)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['labs','clib']).then(()=>1)")
    # Accueil
    p.js("go('home');1")
    ok('accueil : trois blocs, rien d’autre', p.js("[...document.querySelectorAll('#home h2')].map(e=>e.textContent).join('|')") == "Maintenant|À revoir|Où j'en suis")
    ok('accueil : les 10 compétences, avec leur niveau écrit', p.js("[...document.querySelectorAll('#hoCmp .mjt')].map(e=>e.textContent).join('|')") == '|'.join(['Non évalué'] * 10))
    ok('accueil : « Leçon 1 sur 50 », « Étape 1 sur 8 »', p.js("/Leçon 1 sur 50.*Étape 1 sur 8/s.test(document.querySelector('#hoSea').textContent)"))
    for w, h in ((1366, 768), (1920, 1080)):
        p.size(w, h)
        ok('accueil : tient en %d × %d' % (w, h), p.js(DEBORDE) == [0, 0], p.js(DEBORDE))
    # Un accent, un sens
    ok('une seule couleur d’accent pour toutes les rubriques', p.js("new Set(['titre','cours','prat','memo'].map(s=>{const e=document.createElement('i');e.style.color='var(--c-'+s+')';document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c})).size") == 1)
    # Ton des trois écrans
    p.size(1366, 768)
    vus = {'accueil': p.js(TEXTE)}
    for s in 'leqpt':
        p.js("__T(\"parcOpen('pc','%s')\")" % s)
        vus['leçon ' + s] = p.js(TEXTE)
    p.js("go('cisco');document.querySelector('#ciLabs .sc[data-v=vlan]').click();1")
    vus['lab'] = p.js("document.querySelector('#ciView').innerText")
    p.js("go('linux');document.querySelector('#lxLabs .sc').click();1")
    vus['lab Linux'] = p.js("document.querySelector('#lxView').innerText")
    p.js("go('cisco');document.querySelector('#ciLabs .sc[data-v=vlan]').click();1")
    for n, t in vus.items():
        m = INFANTILE.search(t)
        ok('ton : ' + n, not m, m and m.group(0))
    ok('plus de tête de robot sur ces écrans', p.js("!document.querySelector('#home .bud-face,#parc .bud-face,#cisco .bud-face,#linux .bud-face,#i-bot')"))
    # Toutes les rubriques, puis une réponse juste et une fausse au QCM
    PG = json.loads(p.js("JSON.stringify([...document.querySelectorAll('#navPages [data-tab],#sideNav [data-tab]')].map(b=>b.dataset.tab).filter((x,i,a)=>a.indexOf(x)===i))"))
    mauvais = []
    for k in PG:
        p.js("go('%s');1" % k)
        t = p.js("new Promise(f=>setTimeout(()=>f(document.querySelector('.pane.act').innerText),120))")
        m = INFANTILE.search(re.sub(r'Super(?=-)', '', t))
        if m:
            mauvais.append((k, m.group(0)))
    ok('ton : les %d rubriques' % len(PG), not mauvais and len(PG) > 25, mauvais)
    p.js("go('quiz');1")
    for i, mot in ((0, 'Juste.'), (1, 'Faux.')):
        p.js("document.querySelector('#qNext').click();document.querySelector('#qOpts .opt[data-i=\"%d\"]').click();1" % i)
        t = p.js("document.querySelector('#qFb').innerText")
        ok('QCM : la correction dit « %s », sans encouragement' % mot, mot in t and 'Source' in t and not INFANTILE.search(t), t)
    ok('plus aucun personnage dans la page', p.js("!document.querySelector('.bud-face,.buddy')"))
    p.js("go('parc');{const b=document.querySelector('#pcBack');if(b)b.click()}1")
    t = p.js("document.querySelector('#parcBody .pcht').innerText")
    ok('parcours : les 8 étapes par leur nom, sans niveau inventé', 'Étape 1 sur 8' in t and '8. ' in t and 'Débutant' not in t, t)
    L = json.loads(p.js("__T(%s)" % json.dumps("JSON.stringify(PARC.flatMap(E=>E.L.map(x=>[x.id,x.img])))")))
    court = [i for i, t in L if not 120 < len(t) < 480]
    ok('les %d idées à retenir : courtes, avec le vrai mécanisme' % len(L), len(L) == 42 and not court, court)
    p.js("go('cisco');document.querySelector('#ciLabs .sc[data-v=ospf]').click();1")
    tape('enable', 'conf t', 'ip address 10.0.0.1 255.255.255.0')
    ok('sur un routeur, la fiche proposée est celle du routeur', 'interface de routeur' in p.js("document.querySelector('#ciLib').textContent"), p.js("document.querySelector('#ciLib').textContent"))
    p.js("document.querySelector('#ciLabs .sc[data-v=vlan]').click();1")
    # Lab : place, messages, preuves
    for w, h in ((1366, 768), (1920, 1080), (1093, 614)):
        p.size(w, h)
        ok('lab : tient en %d × %d' % (w, h), p.js(DEBORDE) == [0, 0], p.js(DEBORDE))
        ok('lab : au moins 5 lignes de terminal en %d × %d' % (w, h), p.js("(()=>{const t=document.querySelector('#ciView .termw');return t.clientHeight/parseFloat(getComputedStyle(document.querySelector('#ciOut')).lineHeight)})()") >= 5)
        ok('lab : rien ne se recouvre dans l’assistant en %d × %d' % (w, h), not recouvre())
    p.size(1366, 768)
    dit = lambda: p.js("document.querySelector('#ciAsT').textContent+' / '+document.querySelector('#ciCoach').textContent")
    tape('enable', 'conf t', 'ip address 192.168.99.2 255.255.255.0')
    ok('commande refusée : dit où la taper et où tu es', dit().startswith("Commande refusée / « ip address » se tape en configuration d'une interface VLAN") and 'Tu es en configuration globale.' in dit(), dit())
    ok('la fiche proposée parle bien de l’adresse IP', 'Adresse IP' in p.js("document.querySelector('#ciLib').textContent"), p.js("document.querySelector('#ciLib').textContent"))
    tape('hostname SW1')
    ok('objectif validé : dit ce qui a changé et la suite', dit().startswith("Objectif validé / L'invite affiche maintenant le nom SW1.") and '1 sur 10. Suite : Crée le VLAN 10' in dit(), dit())
    FIN = [['vlan 10', 'name COMPTA', 'vlan 20', 'name RH', 'interface range f0/1-2', 'switchport mode access', 'switchport access vlan 10', 'interface f0/3', 'switchport mode access', 'switchport access vlan 20', 'do show vlan brief',
            'vlan 99', 'name ADMIN', 'interface vlan 99', 'ip address 192.168.99.2 255.255.255.0', 'no shutdown', 'exit', 'ip default-gateway 192.168.99.254', 'end', 'copy run start', '']]
    preuves = lambda: p.js("JSON.stringify((JSON.parse(localStorage.getItem('tssr2-cisco')).labs.vlan.pr||[]).map(x=>x.h))")
    niveau = lambda: p.js("(()=>{go('home');return document.querySelector('#hoCmp [data-cp=\"3\"]').closest('tr').querySelector('.mjt').textContent})()")

    def finir():
        tape(*FIN[0])
        p.js("document.querySelector('#ciSch .dv[data-v=PC1]').dispatchEvent(new MouseEvent('click',{bubbles:true}));1")
        tape('ping 192.168.10.2')
    finir()
    ok('lab réussi sans aide : preuve gardée', preuves() == '[0]' and dit().startswith('Lab réussi / 10 objectifs sur 10. Réussi sans aide'), preuves() + dit())
    ok('la compétence passe à « Autonome »', niveau() == 'Autonome', niveau())
    # Recommencer en demandant un indice
    zero = lambda: p.js("go('cisco');document.querySelector('#ciReset').click();document.querySelector('#ciReset').click();1")
    zero()
    ok('recommencer remet les objectifs à zéro', p.js("document.querySelector('#ciProg').textContent") == '0 objectif sur 10' and dit().startswith('Assistant'), dit())
    p.js("document.querySelector('#ciBudActs [data-b=bloque]').click();1")
    ok('indice : la méthode d’abord', dit().startswith('Objectif 1, la méthode'), dit())
    tape('enable', 'conf t', 'hostname SW1')
    finir()
    ok('refait avec un indice : la preuve le dit', preuves() == '[0,1]' and 'niveau Guidé' in dit(), preuves() + dit())
    zero()
    tape('enable', 'conf t', 'hostname SW1')
    finir()
    ok('refait ensuite sans aide : l’indice d’avant ne compte plus', preuves() == '[0,1,0]', preuves())
    ok('un indice ne fait pas perdre le niveau acquis', niveau() == 'Autonome', niveau())
    # Règle de calcul
    N = lambda P, v=0, r=None: p.js("__T(%s)" % json.dumps('mNiveau(%s,{v:%d,p:%s})' % (json.dumps(P), v, 'null' if r is None else r)))
    ok('règle : rien = Non évalué, 4 questions aussi', N([]) == 0 and N([], 4, 100) == 0)
    ok('règle : 5 questions à 50 % = Notions, en dessous non', N([], 5, 50) == 1 and N([], 30, 49) == 0)
    ok('règle : avec indice, ou aide inconnue = Guidé', N([{'id': 'a', 'd': 1, 'h': 1}]) == 2 and N([{'id': 'a', 'd': None, 'h': None}]) == 2)
    ok('règle : deux fois le même lab = Autonome', N([{'id': 'a', 'd': 1, 'h': 0}, {'id': 'a', 'd': 30, 'h': 0}]) == 3)
    ok('règle : deux labs à 6 jours = Autonome, à 7 = Confirmé', N([{'id': 'a', 'd': 1, 'h': 0}, {'id': 'b', 'd': 7, 'h': 0}]) == 3 and N([{'id': 'a', 'd': 1, 'h': 0}, {'id': 'b', 'd': 8, 'h': 0}]) == 4)
    ok('un nom court pour chaque compétence du titre', p.js("__T('MCOURT.length===TCOMP.length')"))
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

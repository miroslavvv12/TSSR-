"""Mon carnet technique : écrire, relier, chercher, noter depuis un lab, exporter en PDF, ne rien perdre.

    python outils/tests/notes_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
"""
import base64, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
L, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
THEME, PHOTOS = (sys.argv[4], sys.argv[5]) if len(sys.argv) > 5 else (None, None)
cdp.HERE = d
mal = 0
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600])


js = lambda x: p.js('__T(%s)' % j(x))
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u00a0', ' ')
clic = lambda s: js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll(%s)].find(b=>b.getClientRects().length))" % j(s))
ecris = lambda s, t: js("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));return 1})(document.querySelector(%s))" % (j(t), j(s)))
attend = lambda s: next((True for _ in range(60) if js(s) is True or time.sleep(.1)), False)
DEB = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const e of document.querySelectorAll('#notes *, .nt-dl *'))if(e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1)o.push(e.className||e.tagName);return o.slice(0,5).join()})()"
F = '.nt-dl[open] '


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def fiche(k, t, x, q='', sv=''):
    clic('#ntPlus')
    clic(F + '[data-k="%s"]' % k)
    ecris(F + '[data-c=t]', t)
    ecris(F + '[data-c=x]', x)
    if q:
        ecris(F + '[data-c=q]', q)
    if sv:
        js("(s=>{s.value=%s;s.onchange({target:s});return 1})(document.querySelector(%s))" % (j(sv), j(F + '[data-s]')))
    clic(F + '[data-ok]')


def ouvre(garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    js("Porte.ouvre();1")
    if THEME:
        js("S.pref.theme=%s;lookApply();1" % j(THEME))
    js("navBtn('notes').click();1")


p = cdp.Page(new=True)
try:
    p.size(L, H)
    ouvre()
    ok('carnet vide : dit à quoi il sert, sans recherche ni PDF possible', 'Ton carnet est vide' in txt('#ntL') and js("document.querySelector('#ntFil').hidden&&document.querySelector('#ntImp').disabled") is True, txt('#notes'))
    photo('nt-1')

    print('--- Écrire')
    clic('#ntPlus')
    clic(F + '[data-ok]')
    ok('sans titre : refusé, avec la raison', 'Écris la commande' in txt(F + '.nt-er') and js("document.activeElement.dataset.c") == 't')
    ecris(F + '[data-c=t]', 'show vlan brief')
    clic(F + '[data-ok]')
    ok('sans contenu : refusé', 'au moins une phrase' in txt(F + '.nt-er'), txt(F + '.nt-er'))
    ok('le savoir-faire est proposé, pas choisi', 'Séparer un réseau avec des VLAN' in txt(F + '.nt-pr') and js("document.querySelectorAll('.nt-dl [data-r]').length") == 0)
    ecris(F + '[data-c=x]', 'Montre les VLAN et leurs ports.\nLes ports trunk n\'y sont pas.')
    ecris(F + '[data-c=q]', 'En mode privilégié. Piège : un port trunk est absent de la liste.')
    clic(F + '.nt-pr')
    ok('ce qui est tapé reste après le choix', js("document.querySelector('.nt-dl [data-c=x]').value").startswith('Montre les VLAN') and js("document.querySelectorAll('.nt-dl [data-r]').length") == 1)
    ok('le bouton Enregistrer est à l\'écran', js("(b=>b.bottom<=innerHeight&&b.top>=0)(document.querySelector('.nt-dl [data-ok]').getBoundingClientRect())") is True)
    ok('rien ne déborde, fenêtre', js(DEB) == '', js(DEB))
    photo('nt-2')
    clic(F + '[data-ok]')
    ok('rangée sous son savoir-faire', 'Séparer un réseau avec des VLAN' in txt('#ntL .nt-g h3') and 'show vlan brief' in txt('#ntL') and js("S.nt.length") == 1, txt('#ntL'))
    fiche('p', 'Remettre un port dans le bon VLAN', "1. Voir le port : `show vlan brief`\n2) Entrer dans l'interface\n- Donner le VLAN : `switchport access vlan 10`\n\nEnregistrer", 'Un ping depuis le poste répond.', 'vlan')
    js("(d=>{d.open=true})(document.querySelectorAll('#ntL .nt-f')[0]);(d=>{d.open=true})(document.querySelectorAll('#ntL .nt-f')[1]);1")
    time.sleep(.2)
    ok('les étapes sont numérotées une seule fois, le code reconnu', js("[...document.querySelectorAll('#ntL .nt-et li')].map(x=>x.innerText).join('|')") == "Voir le port : show vlan brief|Entrer dans l'interface|Donner le VLAN : switchport access vlan 10|Enregistrer" and js("document.querySelectorAll('#ntL .nt-et code').length") == 2, js("[...document.querySelectorAll('#ntL .nt-et li')].map(x=>x.innerText).join('|')"))
    fiche('n', 'Masque et taille', 'Un /24 contient 254 machines.\nUn /25 en contient 126.')
    fiche('c', 'journalctl -u ssh -n 20', 'Les vingt dernières lignes du journal du service SSH.', '', 'journaux')
    ok('quatre fiches, celle sans lien à la fin', js("S.nt.length") == 4 and js("[...document.querySelectorAll('#ntL .nt-g h3')].map(x=>x.innerText).pop()") == 'Sans savoir-faire', txt('#ntL'))
    clic('#ntPlus')
    clic(F + '[data-k=c]')
    ecris(F + '[data-c=t]', 'Show  VLAN brief')
    ecris(F + '[data-c=x]', 'encore')
    clic(F + '[data-ok]')
    ok('deux fois la même commande : refusé', 'déjà dans ton carnet' in txt(F + '.nt-er') and js("S.nt.length") == 4)

    print('--- Rien ne se perd')
    clic(F + '[data-non]')
    ok('fermer garde le brouillon', attend("document.querySelector('#ntBr').innerText.includes('pas terminée')"), txt('#ntBr'))
    js("S.pref.cmdMode='niv';save();1")
    ouvre('?garde')
    ok('après un redémarrage : les fiches et le brouillon', js("S.nt.length") == 4 and 'Show VLAN brief' in txt('#ntBr'), txt('#ntBr'))
    ok('l\'appli redémarre sans erreur, même avec « Commandes » laissée sur ses niveaux', not p.errs() and js("!document.querySelector('#notes').hidden&&typeof SAVOIRS_TXT==='function'") is True, p.errs())
    clic('#ntBr [data-br="1"]')
    ok('reprendre rend le texte', js("document.querySelector('.nt-dl [data-c=x]').value") == 'encore')
    clic(F + '[data-non]')
    clic('#ntBr [data-br="0"]')
    ok('jeter le retire', js("S.ntb") is None and txt('#ntBr') == '')
    ok('la sauvegarde contient le carnet', js("JSON.stringify(PROG.photo()).includes('journalctl -u ssh')") is True)

    print('--- Chercher')
    ecris('#ntQ', 'privilegie')
    ok('sans accent, dans le contenu', attend("document.querySelectorAll('#ntL .nt-f').length===1") and 'show vlan brief' in txt('#ntL'), txt('#ntL'))
    ok('le bouton PDF dit ce qu\'il exporte', txt('#ntImp') == 'Exporter cette fiche en PDF', txt('#ntImp'))
    ecris('#ntQ', 'enquêter')
    ok('par le nom du savoir-faire', attend("document.querySelector('#ntL').innerText.includes('journalctl')"), txt('#ntL'))
    ecris('#ntQ', 'zzz')
    ok('rien : c\'est dit', attend("document.querySelector('#ntL').innerText.includes('Aucune fiche')"))
    ecris('#ntQ', '')
    time.sleep(.2)
    clic('#ntK [data-v=p]')
    ok('par genre', js("document.querySelectorAll('#ntL .nt-f').length") == 1)
    clic('#ntK [data-v=""]')
    js("navBtn('search').click();1")
    ecris('#seIn', 'remettre un port')
    ok('la recherche de l\'appli trouve la fiche', attend("document.querySelector('#seRes').innerText.includes('Mon carnet')"), txt('#seRes')[:300])
    js("[...document.querySelectorAll('#seRes .sehit')].find(x=>x.innerText.includes('Remettre un port dans')).querySelector('[data-go]').click();1")
    ok('et l\'ouvre', attend("!document.querySelector('#notes').hidden&&!!document.querySelector('#ntL .nt-f[open] .nt-et')"), txt('#ntL'))
    ok('rien ne déborde, liste', js(DEB) == '', js(DEB))
    photo('nt-3')

    print('--- Relié aux compétences et aux labs')
    clic('#ntL .nt-g header [data-sv="vlan"]')
    ok('la compétence montre les fiches', attend("(d=>d&&d.innerText.includes('Remettre un port dans le bon VLAN'))(document.querySelector('#cpBody .cp-s[open]'))"), txt('#cpBody .cp-s[open]'))
    photo('nt-4')
    clic('#cpBody .cp-s[open] [data-nt="+"]')
    ok('une nouvelle fiche y est reliée d\'avance', 'Séparer un réseau avec des VLAN' in txt(F + '[data-r="vlan"]'))
    clic(F + '[data-non]')
    js("navBtn('cisco').click();1")
    attend("!!document.querySelector('#ciLabs .sc[data-v]')")
    js("document.querySelector('#ciLabs .sc[data-v=\"swbase\"]').click();1")
    attend("!!document.querySelector('#ciIn').offsetParent")
    for c in ('enable', 'show version', 'show ip interface brief'):
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#ciIn'));1" % j(c))
    ok('dans un lab, le bouton est visible', js("(b=>b&&b.right<=innerWidth&&b.width>=28)(document.querySelector('#ciView .nt-b').getBoundingClientRect())") is True)
    clic('#ciView .nt-b')
    ok('tes dernières commandes sont proposées', txt(F + '.nt-der').split('\n')[1:3] == ['show ip interface brief', 'show version'], txt(F + '.nt-der'))
    ok('le savoir-faire du lab est relié', js("document.querySelectorAll('.nt-dl [data-r]').length") == 1)
    photo('nt-5')
    clic(F + '[data-der="0"]')
    ok('un clic la met dans la fiche', js("document.querySelector('.nt-dl [data-c=t]').value") == 'show ip interface brief')
    ecris(F + '[data-c=x]', 'Une ligne par interface.')
    clic(F + '[data-ok]')
    ok('la fiche est rangée, le lab n\'a pas bougé', js("S.nt.length") == 5 and js("!!document.querySelector('#ciIn').offsetParent") is True)
    js("decOpen('show vlan brief');1")
    attend("!!document.querySelector('#decOut [data-nt]')")
    clic('#decOut [data-nt]')
    ok('le Décodeur ouvre la fiche qui existe déjà', js("document.querySelector('.nt-dl [data-c=x]').value").startswith('Montre les VLAN'))
    clic(F + '[data-non]')
    js("decOpen('no shutdown');1")
    time.sleep(.3)
    clic('#decOut [data-nt]')
    ok('ou en prépare une, avec l\'explication', js("document.querySelector('.nt-dl [data-c=t]').value") == 'no shutdown' and len(js("document.querySelector('.nt-dl [data-c=x]').value")) > 10, js("document.querySelector('.nt-dl [data-c=x]').value"))
    clic(F + '[data-non]')
    js("S.ntb=null;save();1")
    ok('une panne ne livre pas sa cause', js("(()=>{CARNET.neuf({k:'n',act:['pme','intranet']});const t=document.querySelector('.nt-dl [data-sl]').innerText;document.querySelector('.nt-dl [data-non]').click();return t})()").strip() == 'Trouver une cause avec une méthode, au lieu d\'essayer au hasard'.replace("'", "'"), '')

    print('--- Texte piégé, suppression')
    js("S.ntb=null;1")
    js("navBtn('notes').click();1")
    fiche('n', '<img src=x onerror="window.PIRATE=1">', '`<b onclick=1>` <script>window.PIRATE=1</script>', '', 'dns')
    js("document.querySelectorAll('#ntL .nt-f').forEach(d=>d.open=true);1")
    time.sleep(.3)
    ok('un texte piégé reste du texte', js("!window.PIRATE&&!document.querySelector('#ntL img, #ntL script, #ntL [onclick]')") is True)
    n = js("S.nt.length")
    s = "[...document.querySelectorAll('#ntL .nt-f')].find(d=>d.innerText.includes('PIRATE')).querySelector('[data-su]')"
    js(s + '.click();1')
    ok('supprimer demande une confirmation', js("S.nt.length") == n and 'Confirmer' in js(s + '.textContent'))
    js(s + '.click();1')
    ok('puis supprime', js("S.nt.length") == n - 1)

    print('--- PDF')
    js("window.print=()=>{window.IMP=1};1")
    clic('#ntImp')
    ok('l\'impression s\'ouvre', attend("window.IMP===1"))
    ok('le fichier aura un nom utile', re.match(r'Carnet technique \d{4}-\d\d-\d\d$', js("document.title") or '') is not None, js("document.title"))
    r = p.c('Page.printToPDF', printBackground=False, preferCSSPageSize=True)
    pdf = base64.b64decode(r['data'] if 'data' in r else r['result']['data'])
    np = len(re.findall(rb'/Type\s*/Page\b', pdf))
    ok('un vrai PDF, sur une page, pas l\'appli entière', pdf[:5] == b'%PDF-' and np == 1, np)
    if PHOTOS:
        with open('%s/carnet-%s.pdf' % (PHOTOS, THEME), 'wb') as h:
            h.write(pdf)
    ok('après l\'impression, l\'écran revient', attend("!document.querySelector('#ntPdf')&&!document.body.classList.contains('impr')&&document.title.includes('TSSR')"), js("document.title"))
    ok('le thème aussi', not THEME or js("document.documentElement.dataset.theme") == THEME, js("document.documentElement.dataset.theme"))
    js("for(let i=0;i<60;i++)S.nt.push({id:'z'+i,k:'p',t:'Procédure '+i,x:'Une étape\\nUne autre\\nUne dernière',q:'Un test',sv:['dns'],d:PROG.jour(),m:PROG.jour()});ntRender&&0;navBtn('notes').click();1")
    js("window.IMP=0;1")
    clic('#ntImp')
    attend("window.IMP===1")
    r = p.c('Page.printToPDF', printBackground=False, preferCSSPageSize=True)
    pdf = base64.b64decode(r['data'] if 'data' in r else r['result']['data'])
    np = len(re.findall(rb'/Type\s*/Page\b', pdf))
    ok('un gros carnet tient sur plusieurs pages', 4 <= np <= 14, np)
    e = p.errs()
    ok('aucune erreur de script', not e, e)
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

"""Un lab PowerShell complet à l'écran : éditeur de script, onglet Fichiers, trois niveaux d'aide, retour précis, bilan, variante, preuve.

    python outils/tests/ps_page.py DOSSIER
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600])


T = lambda x: p.js('__T(%s)' % json.dumps(x))
txt = lambda s: p.js("(document.querySelector(%s)||{}).textContent||''" % json.dumps(s))
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % json.dumps(s))
clic = lambda s: p.js("document.querySelector(%s).click();1" % json.dumps(s))
fic = lambda c: p.js("WsFs.lis(WinSrv._t.A,%s)" % json.dumps(c))
foc = lambda: p.js("(e=>e.id||e.className||e.closest('.ws-ed')&&'editeur')(document.activeElement)") or p.js("document.activeElement.closest('.ws-ed')?'editeur':''")
S = 'C:\\Scripts\\'


def tape(*L):
    for c in L:
        p.js("document.querySelector('#wsIn').focus();1")
        p.type(c)
        p.key('Enter', txt='\r')
        time.sleep(.12)


def touche(k, code=None, ctrl=False, maj=False):
    p.js("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:%s,ctrlKey:%s,shiftKey:%s,bubbles:true,cancelable:true}));1" % (json.dumps(k), str(ctrl).lower(), str(maj).lower()))
    time.sleep(.12)


def ecrit(t):
    p.js("(z=>{z.focus();z.select();document.execCommand('insertText',false,%s)})(document.querySelector('.ws-ed textarea'));1" % json.dumps(t))


def ouvre(i, garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
    time.sleep(.15)


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    ouvre('psscript')
    ok('notion ouverte au premier passage, objectifs non validés', p.js("document.querySelector('#wsNot').open") is True and txt('#wsProg').startswith('0 objectif'), txt('#wsProg'))
    ok('PowerShell est à côté et l’onglet Fichiers est ouvert', vu('#wsIn') is True and vu('#wsFic') is True)
    ok('aucune aide montrée au départ', p.js("[...document.querySelectorAll('#wsTasks .hint')].every(e=>e.hidden)") is True)
    H = '#wsTasks li[data-i="1"] '
    vus = []
    for _ in range(3):
        clic(H + '.hb')
        vus.append(txt(H + '.hint b'))
    ok('trois niveaux d’aide : question, méthode, commande', vus == ['Question pour t\'orienter', 'Méthode', 'Commande expliquée'], vus)
    ok('la commande expliquée montre le script entier', 'param(' in txt(H + '.hint pre'), txt(H + '.hint'))
    clic(H + '.hb')
    ok('l’aide se cache', p.js("document.querySelector('%s.hint').hidden" % H.replace('"', '\\"')) is True)
    ok('l’aide est notée', p.js('WinSrv._t.R.am') == 2)

    tape('.\\rien.ps1')
    tape('notepad C:\\Scripts\\New-Dossier.ps1')
    ok('notepad ouvre l’éditeur, avec le curseur dedans', vu('.ws-ed') is True and foc() == 'editeur', foc())
    ok('l’éditeur montre le nom du fichier', txt('.ws-eh b') == 'New-Dossier.ps1')
    ok('la console reste visible sous l’éditeur', p.js("(a=>a.bottom<=innerHeight+1&&a.height>20)(document.querySelector('#wsIn').getBoundingClientRect())") is True)
    ecrit("param([string]$Service)\nNew-Item \"C:\\Partages\\$Service\" -ItemType Directory")
    ok('un texte non enregistré est signalé', txt('.ws-eh span') == 'modifié' and fic(S + 'New-Dossier.ps1') is None)
    touche('s', ctrl=True)
    ok('Ctrl+S enregistre le fichier', (fic(S + 'New-Dossier.ps1') or '').startswith('param(') and txt('.ws-eh span') == 'enregistré')
    ok('position du curseur', txt('.ws-es span') == 'Ligne 2, colonne %d' % (len('New-Item "C:\\Partages\\$Service" -ItemType Directory') + 1), txt('.ws-es span'))
    ok('retour précis après l’enregistrement', 'il manque : Commun, Archives' in txt(H + '.ws-dv'), txt(H + '.ws-dv'))
    ok('l’onglet Fichiers montre le nouveau script', 'New-Dossier.ps1' in txt('#wsFic .ws-list'))
    touche('F5')
    ok('F5 lance le script : la stratégie Restricted le refuse, comme en vrai', 'n’est pas' in txt('#wsOut') or 'désactivée' in txt('#wsOut'), txt('#wsOut')[-400:])
    ok('après F5, le curseur revient dans l’éditeur', foc() == 'editeur', foc())
    ecrit('foreach ($x in 1) {')
    p.js("(z=>{z.selectionStart=z.selectionEnd=z.value.length})(document.querySelector('.ws-ed textarea'));1")
    touche('Enter')
    touche('Tab')
    ok('Entrée après une accolade et Tab décalent la ligne', p.js("document.querySelector('.ws-ed textarea').value") == 'foreach ($x in 1) {\n        ', p.js("JSON.stringify(document.querySelector('.ws-ed textarea').value)"))
    touche('Tab', maj=True)
    ok('Maj+Tab ramène la ligne', p.js("document.querySelector('.ws-ed textarea').value") == 'foreach ($x in 1) {\n    ')
    touche('Escape')
    ok('Échap revient à la console sans fermer', foc() == 'wsIn' and vu('.ws-ed') is True, foc())
    time.sleep(.5)
    ouvre('psscript', '?garde')
    ok('un brouillon non enregistré est retrouvé après un rechargement', vu('.ws-ed') is True and (p.js("document.querySelector('.ws-ed textarea').value") or '').startswith('foreach'), p.js("(document.querySelector('.ws-ed textarea')||{}).value"))
    clic('.ws-ed [data-a=x]')
    ok('fermer demande confirmation si le texte est modifié', vu('.ws-ed') is True and 'sans enregistrer' in txt('.ws-ed [data-a=x]'))
    clic('.ws-ed [data-a=x]')
    ok('fermé au deuxième clic', vu('.ws-ed') is False)
    tape('Set-ExecutionPolicy RemoteSigned -Force', "Set-Content C:\\Scripts\\New-Dossier.ps1 'vide'", 'notepad C:\\Scripts\\New-Dossier.ps1')
    p.js("document.querySelector('#wsView [data-r=a]').click();1")
    ok('« Annuler » rétablit le fichier, dans l’éditeur aussi', (p.js("document.querySelector('.ws-ed textarea').value") or '').startswith('param('), p.js("document.querySelector('.ws-ed textarea').value"))
    ecrit("param([Parameter(Mandatory)][string]$Service)\nforeach ($n in 'Commun','Archives') { New-Item \"C:\\Partages\\$Service\\$n\" -ItemType Directory -Force | Out-Null }")
    touche('F5')
    ok('F5 : le paramètre obligatoire est demandé dans la console', foc() == 'wsIn' and 'Service' in txt('#wsOut')[-120:], [foc(), txt('#wsOut')[-200:]])
    tape('RH')
    ok('la réponse crée le dossier', p.js("WsFs.est(WinSrv._t.A,'C:\\\\Partages\\\\RH\\\\Archives')") is True)
    tape("foreach ($s in 'Compta','Commercial') { C:\\Scripts\\New-Dossier.ps1 $s }")
    ok('lab réussi, bilan affiché', txt('#wsProg') == 'Lab réussi' and 'Le piège classique' in txt('#wsFin'), [txt('#wsProg'), txt('#wsTasks')[-300:]])
    pr = p.js("JSON.parse(localStorage.getItem('tssr2-winsrv'))")
    ok('réussite et preuve « aide 2 » enregistrées', pr['pr']['psscript'][0]['h'] == 2 and 'psscript' in pr['done'], pr)
    niv = lambda k: T('savoirs().find(m=>m.s.id==="%s").niv' % k)
    ok('« Écrire un script PowerShell fiable » passe à Guidé', niv('poshscript') == 2 and niv('posh') == 0, niv('poshscript'))

    clic('#wsVar')
    time.sleep(.15)
    ok('variante : autres valeurs, sans indice', 'C:\\Donnees' in txt('#wsBrief') and vu('#wsTasks .hb') is False and vu('.lx-var') is True)
    tape('Set-ExecutionPolicy Bypass -Force')
    ok('variante : pas de retour détaillé', txt('#wsTasks li .ws-dv') == '')
    V = "param([Parameter(Mandatory)][string]$Service)\nforeach ($n in 'Travail','Modeles','Archives') { New-Item \"C:\\Donnees\\$Service\\$n\" -ItemType Directory -Force | Out-Null }"
    tape('Set-ExecutionPolicy RemoteSigned -Force', 'notepad New-Espace.ps1')
    ecrit(V)
    touche('s', ctrl=True)
    tape("'Juridique','Atelier' | % { .\\New-Espace.ps1 $_ }")
    pr = p.js("JSON.parse(localStorage.getItem('tssr2-winsrv')).pr.psscript")
    ok('variante réussie sans aide : preuve et niveau Autonome', len(pr) == 2 and pr[1]['h'] == 0 and pr[1]['v'] == 1 and niv('poshscript') == 3, [pr, txt('#wsTasks')[-300:]])
    clic('#wsBack')
    ok('la liste dit « variante comprise »', 'variante comprise' in txt('#wsList .sc[data-id=psscript]'), txt('#wsList .sc[data-id=psscript]'))
    p.js("document.querySelector('#wsList .sc[data-id=tour]').click();1")
    ok('une ancienne mission s’ouvre comme avant', vu('#wsGui') is True and vu('.ws-ed') is not True and 'tâche' not in txt('#wsFin'))
    ouvre('psobjet')
    tape("Write-Host 'vert' -ForegroundColor Green; Write-Host 'bleu' -ForegroundColor Cyan")
    c = p.js("[...document.querySelectorAll('#wsOut span')].filter(e=>/^(vert|bleu)/.test(e.textContent)).map(e=>getComputedStyle(e).color)")
    ok('Write-Host écrit en couleur', len(set(c or [])) == 2, c)
    ok('aucune erreur dans la page', p.js("__er.join('/')") == '', p.js("__er.join('/')"))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

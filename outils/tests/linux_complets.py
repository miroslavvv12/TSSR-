"""Un lab Linux complet à l'écran : notion, trois niveaux d'aide, retour précis, bilan, variante sans aide, preuve de maîtrise.

    python outils/tests/linux_complets.py DOSSIER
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
txt = lambda s: p.js("(document.querySelector('%s')||{}).textContent||''" % s)
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector('%s'))" % s)
clic = lambda s: p.js("document.querySelector(%s).click();1" % json.dumps(s))
lab = lambda i: p.js("(JSON.parse(localStorage.getItem('tssr2-linux')).labs[%s])" % json.dumps(i)) or {}
niveau = lambda i, s: T("preuves()['%s'].filter(x=>x.g==='linux'&&x.id==='%s').map(x=>x.id+(x.v?'#'+x.v:'')+':'+x.h).join(' ')" % (s, i))


def tape(*L):
    for c in L:
        p.type(c)
        p.key('Enter', txt='\r')
    time.sleep(.05)


def ouvre(i, garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    p.js("Porte.ouvre();Mod.charge(['labs']).then(()=>1)")
    p.js("go('linux');document.querySelector('#lxLabs .sc[data-v=%s]').click();1" % i)
    time.sleep(.1)


WEB = lambda nom, h, port, t: ["sudo apt install -y apache2", "tssr", f"sudo mkdir /var/www/{nom}", f"echo {t} | sudo tee /var/www/{nom}/index.html", f"echo Listen {port} | sudo tee -a /etc/apache2/ports.conf",
       f"printf '<VirtualHost *:{port}>\\nServerName {h}\\nDocumentRoot /var/www/{nom}\\n</VirtualHost>\\n' | sudo tee /etc/apache2/sites-available/{nom}.conf", f"sudo a2ensite {nom}", "sudo sed -i 's/^Listen 80$/#&/' /etc/apache2/ports.conf"]
p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    ouvre('web')
    ok('titre, difficulté, durée', txt('#lxTitle') == 'Lab 7 · Un site interne avec Apache' and 'environ 30 min' in txt('#lxLvl'), txt('#lxTitle') + txt('#lxLvl'))
    ok('compétence et prérequis', 'Savoir-faire travaillés : publier un site web' in txt('#lxSrc') and 'lab 2 (Fichiers et dossiers)' in txt('#lxSrc'), txt('#lxSrc'))
    ok('la notion est ouverte au premier passage, avec ses sources', p.js("document.querySelector('#lxNot').open") and vu('#lxNot dl') and 'Sources lues le' in txt('#lxNotB'))
    ok('pas de bilan avant la fin', not vu('#lxRecap') and not vu('#lxDone'))
    ok('au départ, l’Assistant ne reproche rien', txt('#lxAsT') == 'Assistant', txt('#lxAsT') + txt('#lxCoach'))

    # ---------- retour précis
    tape(*WEB('intranet', 'intranet.tssr.lan', 8080, 'Accueil')[:4])
    ok('page sans le bon mot : « À vérifier », avec la raison', txt('#lxAsT') == 'À vérifier' and "n'est pas dedans" in txt('#lxCoach'), txt('#lxAsT') + ' / ' + txt('#lxCoach'))
    tape('ls')
    ok('le même reproche n’est pas répété', txt('#lxAsT') != 'À vérifier', txt('#lxAsT'))
    clic('#lxBudActs [data-b=pourquoi]')
    ok('« Dernière erreur » le redonne', "n'est pas dedans" in txt('#lxCoach'), txt('#lxCoach'))
    tape('echo Intranet | sudo tee /var/www/intranet/index.html')
    ok('objectif atteint : le constat est affiché', 'lisible par Apache' in txt('#lxCoach'), txt('#lxCoach'))
    ok('sans aide jusqu’ici', lab('web').get('h') == 0, lab('web').get('h'))

    # ---------- trois niveaux d'aide
    B = '#lxTasks li[data-i="2"] '
    clic(B + '.hb')
    ok('premier niveau : une question', '?' in txt(B + '.hint') and 'Question' in txt(B + '.hint') and lab('web').get('h') == 1 and txt(B + '.hb') == 'Voir la méthode', txt(B + '.hint'))
    clic(B + '.hb')
    ok('deuxième niveau : la méthode', 'Méthode' in txt(B + '.hint') and 'sudo tee' not in txt(B + '.hint') and lab('web').get('h') == 1, txt(B + '.hint'))
    clic(B + '.hb')
    ok('troisième niveau : la commande expliquée', 'sudo tee -a' in txt(B + '.hint') and 'Ce que fait chaque commande' in txt(B + '.hint') and lab('web').get('h') == 2, txt(B + '.hint'))
    clic(B + '.hb')
    ok('puis l’aide se cache', not vu(B + '.hint') and txt(B + '.hb') == 'Indice')
    clic('#lxBudActs [data-b=bloque]')
    ok('le bouton Indice de l’Assistant suit les mêmes niveaux', 'question' in txt('#lxAsT') and 'voir la méthode' in txt('#lxCoach'), txt('#lxAsT') + txt('#lxCoach'))

    # ---------- fin, bilan, preuve
    tape(*WEB('intranet', 'intranet.tssr.lan', 8080, 'Intranet')[4:], 'sudo systemctl reload apache2')
    ok('tous les objectifs, bilan affiché', txt('#lxProg') == '5 objectifs sur 5' and vu('#lxDone') and vu('#lxRecap') and 'piège' in txt('#lxRecap'), txt('#lxProg') + txt('#lxCoach'))
    ok('le bilan dit Guidé', 'Guidé' in txt('#lxRecap') and 'Guidé' in txt('#lxCoach'), txt('#lxRecap')[-200:])
    ok('preuve de maîtrise avec aide', niveau('web', 'lxweb') == 'web:2' and niveau('web', 'lxreseau') == '', niveau('web', 'lxweb'))
    ouvre('web', '?garde')
    ok('après rechargement : réussi, une seule preuve', txt('#lxProg') == '5 objectifs sur 5' and len(lab('web')['pr']) == 1 and vu('#lxRecap'), lab('web').get('pr'))

    # ---------- variante sans aide
    clic('#lxVarB')
    ok('la variante a d’autres valeurs', '8081' in txt('#lxIntro') and vu('#lxVar') and txt('#lxProg') == '0 objectif sur 5', txt('#lxIntro') + txt('#lxProg'))
    ok('variante : pas d’indice', not vu('#lxTasks .hb') and not vu('#lxRecap'))
    clic('#lxBudActs [data-b=bloque]')
    ok('variante : l’Assistant refuse l’indice', 'sans aide' in txt('#lxCoach'), txt('#lxCoach'))
    tape('apt install apache2')
    ok('variante : l’erreur n’est pas expliquée', 'Lis la réponse' in txt('#lxCoach'), txt('#lxCoach'))
    ouvre('web', '?garde')
    ok('variante reprise après rechargement', '8081' in txt('#lxIntro') and vu('#lxVar') and not vu('#lxTasks .hb'))
    tape(*WEB('vitrine', 'www.tssr.lan', 8081, 'Vitrine'), 'sudo systemctl restart apache2')
    ok('variante réussie : Autonome', txt('#lxAsT') == 'Variante réussie' and 'Autonome' in txt('#lxRecap'), txt('#lxProg') + txt('#lxAsT') + txt('#lxCoach'))
    ok('deux preuves différentes', niveau('web', 'lxweb') == 'web:2 web#1:0', niveau('web', 'lxweb'))
    ok('Confirmé seulement si 7 jours les séparent', T("(f=>[f(3),f(8)].join())(d=>mNiveau([{g:'linux',id:'web',v:0,d:1,h:0},{g:'linux',id:'web',v:1,d:d,h:0}],{n:0,v:0,p:null}))") == '3,4')
    clic('#lxVarB')
    ok('une autre variante', '8000' in txt('#lxIntro'), txt('#lxIntro'))
    tape('sudo apt install -y apache2', 'tssr')
    clic('#lxGuide')
    ok('changer de version en cours de route demande confirmation', 'Confirmer' in txt('#lxGuide') and '8000' in txt('#lxIntro'), txt('#lxGuide'))
    clic('#lxSol')
    ok('voir les solutions dans une variante demande confirmation', 'Confirmer' in txt('#lxSol') and not vu('#lxTasks .hint'), txt('#lxSol'))
    clic('#lxSol')
    ok('solutions affichées : la variante compte comme aidée', vu('#lxTasks .hint') and lab('web').get('h') == 2 and vu('#lxTasks li:not(.ok) .hb'), lab('web').get('h'))
    clic('#lxGuide'), clic('#lxGuide')
    ok('retour à la version guidée', '8080' in txt('#lxIntro') and not vu('#lxVar'), txt('#lxIntro'))

    # ---------- droits à refermer : objectif perdu, avec la raison
    ouvre('partage')
    ok('les comptes du contexte existent, sans historique', p.js("document.querySelector('#lxProg').textContent") == '0 objectif sur 6')
    tape('sudo groupadd atelier', 'tssr', 'sudo usermod -aG atelier lea', 'sudo usermod -aG atelier marc', 'sudo mkdir /srv/atelier', 'sudo chown :atelier /srv/atelier', 'sudo chmod 770 /srv/atelier')
    ok('trois objectifs', txt('#lxProg') == '3 objectifs sur 6', txt('#lxProg'))
    tape('sudo chmod 777 /srv/atelier')
    ok('objectif perdu, avec la raison', txt('#lxAsT') == 'Objectif perdu' and "n'importe quel compte" in txt('#lxCoach'), txt('#lxAsT') + txt('#lxCoach'))
    ok('l’essai de vérification ne laisse rien sur la machine', p.js("(s=>Object.keys(LinuxSim.node(s,'/srv/atelier').k).length)(LinuxSim.charge(JSON.parse(localStorage.getItem('tssr2-linux')).labs.partage.st))") == 0)
    t = p.js("""(()=>{const i=document.querySelector('#lxIn'),R=[];for(let k=0;k<12;k++){i.value='ls -l /srv';const t=performance.now();i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));R.push(performance.now()-t)}return Math.min(...R)})()""")
    ok('une commande reste rapide (%.0f ms)' % t, t < 60, t)

    # ---------- les anciens labs : l'aide compte aussi, sans rien inventer pour ceux déjà réussis
    ouvre('arbo')
    tape('pwd', 'ls /', 'cd /etc', 'ls', 'cat /etc/passwd', 'ls /dev', 'cd', 'ls -a', 'tree /home')
    ok('ancien lab réussi sans aide', niveau('arbo', 'lxfichiers') == 'arbo:0' and 'Autonome' in txt('#lxCoach'), niveau('arbo', 'lxfichiers') + txt('#lxCoach'))
    p.js("""(()=>{const o=JSON.parse(localStorage.getItem('tssr2-linux')),l=o.labs.arbo;for(const k of ['h','vu','pr','k'])delete l[k];localStorage.setItem('tssr2-linux',JSON.stringify(o));return 1})()""")
    ouvre('arbo', '?garde')
    ok('lab réussi avant la 2.5.0 : aide inconnue, donc Guidé', niveau('arbo', 'lxfichiers') == 'arbo:null' and lab('arbo').get('done') is True, niveau('arbo', 'lxfichiers'))
    ouvre('libre')
    ok('bac à sable : ni notion, ni variante', txt('#lxTitle') == 'Bac à sable' and not vu('#lxNot') and not vu('#lxVarB') and not vu('#lxRecap'), txt('#lxTitle'))
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

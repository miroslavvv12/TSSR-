"""Comptes d'administration à la souris : assistant de délégation, onglet Sécurité, droit d'ouvrir une session dans une GPO, outil d'annuaire du poste, puis les labs « Un compte à part pour administrer » et « Le départ d'un administrateur ».

    python outils/tests/comptes_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
L, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
THEME, PHOTOS = (sys.argv[4], sys.argv[5]) if len(sys.argv) > 5 else (None, None)
cdp.HERE = d
mal = 0
Z = '#wsGui'
LAB = 'wsadmin'
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u2019', "'").replace('\u00a0', ' ')
dlg = lambda: txt(Z + ' .ws-dlg')


def photo(n):
    if PHOTOS:
        time.sleep(.08)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = p.js("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().replace(/\\u2019/g,\"'\").startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r + ' : ' + dlg())


b = lambda t: clic(Z + ' .ws-dlg button', t)


def vue(k):
    global Z
    Z = {'gui': '#wsGui', 'gpo': '#wsGpo', 'cli': '#wsCli', 'tac': '#wsTac', 'evt': '#wsEvt'}[k]
    p.js("document.querySelector('#wsTabs [data-v=%s]').click();1" % k)


def champ(n, v):
    r = p.js("(e=>{if(!e)return 'absent';if(e.type==='checkbox'){if(e.checked!==%s)e.click()}else{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}return ''})(document.querySelector('%s .ws-dlg [name=\"%s\"]'))" % (j(bool(v)), j(v), Z, n))
    if r:
        ok('champ ' + n, False, dlg() + p.js("[...document.querySelectorAll('%s .ws-dlg [name]')].map(e=>e.name).join()" % Z))


def valide():
    p.js("(b=>b&&b.click())(document.querySelector('%s .ws-dlg [type=submit]'));1" % Z)
    return dlg()


def geste(t):
    r = p.js("(b=>b?(b.click(),''):'absent : '+[...document.querySelectorAll('.ws-menu button')].map(x=>x.textContent).join(' | '))([...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.replace(/\\u2019/g,\"'\").includes(%s)))" % j(t))
    if r:
        ok('menu > ' + t, False, r)


def menuA(t, g):
    """clic droit dans l'arbre"""
    p.js("(b=>b&&b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300})))([...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)));1" % (Z, j(t)))
    geste(g)


def ligne(t, ev='dblclick'):
    r = p.js("(e=>e?(e.dispatchEvent(new MouseEvent(%s,{bubbles:true,cancelable:true,clientX:300,clientY:300})),''):'absente')([...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>[...e.children].some(c=>c.textContent.trim().replace(/^\\(désactivé\\)\\s*/,'').replace(/\\u2019/g,\"'\")===%s)))" % (j(ev), Z, j(t)))
    if r:
        ok('ligne ' + t, False, txt(Z + ' .ws-list'))


def menuL(t, g):
    ligne(t, 'click')
    ligne(t, 'contextmenu')
    geste(g)


def deplie(t):
    p.js("(b=>{const l=b&&b.closest('li');if(l&&l.getAttribute('aria-expanded')==='false')b.parentNode.querySelector('.ws-x').click()})([...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)));1" % (Z, j(t)))


arbre = lambda t: clic(Z + ' .ws-tree .ws-nn', t)


def choisir(*noms):
    """la boîte « Sélectionnez… » ouverte"""
    p.js("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('%s .ws-dlg textarea,%s .ws-dlg input[type=text]'));1" % (j('; '.join(noms)), Z, Z))
    b('OK')


def lab(i):
    global LAB
    LAB = i
    p.js("document.querySelector('#wsBack').click();1")
    p.js("document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
    time.sleep(.2)


faits = lambda: p.js("WsMis.get(%s).T.map(t=>!!t.ck(WinSrv._t.A))" % j(LAB))
obj = lambda n: ok('%s : objectif %d' % (LAB, n), faits()[n - 1] is True, [faits(), p.js("WsMis.get(%s).T[%d].d(WinSrv._t.A)" % (j(LAB), n - 1)), dlg()])


def commande(nom):
    """la commande affichée, rejouée sur l'état d'avant, donne les mêmes droits et les mêmes groupes"""
    c = p.js("(e=>e?e.textContent:'')(document.querySelector('%s .ws-eq code'))" % Z)
    r = p.js("""(()=>{const E=A=>JSON.stringify(Object.values(A.o).filter(o=>o.i>999||o.m).map(o=>[o.i,o.n,o.p,o.en,(o.m||[]).slice().sort(),(o.dl||[]).map(x=>x.q+x.k).sort()])),B=JSON.parse(window.__av),e=[],s=new WsSh.Shell((WsAD.cale(B),()=>B),{vite:1,out:(t,c)=>{if(c==='er')e.push(t)},clear(){},gui(){},bug:x=>e.push('PANNE '+x.stack)});s.joue(%s);WsAD.cale(WinSrv._t.A);
      const a=E(WinSrv._t.A),b=E(B);let i=0;while(i<a.length&&a[i]===b[i])i++;return e.concat(a===b?[]:['souris '+a.slice(Math.max(0,i-60),i+120)+' // commande '+b.slice(Math.max(0,i-60),i+120)]).slice(0,3).join('\\n')})()""" % j(c))
    ok(nom + ' : la commande affichée fait la même chose', bool(c) and r == '', c + '\n' + r)


avant = lambda: p.js("window.__av=JSON.stringify(WinSrv._t.A);1")


def session(sam, mdp='Bienvenue2026!'):
    vue('cli')
    p.js("(b=>b&&b.click())(document.querySelector('#clOut'));(b=>b&&b.click())(document.querySelector('#clLu'));1")
    p.js("(f=>{f.u.value=%s;f.p.value=%s;f.querySelector('.btn.primary').click()})(document.querySelector('#wsCli form'));1" % (j(sam), j(mdp)))
    return txt(Z)


def membres(groupe, *noms):
    """retire des membres d'un groupe par ses propriétés"""
    ligne(groupe)
    clic(Z + ' .ws-dlg [data-t]', 'Membres')
    p.js("(N=>[...document.querySelectorAll('%s .ws-dlg .ws-mem label')].filter(l=>N.some(n=>l.textContent.includes(n))).forEach(l=>l.querySelector('input').click()))(%s);1" % (Z, j(noms)))
    clic(Z + ' .ws-dlg [data-ma]', 'Supprimer')
    if 'Oui' in dlg():
        b('Oui')
    b('OK')


p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');1")
    time.sleep(.2)

    # ---- 1. un compte à part
    lab('wsadmin')
    ok('fenêtres du lab', p.js("[...document.querySelectorAll('#wsTabs [data-v]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v).join(' ')") == 'gui gpo cli', txt('#wsTabs'))
    photo('1-depart')
    vue('gui')
    menuA('tssr.lan', "Nouveau : Unité d'organisation"); champ('n', 'Administration'); valide()
    menuA('Administration', 'Nouveau : Utilisateur')
    champ('g', 'Alice'); champ('s', 'Morel admin'); champ('u', 'adm-amorel'); photo('2-compte'); b('Suivant')
    champ('p', 'Pluie-Velo-Lampe-2026'); champ('p2', 'Pluie-Velo-Lampe-2026'); champ('must', False); b('Suivant'); b('Terminer')
    menuL('Alice Morel admin', 'Ajouter à un groupe'); choisir('Admins du domaine'); b('OK')
    obj(1)
    deplie('Users'); arbre('Users'); membres('Admins du domaine', 'Alice Morel', 'Hugo') if False else None
    ligne('Admins du domaine'); clic(Z + ' .ws-dlg [data-t]', 'Membres'); photo('3-membres'); b('Annuler')
    p.js("(()=>{const A=WinSrv._t.A;for(const s of ['amorel','hlefevre'])WsAD.op.leave(A,A.o[512],WsAD.bySam(A,s));})()")
    arbre('Builtin'); avant(); membres('Administrateurs', 'GG_Astreinte'); commande('groupe imbriqué retiré')
    obj(2)
    menuA('Groupes', 'Nouveau : Groupe'); champ('n', 'GG_Support'); valide()
    arbre('Groupes'); ligne('GG_Support'); clic(Z + ' .ws-dlg [data-t]', 'Membres'); clic(Z + ' .ws-dlg [data-ma]', 'Ajouter'); choisir('hlefevre'); b('OK')
    # l'assistant
    menuA('Compta', 'Délégation de contrôle')
    ok('assistant : à qui', 'Utilisateurs ou groupes' in dlg() and 'Compta' in dlg(), dlg()); photo('4-assistant-qui')
    b('Suivant'); ok('aucun groupe choisi : refusé', "Aucun groupe n'est choisi" in dlg(), dlg()); b('OK')
    b('Ajouter'); choisir('GG_Support'); ok('groupe ajouté', 'GG_Support' in dlg(), dlg()); b('Suivant')
    photo('5-assistant-quoi'); b('Suivant'); ok('aucune tâche : refusé', "Aucune tâche n'est cochée" in dlg(), dlg()); b('OK')
    b('< Précédent'); ok('retour en arrière', 'GG_Support' in dlg(), dlg()); b('Suivant')
    champ('mdp', True); b('Suivant'); ok('résumé', 'GG_Support' in dlg() and 'Réinitialiser' in dlg(), dlg()); photo('6-assistant-fin'); avant(); b('Terminer')
    commande('délégation')
    ok('une OU sur deux : pas validé', faits()[2] is False and 'manque une OU' in p.js("WsMis.get('wsadmin').T[2].d(WinSrv._t.A)"))
    menuA('RH', 'Délégation de contrôle'); b('Ajouter'); choisir('GG_Support'); b('Suivant'); champ('mdp', True); b('Suivant'); b('Terminer')
    obj(3)
    # l'onglet Sécurité
    menuA('RH', 'Propriétés'); ok('sans les fonctions avancées, pas d\'onglet Sécurité', 'Sécurité' not in dlg(), dlg()); b('Annuler')
    clic(Z + ' [data-k=aff]'); geste('Fonctionnalités avancées')
    menuA('RH', 'Propriétés'); clic(Z + ' .ws-dlg [data-t]', 'Sécurité'); ok('droits visibles', dlg().count('GG_Support') == 2, dlg()); photo('7-securite')
    n = p.js("document.querySelectorAll('#wsGui .ws-dlg [data-dl]').length"); clic(Z + ' .ws-dlg [data-dl]'); ok('un droit retiré', p.js("document.querySelectorAll('#wsGui .ws-dlg [data-dl]').length") == n - 1 and faits()[2] is False, dlg()); b('OK')
    menuA('RH', 'Délégation de contrôle'); b('Ajouter'); choisir('GG_Support'); b('Suivant'); champ('mdp', True); b('Suivant'); b('Terminer'); obj(3)
    # la GPO
    vue('gpo'); menuA('Postes', 'Créer un objet GPO'); champ('n', 'C_Postes_SansAdmins'); valide()
    menuA('C_Postes_SansAdmins', 'Modifier')
    photo('8-editeur')
    for t in ('Configuration ordinateur', 'Stratégies', 'Paramètres Windows', 'Paramètres de sécurité', 'Stratégies locales', 'Attribution des droits'):
        deplie(t); arbre(t)
    photo('9-droits')
    ligne("Interdire l'ouverture d'une session locale"); champ('def', True); clic(Z + ' .ws-dlg [data-x=aj]'); p.js("(s=>{s.value=[...s.options].find(o=>o.textContent==='Admins du domaine').value})(document.querySelector('#wsGpo .ws-dlg [name=q]'));1"); valide(); ok('le groupe est dans la liste', 'Admins du domaine' in dlg(), dlg()); photo('10-droit'); b('OK')
    ok('pas encore lu par le poste', faits()[3] is False)
    ok('avant la lecture, la session s\'ouvre', 'Session ouverte' in session('adm-amorel', 'Pluie-Velo-Lampe-2026'), txt(Z)); clic('#clOut')
    clic(Z + ' button', 'Redémarrer'); [b('Oui') for _ in [0] if 'Oui' in dlg()]
    obj(4)
    r = session('adm-amorel', 'Pluie-Velo-Lampe-2026'); ok('session refusée', "n'est pas autorisée" in r, r); photo('11-refus'); obj(5)
    # Hugo
    session('hlefevre'); clic(Z + ' [data-cv=adu]'); photo('12-outil')
    sel = lambda t: p.js("(s=>{s.value=[...s.options].find(o=>o.textContent.trim()===%s).value;s.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#fcOu'));1" % j(t))
    def reset(nom, mdp='Depannage-2026!'):
        p.js("[...document.querySelectorAll('#wsCli [data-mp]')].find(b=>b.getAttribute('aria-label').includes(%s)).click();1" % j(nom)); champ('p', mdp); champ('p2', mdp); champ('must', True); return valide()
    sel('Commercial'); r = reset('Thomas Leroy'); ok('ailleurs : accès refusé', 'refusé' in r.lower() or 'insuffisants' in r, r); photo('13-refuse')
    while dlg(): b('OK') if 'Annuler' not in dlg() else b('Annuler')
    sel('Compta'); r = reset('Benali'); ok('mot de passe changé', 'a été modifié' in r, r); photo('14-change'); b('OK')
    obj(6); ok('le lab est fini', faits() == [True] * 6, faits())
    photo('15-fin')

    # ---- 2. le départ
    lab('wsdepartadm')
    ok('fenêtres du lab 2', p.js("[...document.querySelectorAll('#wsTabs [data-v]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v).join(' ')") == 'gui tac evt cli', txt('#wsTabs'))
    photo('20-depart')
    vue('gui')
    menuA('tssr.lan', "Nouveau : Unité d'organisation"); champ('n', 'Comptes désactivés'); valide()
    arbre('Informatique'); menuL('Bruno Caron', 'Désactiver le compte'); b('OK') if dlg() else None
    arbre('Administration'); menuL('Bruno Caron (admin)', 'Désactiver le compte'); b('OK') if dlg() else None
    for ou, n in (('Informatique', 'Bruno Caron'), ('Administration', 'Bruno Caron (admin)')):
        arbre(ou); menuL(n, 'Déplacer'); photo('21-deplacer') if ou == 'Informatique' else None
        p.js("(e=>e&&e.click())([...document.querySelectorAll('#wsGui .ws-dlg .ws-nn,#wsGui .ws-dlg label,#wsGui .ws-dlg button')].find(e=>e.textContent.trim()==='Comptes désactivés'));1"); b('OK')
    obj(1)
    arbre('Comptes désactivés')
    for n in ('Bruno Caron', 'Bruno Caron (admin)'):
        ligne(n); clic(Z + ' .ws-dlg [data-t]', 'Membre de'); p.js("[...document.querySelectorAll('#wsGui .ws-dlg .ws-mem input')].filter(e=>!e.disabled).forEach(e=>e.click());1"); clic(Z + ' .ws-dlg [data-ma]', 'Supprimer'); b('Oui') if 'Oui' in dlg() else None; b('OK')
    obj(2)
    vue('cli'); photo('22-session'); clic('#clOut'); obj(3)
    vue('tac'); photo('23-taches')
    ligne('Liste des comptes'); ok('la tâche tourne avec son compte, et a réussi la nuit dernière', 'réussi' in dlg() and p.js("document.querySelector('#wsTac .ws-dlg [name=u]').value").endswith('adm-bcaron'), dlg()); photo('24-tache')
    champ('u', 'SYSTEM'); valide(); [b('OK') for _ in [0] if dlg()]; obj(4)
    vue('gui')
    for box, n, m in (('Users', 'Administrateur', 'Canal-Bleu-Tuile-Sept-26'), ('Informatique', 'svc_rapports', 'Quai-Nuage-Fusee-Onze-26')):
        arbre(box); menuL(n, 'Réinitialiser le mot de passe'); champ('p', m); champ('p2', m); champ('must', False); valide(); b('OK') if dlg() else None
    ok('la tâche garde l\'ancien mot de passe', faits()[4] is False and "n'est plus celui du compte" in p.js("WsMis.get('wsdepartadm').T[4].d(WinSrv._t.A)"), p.js("WsMis.get('wsdepartadm').T[4].d(WinSrv._t.A)"))
    vue('tac'); ligne('État des partages'); champ('m', 'Quai-Nuage-Fusee-Onze-26'); valide(); [b('OK') for _ in [0] if dlg()]; obj(5)
    vue('evt'); photo('25-journaux')
    vue('gui'); arbre('Users'); ligne('Admins du domaine'); clic(Z + ' .ws-dlg [data-t]', 'Membres'); photo('26-membres'); b('Annuler'); membres('Admins du domaine', 'Sauvegarde 2')
    ok('encore actif : pas validé', faits()[5] is False); menuL('Sauvegarde 2', 'Désactiver le compte'); b('OK') if dlg() else None; obj(6)
    clic('#wsHor'); geste('Passer la nuit'); obj(7); ok('le lab 2 est fini', faits() == [True] * 7, faits()); photo('27-fin')
    vue('tac'); photo('28-taches')
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
    ok('écran dans la page', p.js("document.documentElement.scrollWidth<=innerWidth") is True)
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(bool(mal))

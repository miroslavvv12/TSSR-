"""Une matinée au support, à l'écran : trier, prendre un ticket, changer de ticket, casser quelque chose, copier et remettre, reprendre après fermeture, finir, abandonner.

    python outils/tests/matinee_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700], flush=True)


T = lambda c: p.js('__T(%s)' % j(c))
txt = lambda s: T("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u2019', "'").replace('\u00a0', ' ').replace('\u202f', ' ')
VU = "[...document.querySelectorAll(%s)].find(b=>b.getClientRects().length)"


def quand(c, s=4):
    f = time.time() + s
    while time.time() < f:
        if T('!!(%s)' % c):
            return True
        time.sleep(.04)
    return False


def photo(n):
    if PHOTOS:
        time.sleep(.25)
        p.shot('%s/matin-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel):
    r = T("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')(%s)" % (VU % j(sel)))
    if r:
        ok('clic sur ' + sel, False, r)


def ecrit(sel, v):
    T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}))})(%s);1" % (j(v), VU % j(sel)))


def ios(dev, *cmds):
    T("NetLab.act(%s);1" % j(dev))
    for c in cmds:
        T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlWin .term-in input'));1" % j(c))
        time.sleep(.03)


def ouvre(garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    p.js("Porte.ouvre();1")
    if THEME:
        p.js("document.documentElement.dataset.theme=%s;1" % j(THEME))
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    T("navBtn('pme').click();1")


def trie(k, i, u):
    clic('[data-tou="%d"]' % k)
    clic('[data-pre="%d"]' % k)
    clic('[data-tri="%d:I:%d"]' % (k, i))
    clic('[data-tri="%d:U:%d"]' % (k, u))


p = cdp.Page(new=True)
try:
    p.size(L, H)
    ouvre()
    ok('la carte de la matinée est à l\'accueil', quand("document.querySelector('#pmPick [data-matin]')", 15) and 'Une matinée au support' in txt('.pm-carte'), txt('#pmPick'))
    T("PmeUI.matin(0,{s:0,c:['nom','verrou','vlan']});1")
    ok('8 h, un seul ticket, horloge et tableau', '8 h 00' in txt('.pm-hor') and T("document.querySelectorAll('.pm-lt').length") == 1 and 'P1' in txt('.pm-pr') and 'À savoir' in txt('.pm-avis'), txt('.pm-matin'))
    ok('rien ne nomme les causes', not any(x in T("pmPick.textContent") for x in ('VLAN 66', 'verrouillé', '192.168.10.45')), '')
    photo('debut')
    ok('pas de ticket pris sans priorité', T("document.querySelector('.pm-lt .actions [data-mk]').disabled") is True)
    trie(0, 2, 0)
    ok('trié : P3, limite à midi, et le temps a passé', 'P3' in txt('.pm-lh') and 'avant 12 h 00' in txt('.pm-lt') and '8 h 04' in txt('.pm-hor') and 'archives' in txt('.pm-lt'), txt('.pm-lt'))
    photo('trie')
    clic('[data-ma]')
    ok('premier indice, compté', 'majuscules' in txt('.pm-matin .hint') and T("PmeUI.S.m.am") == 1, txt('.pm-matin .hint'))
    clic('.pm-lt .actions [data-mk="0"]')
    ok('ticket pris : sa fiche, son message', 'C\'EST URGENT' in txt('#pmFiche .pm-msg') and T("PmeUI.S.m.k") == 0 and T("!!document.querySelector('#pmFiche [data-deb]')") is False, txt('#pmFiche'))
    ok('on arrive sur sa fiche', T("(r=>r.top>=0&&r.top<innerHeight/2)(pmFiche.getBoundingClientRect())") is True and T("!!document.activeElement.closest('#pmFiche')") is True, T("pmFiche.getBoundingClientRect().top"))
    ok('le deuxième ticket est arrivé', T("document.querySelectorAll('.pm-lt').length") == 2 and 'Paul Girard' in txt('.pm-lts'), txt('.pm-lts'))

    # ---------- sur le plan : la barre, le temps, une erreur ----------
    clic('.pm-cote [data-va="net"]')
    ok('la barre suit dans la colonne', quand("PmeUI.vue==='net'") and 'Sonia' in txt('#nlBrief .pm-mb') and 'À trier' in txt('#nlBrief .pm-mb'), txt('#nlBrief'))
    ok('les boutons Annuler sont retirés', T("document.querySelector('#nlUndo').getClientRects().length+[...document.querySelectorAll('.retour')].filter(x=>x.getClientRects().length).length") == 0)
    h = T("PmeUI.S.m.h")
    ios('SW-SIEGE', 'enable', 'show vlan brief', 'configure terminal')
    ok('un test coûte 2 minutes, le reste rien', T("PmeUI.S.m.h") == h + 2, T("PmeUI.S.m.h"))
    ios('SW-SIEGE', 'interface g0/2', 'shutdown')
    T("document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}));1")
    ok('Ctrl+Z ne répare rien', T("NetLab.N.devs['SW-SIEGE'].ifs['g0/2']?1:Object.keys(NetLab.N.devs['SW-SIEGE'].ifs).join()") is not None and T("CiscoSim._.runCfg(NetLab.N,NetLab.N.devs['SW-SIEGE']).split('GigabitEthernet0/2')[1].split('!')[0].includes('shutdown')") is True)
    ios('SW-SIEGE', 'end', 'show ip interface brief', 'show interfaces trunk', 'show mac address-table')
    ok('quelqu\'un appelle', quand("/appelle/.test((document.querySelector('#nlBrief .pm-mb')||{}).innerText)") and 'plus Internet' in txt('#nlBrief .pm-mb') and 'Regarde ce qui vient de changer' in txt('#nlBrief .pm-mb'), txt('#nlBrief .pm-mb'))
    photo('appel')
    ios('SW-SIEGE', 'configure terminal', 'interface g0/2', 'no shutdown', 'end')
    ok('réparé : l\'appel disparaît', quand("!/appelle/.test(document.querySelector('#nlBrief .pm-mb').innerText)"), txt('#nlBrief .pm-mb'))
    T("PmeUI.S.m.h=Math.max(PmeUI.S.m.h,20);1")
    ios('SW-SIEGE', 'show version')
    ok('le troisième ticket arrive pendant le travail', quand("/Nadia/.test(document.querySelector('#nlBrief .pm-mb').innerText)"), txt('#nlBrief .pm-mb'))

    # ---------- trier depuis la file, changer de ticket ----------
    clic('#nlBrief [data-mk="2"]')
    ok('un ticket pas trié renvoie à la file', T("PmeUI.vue===null&&!pmPick.hidden") is True and T("document.activeElement.closest('[data-l]').dataset.l") == '2', T("document.activeElement.outerHTML.slice(0,200)"))
    trie(2, 2, 2)
    clic('[data-l="2"] .actions [data-mk]')
    ok('on change de ticket', T("PmeUI.S.m.k") == 2 and 'Petit souci' in txt('#pmFiche .pm-msg'), txt('#pmFiche'))
    photo('file')

    # ---------- copier, casser, remettre ----------
    T("document.querySelector('[data-d=\"mc\"]').open=true;1")
    clic('[data-cop="SRV-WEB"]')
    ok('copie faite, le panneau reste ouvert', 'copie de' in txt('.pm-cop') and T("document.querySelector('[data-d=\"mc\"]').open") is True, txt('.pm-cop'))
    T("(L=>{L.fs&&(LinuxSim.exec(L,'sudo -k'),LinuxSim.exec(L,'sudo rm -r /etc/nginx'),L.pend&&LinuxSim.exec(L,'tssr'))})(PmeUI.P.L);1")
    ok('la configuration est supprimée', 'Aucun fichier' in T("LinuxSim.exec(PmeUI.P.L,'cat /etc/nginx/nginx.conf').out") or 'No such' in T("LinuxSim.exec(PmeUI.P.L,'cat /etc/nginx/nginx.conf').out"), T("LinuxSim.exec(PmeUI.P.L,'cat /etc/nginx/nginx.conf').out"))
    clic('[data-rem="SRV-WEB"]')
    clic('[data-rem="SRV-WEB"]')
    ok('remise après confirmation', 'http' in T("LinuxSim.exec(PmeUI.P.L,'cat /etc/nginx/nginx.conf').out"), T("LinuxSim.exec(PmeUI.P.L,'cat /etc/nginx/nginx.conf').out"))
    photo('copies')

    # ---------- réparer à la main, fermer le ticket par la fiche ----------
    clic('#pmFiche [data-q="0"]')
    clic('#pmFiche [data-hp="chemin"]')
    clic('.pm-cote [data-va="net"]')
    quand("PmeUI.vue==='net'")
    ios('SW-SIEGE', 'enable', 'show vlan brief', 'configure terminal', 'interface f0/2', 'switchport access vlan 10', 'end', 'write memory')
    clic('#nlBrief [data-ess]')
    ok('Nadia confirme, le délai s\'arrête', T("PmeUI.S.m.T[2].re!=null") is True and 'remarche depuis' in txt('#nlBrief .pm-mb'), txt('#nlBrief'))
    clic('#nlBrief [data-hv="chemin:oui"]')
    ecrit('#nlBrief [data-r="u"]', 'Bonjour, l\'intranet marche de nouveau. Si cela recommence, prévenez-moi.')
    clic('#nlBrief [data-env="fu"]')
    ecrit('#nlBrief [data-r="c"]', 'Le port f0/2 de SW-SIEGE était dans le VLAN 66 au lieu du VLAN 10.')
    ecrit('#nlBrief [data-r="a"]', 'Port remis dans le VLAN 10, configuration enregistrée.')
    ecrit('#nlBrief [data-r="v"]', 'La page de l\'intranet s\'ouvre chez Nadia.')
    clic('#nlBrief [data-env="fc"]')
    clic('#nlBrief [data-fin]')
    ok('ticket fermé, retour à la file', T("PmeUI.S.m.T[2].fh!=null&&PmeUI.S.t===null&&!pmPick.hidden") is True and 'fermé à' in txt('[data-l="2"]'), txt('#pmPick'))

    # ---------- fermer l'appli et reprendre ----------
    T("PmeUI.ecrit();1")
    h = T("PmeUI.S.m.h")
    ouvre('?garde')
    ok('reprise au même point', quand("document.querySelector('.pm-matin')", 15) and T("PmeUI.S.m.h") == h and 'fermé à' in txt('[data-l="2"]') and T("Retour.bloque") is True, txt('#pmPick'))
    ok('un ticket seul ne se prend pas pendant la matinée', T("document.querySelectorAll('[data-prend]').length") == 0)

    # ---------- finir : les deux autres par le moteur ----------
    r = T("""(()=>{const m=PmeUI.S.m,p=PmeUI.P,K=Tickets,M=Matin;for(const k of [1,0]){const t=m.T[k],c=K.cause(t);M.touche(p,m,k);M.presse(m,k);t.im=M.de(m,k).imp;t.ur=k?1:0;M.prend(p,m,k);K.get(t.id).cles.forEach(i=>K.demande(p,t,i));K.suppose(t,c.h,'oui');c.sol(p,t.w);Journal.suit(p,t);M.regarde(p,m);K.reessaie(p,t);M.essaye(m);t.rep={u:'Bonjour, tout marche de nouveau. Si cela recommence, prévenez-moi.',c:c.cause,a:c.fait,v:'<img src=x onerror=alert(1)> réessayé, ça marche',fu:1,fc:1};const f=M.ferme(p,m);if(!f.ok)return f.grave.join()}PmeUI.S.t=null;PmeUI.accueil();return ''})()""")
    ok('les deux autres tickets sont fermés', r == '', r)
    T("PmeUI.P.N.devs.IMP1.off=true;1")
    clic('[data-mfin]')
    ok('refus tant que quelque chose est cassé', 'ne peut pas finir' in txt('.pm-matin') and 'IMP1' in txt('.pm-matin'), txt('.pm-matin'))
    T("delete PmeUI.P.N.devs.IMP1.off;1")
    clic('[data-mfin]')
    b = txt('.pm-fin')
    ok('bilan : note, tableau, reproches précis', quand("document.querySelector('.pm-fin')") and 'sur 20' in b and 'Changé sans copie avant : SRV-DC1 : DNS' in b and 'urgence « Ce matin », donc P3' in b and 'Nadia Roux' in b, b)
    ok('compté comme guidé (un indice), 1 sur 11', 'Guidé' in b and '1 sur 11' in txt('#pmPick') and T("(PROG,S.pr['pme:matin']||[]).length") == 1, b[:200])
    ok('texte de l\'élève affiché sans être exécuté', T("document.querySelectorAll('.pm-fin img').length") == 0)
    photo('bilan')
    ok('les boutons Annuler reviennent', T("Retour.bloque") is False and T("document.body.classList.contains('sans-retour')") is False)
    ok('historique : trois lignes', T("PmeUI.S.h.filter(x=>x.q==='Toi').length") == 3)
    ok('rien ne dépasse en largeur', T("document.documentElement.scrollWidth<=innerWidth") is True)
    clic('.pm-fin [data-ok]')
    ok('retour aux tickets, la carte passe devant', T("pmPick.querySelector('.pm-main').firstElementChild.classList.contains('pm-carte')") is True and 'dernière note' in txt('.pm-carte'), txt('.pm-carte'))

    # ---------- abandonner ----------
    clic('.pm-carte [data-matin="1"]')
    ok('sans aide : pas d\'indice', T("PmeUI.S.m.seul") == 1 and T("document.querySelectorAll('[data-ma]').length") == 0 and T("PmeUI.S.m.s") != 0, txt('.pm-matin'))
    clic('[data-mstop]')
    clic('[data-mstop]')
    ok('abandon : l\'entreprise va bien, un ticket seul se prend', T("PmeUI.S.m===null&&!Tickets.sante(PmeUI.P).grave.length&&!!document.querySelector('[data-prend],[data-seul]')") is True)
    T("PmeUI.commence('intranet',0,{c:1,w:'nroux'});1")
    ok('ticket seul : pas d\'horloge, « Revenir au début » est là', T("document.querySelectorAll('.pm-mb,.pm-matin').length") == 0 and 'Revenir au début' in txt('#pmFiche'), txt('#pmFiche'))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))

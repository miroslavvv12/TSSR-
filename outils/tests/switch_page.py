"""Les quatre labs de sécurité des switchs joués à l'écran dans « Monter un réseau » : notion, trois niveaux d'aide, retour précis, port coupé, variante sans aide, preuves.

    python outils/tests/switch_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


js = lambda x: p.js('__T(%s)' % j(x))
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s))
clic = lambda s: js("(b=>b?(b.click(),true):'absent')(document.querySelector(%s))" % j(s))
visible = lambda s: js("(e=>!!(e&&e.getClientRects().length))(document.querySelector(%s))" % j(s))
buts = lambda: js("[...document.querySelectorAll('#nlBrief .nl-goals>li')].map(l=>l.classList.contains('ok')?'x':'-').join('')")
retour = lambda: js("[...document.querySelectorAll('#nlBrief .nl-ret')].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' / ')")
etat = lambda i: js("JSON.stringify((JSON.parse(localStorage.getItem('tssr2-netlab')).ex||{})[%s]||{})" % j(i))
DEBORDE = """(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const s of ['#nlBrief','#nlWin']){const z=document.querySelector(s);if(!z||!z.offsetParent)continue;const r=z.getBoundingClientRect().right;
  for(const e of z.querySelectorAll('*'))if(e.getClientRects().length&&!e.closest('.nl-tw')&&!e.closest('.sr-only')&&!e.closest('pre')&&e.getBoundingClientRect().right>r+1)o.push(s+' '+(e.className||e.tagName))}return o.slice(0,5).join()})()"""


def photo(n):
    if PHOTOS:
        time.sleep(.2)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def tape(app, lignes):
    """tape des commandes dans le terminal de l'appareil, comme au clavier"""
    js("NetLab.act(%s);1" % j(app))
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    for c in lignes.split(';'):
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlIn'));1" % j(c.strip()))


def cable(a, fa, b, fb):
    js("(()=>{const n=NetLab.N;n.links.push([%s]);return 1})()" % ','.join(map(j, (a, fa, b, fb))))


def sur_le_plan(i, a, b):
    """supprime le câble entre a et b avec l'outil « Supprimer » """
    js("(()=>{const k=NetLab.N.links.findIndex(l=>(l[0]===%s&&l[2]===%s)||(l[0]===%s&&l[2]===%s));NetLab.setTool('del');const e=document.querySelector('#nlSvg [data-link=\"'+k+'\"] .lkh'),r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,pointerId:1,button:0,clientX:r.x+r.width/2,clientY:r.y+r.height/2};e.dispatchEvent(new PointerEvent('pointerdown',o));e.dispatchEvent(new PointerEvent('pointerup',o));NetLab.setTool('sel');return 1})()" % (j(a), j(b), j(b), j(a)))
    ok('%s : le câble %s–%s est supprimé sur le plan' % (i, a, b), js("!NetLab.N.links.some(l=>(l[0]===%s&&l[2]===%s)||(l[0]===%s&&l[2]===%s))" % (j(a), j(b), j(b), j(a))))


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    ok('les quatre labs sont dans la liste', js("['l-snoop','l-dai','l-bpdu','l-psec'].every(i=>!!document.querySelector('#nlList [data-id=\"'+i+'\"]'))"))

    # ---------- DHCP snooping ----------
    js("NetLab.openEx('l-snoop');1")
    ok('la notion est ouverte la première fois, avec sa source', js("document.querySelector('#nlNot').open") is True and 'Port sûr' in txt('#nlNot') and 'swdhcp82' in js("document.querySelector('#nlNot a').href"), txt('#nlNot'))
    ok('à faire avant : deux labs', js("[...document.querySelectorAll('#nlBrief [data-pre]')].map(b=>b.dataset.pre).join()") == 'l-dhcp,trunk')
    ok('rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('snoop-depart')
    ok('au départ, rien n’est validé et aucun retour', buts() == '-------' and retour() == '', buts() + retour())
    tape('PC1', 'ipconfig /all')
    tape('SW1', 'enable;conf t;ip dhcp snooping vlan 10')
    ok('retour précis : il manque la commande globale', 'deux commandes' in retour() and buts() == 'x------', retour())
    ok('le retour ne compte pas comme une aide', '"h":0' in etat('l-snoop'), etat('l-snoop')[:200])
    photo('snoop-retour')
    tape('SW1', 'ip dhcp snooping')
    ok('objectif suivant, retour effacé', buts() == 'xx-----' and retour() == '', buts() + retour())
    tape('PC1', 'ipconfig /release;ipconfig /renew')
    ok('PC1 n’a plus d’adresse : le retour dit pourquoi', 'même celles de SRV1' in retour(), retour())
    js("NetLab.act('SW1');1")
    ok('le message du switch est dans son terminal', 'DHCP_SNOOPING_UNTRUSTED_PORT' in txt('#nlWin .term'), txt('#nlWin .term')[-400:])
    # trois niveaux d'aide
    G = "#nlBrief .nl-goals>li[data-i=\"2\"]"
    js("document.querySelector(%s).open=true;1" % j(G + '>details'))
    time.sleep(.1)
    ok('aide 1 : une question, sans la méthode ni la réponse', 'Par quel port' in txt(G) and 'trust' not in txt(G).replace('trusted', '') and '"h":1' in etat('l-snoop'), txt(G))
    js("document.querySelector(%s).open=true;1" % j(G + '>details>details'))
    time.sleep(.1)
    ok('aide 2 : la méthode, sans la commande', 'non sûrs' in txt(G) and 'ip dhcp snooping trust' not in txt(G) and '"h":1' in etat('l-snoop'), txt(G))
    js("document.querySelector(%s).open=true;1" % j(G + '>details>details>details'))
    time.sleep(.1)
    ok('aide 3 : la réponse, comptée plus fort', 'ip dhcp snooping trust' in txt(G) and '"h":2' in etat('l-snoop'), txt(G))
    ok('pas de renvoi vers un lab plus difficile', 'Inspection ARP' not in txt('#nlBrief .bq'), txt('#nlBrief .bq'))
    ok('rien ne dépasse, aides ouvertes', js(DEBORDE) == '', js(DEBORDE))
    photo('snoop-aides')
    tape('SW1', 'int g0/1;ip dhcp snooping trust;end')
    tape('SW2', 'enable;conf t;ip dhcp snooping;ip dhcp snooping vlan 10;int f0/1;ip dhcp snooping trust;end')
    ok('piège de l’option 82 expliqué', 'option 82' in retour() and buts() == 'xxx----', buts() + retour())
    photo('snoop-option82')
    tape('SW1', 'conf t;no ip dhcp snooping information option;end;show ip dhcp snooping binding')
    tape('PC1', 'ipconfig /renew')
    tape('PC2', 'ipconfig /renew')
    tape('SW1', 'show ip dhcp snooping binding;copy run start;')
    tape('SW2', 'copy run start;')
    ok('lab réussi avec aide', buts() == 'xxxxxxx' and visible('#nlDone') is True and 'Guidé' in txt('#nlPr') and 'piège' in txt('#nlDone'), buts() + txt('#nlDone'))
    js("NetLab.act('SW1');document.querySelector('#nlDone').scrollIntoView({block:'end'});1")
    photo('snoop-fini')

    # variante sans aide
    clic('#nlVar')
    ok('variante : autres valeurs, aucun indice', js("NetLab.N.v.v") != 10 and js("document.querySelectorAll('#nlBrief .nl-goals details').length") == 0 and js("document.querySelectorAll('#nlBrief .nl-goals .nl-nu').length") == 7 and buts() == '-------', txt('#nlBrief')[:300])
    ok('variante : la notion reste à portée, fermée', js("document.querySelector('#nlNot').open") is False)
    photo('snoop-variante')
    v = js("NetLab.N.v.v")
    tape('PC1', 'ipconfig /all')
    tape('SW1', 'enable;conf t;ip dhcp snooping;ip dhcp snooping vlan %d;no ip dhcp snooping information option;int g0/1;ip dhcp snooping trust;end' % v)
    tape('SW2', 'enable;conf t;ip dhcp snooping;ip dhcp snooping vlan %d;int f0/1;ip dhcp snooping trust;end;copy run start;' % v)
    tape('PC1', 'ipconfig /renew')
    tape('PC2', 'ipconfig /renew')
    tape('SW1', 'show ip dhcp snooping binding;copy run start;')
    ok('variante réussie sans aide : Autonome', buts() == 'xxxxxxx' and 'Autonome' in txt('#nlPr'), buts() + txt('#nlPr'))
    ok('deux preuves enregistrées, une par version', js("(S.pr['net:l-snoop']||[]).map(x=>(x.v||0)+':'+x.h).join()") == '0:2,1:0', js("JSON.stringify(S.pr['net:l-snoop'])"))
    clic('#nlGuide')
    ok('retour à la version guidée', js("(NetLab.N.v||{}).sans") in (None, 0) and js("document.querySelectorAll('#nlBrief .nl-goals details').length") > 0)
    clic('#nlNew')
    clic('#nlAide')
    ok('variante : afficher les aides, et elles comptent', js("document.querySelectorAll('#nlBrief .nl-goals details').length") > 0 and '"h":1' in etat('l-snoop'), etat('l-snoop')[:200])

    # ---------- Inspection ARP ----------
    js("NetLab.openEx('l-dai');1")
    tape('PC1', 'ping 192.168.10.254;arp -a')
    ok('PC1 voit la même adresse MAC que PC3', js("NetLab.N.devs.PC3.mac.replace(/\\./g,'').replace(/(..)(?!$)/g,'$1-')") in txt('#nlWin .term'), txt('#nlWin .term')[-300:])
    js("NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('R1');1")
    js("NetLab.INSP.arrete&&NetLab.INSP.arrete();1")
    ok('le trajet passe par PC3', js("NetLab.trace.t.etapes.map(e=>e.dev).join()").startswith('PC1,SW1,PC3,SW1,R1'), js("NetLab.trace.t.etapes.map(e=>e.dev).join()"))
    photo('dai-intercepte')
    js("NetLab.setTool('sel');1")
    tape('SW1', 'enable;show mac address-table;conf t;ip dhcp snooping;ip dhcp snooping vlan 10;int f0/24;ip dhcp snooping trust;end')
    ok('la table est vide : le retour le dit', 'pas encore dans la table' in retour(), retour())
    tape('PC1', 'ipconfig /renew')
    tape('PC2', 'ipconfig /renew')
    tape('SW1', 'conf t;ip arp inspection vlan 10;end')
    js("NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('R1');1")
    ok('ping bloqué : le switch qui jette est nommé', js("NetLab.trace.why").startswith('SW1 (port Gi0/1) jette la réponse ARP de R1'), js("NetLab.trace.why"))
    ok('l’ancienne réponse ARP n’est plus dans la table de PC1', js("!(NetLab.N.devs.PC1.arp||{})['192.168.10.254']") and js("!NetLab.trace.t.etapes[0].decide.some(x=>x.tab&&JSON.stringify(x.tab.lignes).includes('192.168.10.254\",\"00'))"), js("JSON.stringify([NetLab.trace.t.r.stop,NetLab.N.devs.PC1.arp])"))
    ok('même cause dans le retour', 'R1 est réglée à la main' in retour(), retour())
    photo('dai-coupe')
    js("NetLab.setTool('sel');1")
    tape('SW1', 'conf t;int range g0/1,f0/24;ip arp inspection trust;end')
    ok('PC1 et PC2 parlent à R1, l’imprimante est coupée', buts() == 'xxxx---' and 'IMP1 est réglée à la main' in retour(), buts() + retour())
    m = js("NetLab.N.devs.IMP1.mac")
    tape('SW1', 'conf t;arp access-list FIXES;permit ip host 192.168.10.40 mac host %s;exit;ip arp inspection filter FIXES vlan 10;end;show ip arp inspection statistics;copy run start;' % m)
    ok('lab réussi sans aide : Autonome', buts() == 'xxxxxxx' and 'Autonome' in txt('#nlPr'), buts() + txt('#nlPr') + retour())
    photo('dai-fini')

    # ---------- BPDU guard ----------
    js("NetLab.openEx('l-bpdu');1")
    tape('SW2', 'enable;show spanning-tree;conf t;int range f0/1-2,f0/5;spanning-tree portfast;spanning-tree bpduguard enable;end')
    ok('le port se coupe : message sous le plan', 'SW2 a coupé son port Fa0/5 : un switch est branché dessus' in txt('#nlMsg'), txt('#nlMsg'))
    ok('messages du switch dans son terminal', 'BLOCK_BPDUGUARD' in txt('#nlWin .term') and 'ERR_DISABLE' in txt('#nlWin .term'), txt('#nlWin .term')[-500:])
    ok('le voyant du port est rouge', js("(()=>{const k=NetLab.N.links.findIndex(l=>l[0]==='SW9'||l[2]==='SW9');return CiscoSim.ifStatus(NetLab.N,'SW2','FastEthernet0/5')[1]+' '+document.querySelectorAll('#nlSvg circle.dn').length})()").startswith('down ') and js("document.querySelectorAll('#nlSvg circle.dn').length") == 2, js("document.querySelectorAll('#nlSvg circle.dn').length"))
    photo('bpdu-coupe')
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='if'));1")
    ok('la liste des interfaces dit qui a coupé le port', 'coupée par le switch (bpduguard)' in txt('#nlWin'), txt('#nlWin')[:400])
    photo('bpdu-interfaces')
    tape('SW2', 'show interfaces status err-disabled;conf t;int f0/5;shutdown;no shutdown;end')
    ok('rallumé trop tôt : il se coupe de nouveau', 'coupée de nouveau' in retour() and 'a coupé son port' in txt('#nlMsg'), retour() + txt('#nlMsg'))
    sur_le_plan('BPDU guard', 'SW9', 'SW2')
    sur_le_plan('BPDU guard', 'PC3', 'SW9')
    js("NetLab.relie('PC3','SW2');1")
    f = js("(l=>l?(l[0]==='SW2'?l[1]:l[3]):'')(NetLab.N.links.find(l=>[l[0],l[2]].includes('PC3')))")
    ok('PC3 rebranché, retour sur la prise', f != 'FastEthernet0/5' and 'La prise de son bureau est Fa0/5' in retour() or f == 'FastEthernet0/5' and 'ne la rallume pas' in retour(), f + ' ' + retour())
    js("(()=>{const l=NetLab.N.links.find(l=>[l[0],l[2]].includes('PC3'));if(l[0]==='SW2')l[1]='FastEthernet0/5';else l[3]='FastEthernet0/5';return 1})()")
    tape('SW2', 'show clock')
    ok('cause enlevée, prise toujours coupée', 'ne la rallume pas tout seul' in retour(), retour())
    tape('SW2', 'conf t;int f0/5;shutdown;no shutdown;exit;int range f0/3-4,f0/6-24,g0/2;shutdown;end;copy run start;')
    ok('lab réussi', buts() == 'xxxxxxx', buts() + retour())
    photo('bpdu-fini')

    # ---------- Port-security ----------
    js("NetLab.openEx('l-psec');1")
    tape('SW1', 'enable;conf t;int f0/1;switchport port-security mac-address sticky;end')
    ok('l’interrupteur oublié', 'toute seule' in retour(), retour())
    tape('SW1', 'conf t;int f0/1;switchport port-security;int f0/2;switchport port-security;switchport port-security mac-address sticky;switchport port-security violation restrict;end')
    ok('deux prises protégées', buts() == 'xx----', buts() + retour())
    sur_le_plan('port-security', 'PC1', 'SW1')
    js("NetLab.relie('PC3','SW1');1")
    f = js("(l=>l?(l[0]==='SW1'?l[1]:l[3]):'')(NetLab.N.links.find(l=>[l[0],l[2]].includes('PC3')))")
    ok('PC3 arrive sur la prise de PC1, elle se coupe et le message le dit', f == 'FastEthernet0/1' and 'une machine non prévue y est branchée' in txt('#nlMsg') and 'no shutdown' not in txt('#nlMsg') and buts() == 'xxx---', f + txt('#nlMsg') + buts())
    photo('psec-violation')
    js("NetLab.annule();1")
    ok('« Annuler » débranche PC3', js("!NetLab.N.links.some(l=>[l[0],l[2]].includes('PC3'))"))
    js("NetLab.refait();1")
    sur_le_plan('port-security', 'PC3', 'SW1')
    js("NetLab.relie('PC1','SW1');1")
    ok('PC1 revenu, prise coupée : le retour le dit', 'Secure-shutdown' in retour(), retour())
    # quitter et revenir : l'état est gardé, même le port coupé
    js("NetLab.back();NetLab.openEx('l-psec');1")
    ok('après avoir quitté : le port est encore coupé', 'Secure-shutdown' in retour() and buts() == 'xxx---', buts() + retour())
    ok('la notion ne se rouvre pas toute seule', js("document.querySelector('#nlNot').open") is False)
    tape('SW1', 'enable;conf t;int f0/1;shutdown;no shutdown;end;show port-security;copy run start;')
    ok('lab réussi', buts() == 'xxxxxx', buts() + retour())
    photo('psec-fini')
    ok('rien ne dépasse à la fin', js(DEBORDE) == '', js(DEBORDE))

    # un ancien lab garde ses deux niveaux d'aide
    js("NetLab.openEx('l-stp');1")
    ok('ancien lab : deux niveaux, pas de notion', js("!document.querySelector('#nlNot')&&document.querySelectorAll('#nlBrief .nl-goals>li:first-child details').length") == 2)
    # comparaison d'une vraie configuration
    js("NetLab.openEx('l-snoop');document.querySelector('#nlCmp').click();1")
    ok('la comparaison s’ouvre', js("!!document.querySelector('dialog[open],.cm-dlg,[class*=cmp]')"))
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

"""Ce qui bloque : on rate vraiment un objectif, et on lit le savoir-faire que l'appli met en cause.

    python outils/tests/cause_page.py DOSSIER [LARGEUR HAUTEUR THEME PHOTOS]
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
L, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
THEME, PHOTOS = (sys.argv[4], sys.argv[5]) if len(sys.argv) > 5 else ('light', '')
cdp.HERE = d
mal = 0
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


T = lambda c: p.js('__T(%s)' % j(c))
att = lambda ms: p.js("new Promise(r=>setTimeout(()=>r(1),%d))" % ms)
txt = lambda s: (p.js("(document.querySelector(%s)||{}).textContent||''" % j(s)) or '').replace('\u00a0', ' ').replace('\u202f', ' ')
bl = lambda: json.loads(T("JSON.stringify(S.bl.map(b=>b.s+' '+b.g+':'+b.id))"))
bq = lambda page: txt(page + ' .bq')
visible = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % j(s))


def photo(n):
    if PHOTOS:
        time.sleep(.15)
        p.shot('%s/cause-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def ouvre(prep='', garde_='?garde'):
    if prep:
        p.js(prep + ';1')
    p.go('file:///' + d + '/essai.html' + garde_)
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs','winsrv','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")


def va(g, i):
    T("actOuvre('%s','%s');1" % (g, i))
    att(300)


def tape(sel, *cmds):
    for c in cmds:
        p.js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('%s'));1" % (j(c), sel))
    att(60)


def app(i):
    """Lab Cisco : choisit un appareil par le bouton d'un objectif, ou par son nom dans le schéma."""
    p.js("(b=>b.click())([...document.querySelectorAll('#ciTasks .ci-devb')].find(b=>b.dataset.v===%s));1" % j(i))


def aide(ol, i, n):
    for _ in range(n):
        p.js("document.querySelector('%s li[data-i=\"%d\"] .hb').click();1" % (ol, i))
    att(60)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.c('Emulation.setEmulatedMedia', features=[{'name': 'prefers-color-scheme', 'value': THEME}])
    ouvre(garde_='')
    ok('au départ : aucun blocage', bl() == [] and T("bloqListe()") == '')

    # ---- 1. le cas du cahier : le routage entre VLAN échoue parce que le trunk a été sauté
    va('cisco', 'ros')
    app('SW1')
    tape('#ciIn', 'enable', 'conf t', 'vlan 10', 'vlan 20', 'int f0/1', 'switchport mode access', 'switchport access vlan 10', 'int f0/2', 'switchport mode access', 'switchport access vlan 20')
    app('PC1')
    tape('#ciIn', 'ping 192.168.20.1')
    ok('un test qui échoue au début ne dit rien : la suite n’est pas commencée', bq('#cisco') == '' and bl() == [], [bq('#cisco'), bl()])
    app('R1')
    tape('#ciIn', 'enable', 'conf t', 'int g0/0', 'no shutdown', 'int g0/0.10', 'encapsulation dot1q 10', 'ip address 192.168.10.254 255.255.255.0', 'int g0/0.20', 'encapsulation dot1q 20', 'ip address 192.168.20.254 255.255.255.0')
    app('PC1')
    tape('#ciIn', 'ping 192.168.20.1')
    t = bq('#cisco')
    ok('trunk sauté, le ping échoue : l’appli nomme le trunk', 'Ce qui bloque : faire passer plusieurs VLAN dans un seul lien (trunk).' in t and 'objectif 2' in t and 'avant de « faire communiquer des VLAN »' in t, [t, txt('#ciOut')[-300:], txt('#ciTasks')[:200]])
    ok('le message est sous l’objectif 2, et se voit', visible('#ciTasks li[data-i="1"] .bq'))
    ok('elle renvoie à un exercice de trunk', p.js("document.querySelector('#cisco .bq [data-bq]').dataset.bq") in ('cisco|trunk', 'net|trunk'), p.js("document.querySelector('#cisco .bq [data-bq]').dataset.bq"))
    ok('le blocage est noté', bl() == ['trunk cisco:ros'], bl())
    photo('trunk')
    p.js("document.querySelector('#cisco .bq [data-bq]').click();1"); att(350)
    ok('le bouton ouvre l’exercice de trunk', 'runk' in txt('#ciTitle') + txt('#nlBrief h2'), txt('#ciTitle'))
    va('cisco', 'ros')
    ok('au retour, le travail est gardé', p.js("[...document.querySelectorAll('#ciTasks li')].map(l=>+l.classList.contains('ok')).join('')").startswith('10111'), p.js("[...document.querySelectorAll('#ciTasks li')].map(l=>+l.classList.contains('ok')).join('')"))
    T("go('comp');1"); att(120)
    t = txt('#cpBody .cp-bq')
    ok('« Mes compétences » le dit en tête', 'Ce qui te bloque' in t and '(trunk)' in t and 'aujourd' in t and 'Router-on-a-stick' in t, t)
    photo('competences')
    va('cisco', 'ros')
    app('SW1')
    tape('#ciIn', 'end', 'conf t', 'int g0/1', 'switchport mode trunk')
    ok('trunk posé seul, sans ouvrir la réponse : le message disparaît, et ce n’est plus un blocage', not visible('#cisco .bq') and bl() == [], bl())
    app('PC1')
    tape('#ciIn', 'ping 192.168.20.1')
    ok('le ping passe', p.js("document.querySelector('#ciTasks li[data-i=\"6\"]').classList.contains('ok')"))
    app('R1')
    tape('#ciIn', 'end', 'show ip route', 'copy run start', '')
    app('SW1')
    tape('#ciIn', 'end', 'copy run start', '')
    ok('lab fini sans aide', p.js("[...document.querySelectorAll('#ciTasks li')].every(l=>l.classList.contains('ok'))") and T("S.pr0>0&&Object.values(preuves()).flat().some(p=>p.g==='cisco'&&p.id==='ros'&&p.h===0)"), txt('#ciProg'))
    T("S.bl=[{d:today(),s:'trunk',g:'cisco',id:'ros'}];1")
    ok('un lab réussi sans aide lève aussi ses anciens blocages', T("Object.keys(bloqActifs()).length") == 0)

    # ---- 2. la même chose dans « Monter un réseau »
    N = T("""(()=>{const X=NetExos,e=X.E.find(x=>x.id==='ros'),v=X.vals(e),N=X.start(e,v),s=e.f(v).sol;s.cli.SW1=s.cli.SW1.map(c=>c==='switchport mode trunk'?'switchport mode access':c);X.apply(N,s);return JSON.stringify(N)})()""")
    ouvre("localStorage.setItem('tssr2-netlab',JSON.stringify({ex:{ros:{net:%s,h:0,vu:0}},free:[]}))" % N, '?garde')
    T("S.bl=[];1")
    va('net', 'ros')
    etat = p.js("[...document.querySelectorAll('.nl-goals>li')].map(l=>+l.classList.contains('ok')).join('')")
    ok('réseau : tout est fait, sauf le trunk', etat[5] == '0' and etat[6] == '1' and etat[7] == '0', etat)
    p.js("document.querySelector('#netlab .chip[data-t=ping]').click();1"); att(60)
    for a in ('PC1', 'PC2'):
        x, y = p.js("(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('#nlSvg .dv[data-id=%s]').getBoundingClientRect())" % a)
        for t_ in ('mousePressed', 'mouseReleased'):
            p.c('Input.dispatchMouseEvent', type=t_, x=x, y=y, button='left', clickCount=1)
        att(80)
    ok('réseau : l’outil « Tester » échoue, l’appli nomme le trunk', '(trunk)' in bq('#netlab') and bl() == ['trunk net:ros'], [bq('#netlab'), bl()])
    T("S.bl=[];1")
    p.js("document.querySelector('#netlab .bq').remove();1")
    p.js("document.querySelector('.nl-goals li[data-i=\"7\"]>details').open=true;1"); att(60)
    ok('un indice seul ne note pas de blocage', bl() == [], bl())
    p.js("document.querySelector('.nl-goals li[data-i=\"7\"] .nl-sol').open=true;1"); att(120)
    t = bq('#netlab')
    ok('réseau : la réponse d’un résultat (« PC1 et PC2 communiquent ») renvoie au trunk', '(trunk)' in t and p.js("!!document.querySelector('.nl-goals li[data-i=\"5\"] .bq')"), [t, bl()])
    photo('reseau')

    # ---- 3. on remonte au prérequis, sur des faits seulement
    ouvre("localStorage.clear()", '')
    H_ = lambda g, i, n: T("(e=>{const D=document.createElement('div');D.innerHTML=bloqHtml('%s','%s',%d,objSav('%s','%s',%d));return D.textContent.replace(/\\u00a0|\\u202f/g,' ')})()" % (g, i, n, g, i, n))
    ok('rien de prouvé, rien de raté : la cause reste le savoir-faire de l’objectif', 'Ce qui bloque : faire passer plusieurs VLAN' in H_('cisco', 'ros', 1), H_('cisco', 'ros', 1))
    T("SAVI.vlan.Q.slice(0,5).forEach((x,i)=>{S.srs[qKey(x)]=[i<2?1:0,today()]});1")
    t = H_('cisco', 'ros', 1)
    ok('40 % aux questions sur les VLAN : elle remonte aux VLAN et donne le fait', 'Ce qui bloque : séparer un réseau avec des VLAN' in t and '40 %' in t and 'Mais il faut d' in t, t)
    T("S.srs={};bloqNote('net','vlan','vlan');1")
    t = H_('cisco', 'ros', 1)
    ok('bloqué sur les VLAN aujourd’hui : elle remonte aussi, avec le jour et l’exercice', 'séparer un réseau avec des VLAN' in t and 'aujourd' in t and 'Monter un réseau' in t, t)
    T("PREUVE('cisco','vlan',0);1")
    ok('VLAN réussi sans aide depuis : on ne remonte plus', 'Ce qui bloque : faire passer' in H_('cisco', 'ros', 1), H_('cisco', 'ros', 1))
    T("S.bl=[{d:today()-31,s:'vlan',g:'net',id:'trunk'}];1")
    ok('un blocage de plus de 30 jours ne compte plus', T("Object.keys(bloqActifs()).length") == 0)
    T("S.bl=[];S.pr={};1")
    ok('la cause est le sujet même du lab : pas de message inutile', H_('cisco', 'trunk', 2) == '' and H_('cisco', 'ros', 3) == '')
    r = json.loads(T("JSON.stringify(Object.keys(REF.objectifs).filter(k=>{const i=k.indexOf(':'),g=k.slice(0,i),id=k.slice(i+1);return REF.objectifs[k].split(' ').some((x,n)=>{if(x==='-'||x==='diag')return false;const h=bloqHtml(g,id,n,x);return/undefined|NaN|null/.test(h)||(h.match(/data-bq=\"([^\"]+)/)||[]).slice(1).some(b=>REF.jamais.includes(b.replace('|',':'))||actPanne({g:b.split('|')[0],id:b.split('|')[1]}))})}))"))
    ok('tous les objectifs : phrase complète, jamais de renvoi vers une panne ou un exercice à éviter', r == [], r)

    # ---- 4. une panne ne donne pas sa cause avant d'être réparée
    T("S.bl=[];S.blp={};S.pr={};1")
    va('cisco', 'dep2')
    aide('#ciTasks', 4, 2)
    ok('panne : aucun message, seule la méthode de diagnostic est notée', bq('#cisco') == '' and bl() == ['diag cisco:dep2'], [bq('#cisco'), bl()])
    ok('« Mes compétences » ne nomme pas la cause non plus', 'runk' not in T("(e=>{const D=document.createElement('div');D.innerHTML=bloqListe();return D.textContent})()"))
    T("PREUVE('cisco','dep2',2);1")
    ok('panne réparée : la cause est notée', bl() == ['diag cisco:dep2', 'trunk cisco:dep2'], bl())
    t = T("BLOQUE.fin('cisco','dep2')")
    ok('et l’appli dit quoi travailler', '(trunk)' in t and 'besoin de la réponse' in t, t)

    # ---- 5. Linux, Windows Server, fenêtres Windows, atelier
    T("S.bl=[];S.blp={};S.pr={};1")
    va('linux', 'disque')
    aide('#lxTasks', 3, 2)
    ok('Linux : la méthode ne note rien', bl() == [], bl())
    aide('#lxTasks', 3, 1)
    ok('Linux : disque monté mais droits ratés, renvoi aux droits', 'droits d’un fichier Linux' in bq('#linux').replace("'", '’') and bl() == ['lxdroits linux:disque'], [bq('#linux'), bl()])
    photo('linux')
    va('ws', 'wsjoint')
    aide('#wsTasks', 0, 3)
    ok('Windows Server : poste qui ne trouve pas le domaine, renvoi au DNS, dans un lab Windows Server', 'résoudre les noms' in bq('#winsrv') and p.js("document.querySelector('#winsrv .bq [data-bq]').dataset.bq") == 'ws|wsdns', [bq('#winsrv'), bl()])
    photo('winsrv')
    va('ws', 'bilan')
    aide('#wsTasks', 4, 2)
    ok('mission d’annuaire : la solution d’un objectif d’un autre savoir-faire est notée aussi', bl()[-1] == 'sessions ws:bilan', bl())
    va('fenetres', 's4')
    for _ in range(2):
        p.js("document.querySelector('#drt [data-hint]').click();1"); att(80)
    ok('fenêtres Windows : renvoi à la préparation du serveur', 'réparer un serveur' in bq('#drt'), [bq('#drt'), bl()])
    va('atelier', 'l3')
    p.js("ECF_OPEN('l3','trunk');1"); att(200)
    for _ in range(3):
        p.js("document.querySelector('.ecf-step[data-id=trunk] [data-a=hint]').click();1"); att(60)
    p.js("document.querySelector('.ecf-step[data-id=trunk] [data-a=sol]').click();1"); att(120)
    ok('atelier : solution du trunk ouverte, renvoi au trunk', '(trunk)' in bq('#atelier'), [bq('#atelier'), bl()])
    photo('atelier')

    # ---- 6. hors des labs
    # examen blanc : un trunk raté dans ce qui est collé compte ; ce qui n'est pas collé ne prouve rien
    T("S.bl=[];S.pr={};1")
    va('exb', 'e1:pt')
    p.js("""(()=>{const q=s=>document.querySelector('#exb '+s);if(q('[data-a=back]'))q('[data-a=back]').click();q('[data-a=open][data-id=e1]').click();for(const a of ['start','start','end','end'])q('[data-a='+a+']').click();q('[data-a=ptgo]').click()})();1""")
    ok('examen, rien de collé : aucun blocage inventé', bl() == [], bl())
    p.js("""(()=>{const q=s=>document.querySelector('#exb '+s);document.querySelectorAll('#exb .exb-pta').forEach(e=>{e.value='hostname X\\ninterface GigabitEthernet0/1\\n switchport mode access\\n';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});q('[data-a=ptgo]').click()})();1""")
    r = bl()
    ok('examen, configuration fausse collée : le trunk et les sous-interfaces sont notés', 'trunk exb:e1:pt' in r and 'intervlan exb:e1:pt' in r, r)
    # examen de l'atelier, rendu avec une seule réponse fausse
    T("S.bl=[];1")
    va('atelier', 'l3')
    p.js("(()=>{const q=s=>document.querySelector('#atelier '+s);q('.ecf-exo').open=true;q('[data-a=exam]').click();q('[data-a=exam]').click();q('[data-a=fin]').click();q('[data-a=fin]').click()})();1"); att(150)
    ok('examen de l’atelier rendu vide : aucun blocage inventé', bl() == [], bl())
    ok('examen de l’atelier : il se termine et montre son bilan', 'Examen terminé en' in txt('#atelier').replace('\u2019', "'"), txt('#atelier')[:300])
    p.js("(()=>{const q=s=>document.querySelector('#atelier '+s);const r=q('[data-a=reset]');r.click();q('[data-a=reset]').click();q('.ecf-exo').open=true;q('[data-a=exam]').click();q('[data-a=exam]').click()})();ECF_OPEN('l3','trunk');1"); att(200)
    p.js("(()=>{const c=document.querySelector('.ecf-step[data-id=trunk]');c.querySelectorAll('textarea,input[type=text]').forEach(e=>{e.value='interface g0/1\\nswitchport mode access';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});c.querySelector('[data-a=vf]').click();const q=s=>document.querySelector('#atelier '+s);q('[data-a=fin]').click();q('[data-a=fin]').click()})();1"); att(150)
    ok('examen de l’atelier, trunk faux : seul le trunk est noté', bl() == ['trunk atelier:l3'], bl())
    T("S.bl=[];1")
    # examen d'une mission Windows rendu sans rien faire
    va('fenetres', 'm6')
    for a_ in ('exgo', 'exgo', 'exend'):
        p.js("document.querySelector('#drt [data-%s]').click();1" % a_); att(80)
    ok('examen d’une mission rendu : les tâches fausses sont notées une seule fois', bl() == ['partage fenetres:m6'] and 'Examen terminé' in txt('#drt'), bl())
    T("S.bl=[];S.pr={};1")
    T("(b=>{go('dep');depStart(DEP.findIndex(x=>x.id==='dns'));dep.pts=b;depEnd()})(45);1")
    ok('dépannage à 45 points : blocage noté', bl() == ['dns dep:dns'], bl())
    T("BLOQUE.note('exb','e3:pt',['nat','ospf']);1")
    ok('examen : un blocage par savoir-faire raté', bl()[1:] == ['nat exb:e3:pt', 'ospf exb:e3:pt'], bl())
    T("go('comp');compRender();1")
    ok('la liste reste courte : trois au plus', p.js("document.querySelectorAll('#cpBody .cp-bq li').length") == 3)
    T("for(let i=0;i<200;i++)S.bl.push({d:today(),s:'nat',g:'net',id:'x'+i});bloqNote('net','nat','nat');1")
    ok('le journal des blocages ne grossit pas sans fin', T("S.bl.length") == 80)
    ok('aucune erreur de script', not (p.js('__er.join(" / ")') or p.errs()), [p.js('__er.join(" / ")'), p.errs()])
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)

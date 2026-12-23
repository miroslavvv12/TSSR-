"""Test de la sauvegarde : départ à zéro, copies, export et import, adaptation du format, mémoire pleine.

    python outils/tests/sauvegarde.py DOSSIER    (dossier construit, avec sa page essai.html)
"""
import json, os, re, sys, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
import cdp
d = os.path.abspath(sys.argv[1]).replace('\\', '/')
cdp.HERE = d
rates = 0


def bien(nom, ok, detail=''):
    global rates
    rates += ok is not True
    print(('ok    ' if ok is True else 'ÉCHEC ') + nom + ('' if ok is True else ' : ' + str(detail or ok)[:300]))


# Une copie de la page avec un format 2 factice : elle sert à tester l'adaptation, qui n'existe pas encore pour de vrai.
page = open(d + '/essai.html', encoding='utf-8', newline='').read()
for nom, etape in (('format2', "{2:d=>{const e=JSON.parse(d['tssr2-entrainement']);e.neuf=e.goal+1;d['tssr2-entrainement']=JSON.stringify(e);return d}}"),
                   ('format2casse', "{2:d=>{d['tssr2-entrainement']='{abîmé';return d}}")):
    t, n = re.subn(r"FORMAT=1,ETAPES=\{/\*.*?\*/\};", lambda m: 'FORMAT=2,ETAPES=' + etape + ';', page, count=1)
    assert n == 1
    open('%s/%s.html' % (d, nom), 'w', encoding='utf-8', newline='').write(t)

p = cdp.Page(new=True)
p.k.settimeout(25)
p.size(1366, 768)
u = 'file:///' + d + '/'
lit = lambda k: p.js("localStorage.getItem('%s')" % k)
try:
    p.go(u + 'essai.html')
    p.js("localStorage.setItem('tssr-entrainement','ANCIEN');localStorage.setItem('tssr-sync','ANCIEN');1")
    p.go(u + 'essai.html?garde')
    bien('les anciennes données ne sont ni lues, ni effacées', lit('tssr-entrainement') == 'ANCIEN' and p.js("__T('S.score.quiz===undefined')"), p.js("__T('JSON.stringify(S.score)')"))
    bien('rien n\'est enregistré tant qu\'on n\'a rien fait', lit('tssr2-entrainement') is None, lit('tssr2-entrainement'))
    p.js("Porte.ouvre();__T(\"S.goal=30;tally('quiz',true);save()\");1")
    p.js("localStorage.setItem('tssr2-linux','{\"labs\":{\"a\":{\"n\":2}}}');localStorage.setItem('tssr2-exb','{\"e\":{}}');localStorage.setItem('tssr2-lab-fam','vlan');1")
    code = p.js("__T('syncExport()')")
    bien('le code commence par TSSR2z:', code.startswith('TSSR2z:'), code[:30])
    bien('une copie se fait', p.js("PROG.copie()"))
    # Import sur une progression différente, par l'interface
    p.js("__T('S.goal=10;save()');localStorage.setItem('tssr2-linux','{}');go('quiz','bilan');document.querySelector('#syncOpen').click();document.querySelector('#syncIn').value=%s;1" % json.dumps(code))
    p.js("document.querySelector('#syncImp').click();1")
    time.sleep(.4)
    bien('l\'import demande confirmation', p.js("/Clique encore/.test(document.querySelector('#syncMsg').textContent)&&JSON.parse(localStorage.getItem('tssr2-entrainement')).goal===10"), p.js("document.querySelector('#syncMsg').textContent"))
    p.ev = []
    p.js("document.querySelector('#syncImp').click();1")
    time.sleep(2.5)
    p.go(u + 'essai.html?garde')
    bien('l\'import remet tout', p.js("JSON.parse(localStorage.getItem('tssr2-entrainement')).goal===30&&JSON.parse(localStorage.getItem('tssr2-linux')).labs.a.n===2&&localStorage.getItem('tssr2-lab-fam')==='vlan'&&!!localStorage.getItem('tssr2-exb')"))
    bien('l\'ancienne progression est dans les copies', p.js("PROG.copies().some(x=>x.note==='avant un import')"))
    dit = lambda t: p.js("PROG.decode(%s).then(()=>'accepté',e=>e.message)" % json.dumps(t))
    bien('un code de l\'ancienne appli est refusé et expliqué', 'ancienne appli' in dit('TSSRz1:H4sIAAAA'), dit('TSSRz1:H4sIAAAA'))
    bien('un code coupé est refusé', 'pas reconnu' in dit(code[:200]), dit(code[:200]))
    mal = p.js("(()=>{const o={v:2,format:1,date:'2026-12-23',cles:{'tssr2-linux':'{pas du JSON'}};return 'TSSR2:'+btoa(JSON.stringify(o))})()")
    bien('un contenu abîmé est refusé', 'abîmée' in dit(mal), dit(mal))
    # Nouveau format
    avant = p.js("JSON.stringify(PROG.photo())")
    p.go(u + 'format2casse.html?garde')
    bien('adaptation ratée : message, et rien de perdu', p.js("!!document.querySelector('#arret')") and p.js("JSON.stringify(PROG.photo())") == avant and lit('tssr2-format') == '1')
    p.js("Porte.ouvre();__T('S.goal=5;save()');1")
    bien('adaptation ratée : l\'appli n\'écrit plus rien', p.js("JSON.stringify(PROG.photo())") == avant)
    p.shot(d + '/arret.png')
    p.go(u + 'format2.html?garde')
    bien('adaptation réussie', p.js("JSON.parse(localStorage.getItem('tssr2-entrainement')).neuf") == 31 and lit('tssr2-format') == '2')
    bien('la copie d\'avant la mise à jour est exacte', json.loads(lit('tssr2-avant-maj'))['cles'] == json.loads(avant))
    p.go(u + 'essai.html?garde')
    bien('ancienne appli sur des données plus récentes : elle s\'arrête', p.js("/trop ancienne/.test((document.querySelector('#arret')||{}).textContent)"))
    # Restauration de la copie d'avant la mise à jour, dans la nouvelle version
    p.go(u + 'format2.html?garde')
    p.js("Porte.ouvre();__T('S.goal=77;save()');PROG.remplace(PROG.avantMaj(),'avant une restauration').then(()=>1,()=>0);1")
    time.sleep(2.5)
    p.go(u + 'format2.html?garde')
    bien('revenir à la copie d\'avant la mise à jour', p.js("JSON.parse(localStorage.getItem('tssr2-entrainement')).neuf") == 31)
    # Mémoire pleine : la progression passe avant les copies
    p.go(u + 'essai.html')
    p.js("Porte.ouvre();__T(\"S.goal=30;tally('quiz',true);save()\");PROG.copie('une').then(()=>PROG.copie('deux'))")
    p.js("(()=>{let n=1<<20,i=0;while(n>16)try{Porte.ecrit('bourre'+i++,'x'.repeat(n))}catch(e){n>>=1}})()")
    p.js("__T(\"S.dp=[{t:'y'.repeat(600)}];save()\");1")
    bien('mémoire pleine : la progression s\'enregistre quand même', p.js("(JSON.parse(localStorage.getItem('tssr2-entrainement')).dp||[]).length===1"))
    p.js("__T(\"S.dp=[{t:'y'.repeat(900000)}];save()\");1")
    bien('vraiment pleine : l\'appli prévient', p.js("/mémoire du navigateur est pleine/.test((document.querySelector('#toast')||{}).textContent)"))
    # Remise à zéro
    p.go(u + 'essai.html')
    p.go(u + 'essai.html?garde')  # sans « garde », la page de test vide tout à chaque ouverture
    p.js("Porte.ouvre();__T(\"S.goal=30;tally('quiz',true);save()\");localStorage.setItem('tssr2-droits','{}');PROG.efface(false).then(()=>1);1")
    time.sleep(2.5)
    p.go(u + 'essai.html?garde')
    bien('tout remettre à zéro, avec une copie', p.js("Object.keys(PROG.photo()).length===0&&PROG.copies()[0].note==='avant la remise à zéro'"), p.js("JSON.stringify(Object.keys(PROG.photo()))"))
finally:
    cdp.ferme()
print('TOUT EST BON' if not rates else '%d ÉCHEC(S)' % rates)
sys.exit(1 if rates else 0)

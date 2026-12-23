"""Du code piégé tapé dans chaque champ, puis importé dans la progression, doit rester du texte.

    python outils/tests/securite.py DOSSIER     (DOSSIER contient essai.html, voir page_de_test.py)

La page de test n'a pas la politique de sécurité : on vérifie ici l'échappement tout seul. La politique, elle, est vérifiée par hors_ligne.py.
"""
import json, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

d = os.path.abspath(sys.argv[1]).replace('\\', '/')
cdp.HERE = d
PIEGE = "\"'><img class=xss src=x onerror=\"window.__perce=(window.__perce||0)+1\">"
OUTILS = """const PI=%s,att=t=>new Promise(r=>setTimeout(r,t)),vus=()=>document.querySelectorAll('img.xss').length||window.__perce;
const onglets=[...document.querySelectorAll('#navPages [data-tab]')],sec=()=>[...document.querySelectorAll('.pane .wrap>section')].find(x=>!x.hidden);
const ou=()=>[...document.querySelectorAll('img.xss')].map(e=>{const c=[];for(let x=e.parentElement;x&&c.length<5;x=x.parentElement)c.unshift(x.id?'#'+x.id:x.tagName.toLowerCase()+(x.className&&x.className.split?'.'+x.className.split(' ')[0]:''));return c.join(' > ')}).filter((x,i,L)=>L.indexOf(x)===i).slice(0,8).join(' | ');
const nom=b=>b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:'');""" % json.dumps(PIEGE)
TAPE = "(async()=>{" + OUTILS + """
  const o=[];let champs=0,clics=0;
  const remplit=async s=>{for(const i of s.querySelectorAll('input:not([type=checkbox],[type=radio],[type=file],[type=range],[type=number],[type=time]),textarea')){if(i.readOnly||i.disabled)continue;champs++;i.value=PI;
    for(const t of ['input','change'])i.dispatchEvent(new Event(t,{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));if(i.form)i.form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}await att(15)};
  for(const b of onglets){b.click();await att(60);const s=sec();if(!s)continue;
    const carte=s.querySelector('.labpick .sc,.sclist .sc,.sc');if(carte)carte.click();await att(60);
    await remplit(s);
    const B=[...s.querySelectorAll('button')].filter(x=>!x.disabled&&!/Import|Restaurer|effacer|zéro|Télécharger|Enregistrer un fichier|Mettre à jour/i.test(x.textContent)).slice(0,60);
    for(const x of B){if(!x.isConnected)continue;clics++;try{x.click()}catch(e){}if(clics%12===0)await remplit(s);if(vus()){o.push(nom(b)+' après « '+x.textContent.trim().slice(0,40)+' »');document.querySelectorAll('img.xss').forEach(e=>e.remove());window.__perce=0}}
    await remplit(s);await att(30);if(vus()){o.push(nom(b)+' '+ou());document.querySelectorAll('img.xss').forEach(e=>e.remove());window.__perce=0}}
  return JSON.stringify([champs,clics,[...new Set(o)]])})()"""
# Toute la progression contient le piège : dans chaque texte, et comme nom de chaque rubrique
IMPORTE = "(async()=>{" + OUTILS + """
  let n=0;const sale=(x,p)=>{if(typeof x==='string'){n++;return p===1?x+PI:x}if(typeof x==='number'&&p===3){n++;return x+PI}if(!x||typeof x!=='object')return x;if(Array.isArray(x))return x.map(y=>sale(y,p));
    const r={};for(const k in x)r[k]=sale(x[k],p);if(p===2){const k=Object.keys(x)[0];if(k!==undefined){r[k+PI]=r[k];n++}}return r};
  const F=PROG.photo(),over={};for(const k in F){if(k===PROG.nom('lab-fam')){over[k]=F[k]+PI;continue}try{over[k]=JSON.stringify(sale(JSON.parse(F[k]),PASSE))}catch(e){}}
  const c=await PROG.code(over);await PROG.remplace(await PROG.decode(c),'essai').catch(e=>{throw e});return n})()"""
VISITE = "(async()=>{" + OUTILS + """
  const o=[];await Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens']);
  if(vus()){o.push('ouverture '+ou());document.querySelectorAll('img.xss').forEach(e=>e.remove());window.__perce=0}
  for(const b of onglets){try{b.click()}catch(e){}await att(50);if(vus()){o.push(nom(b)+' '+ou());document.querySelectorAll('img.xss').forEach(e=>e.remove());window.__perce=0}}
  return JSON.stringify([onglets.length,o])})()"""
echecs = 0
p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    U = 'file:///' + d + '/essai.html'
    p.go(U)
    p.js("Porte.ouvre();Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens']).then(()=>1)")
    # de quoi remplir les pages : erreurs, signalements, dossier professionnel, fiches d'intervention
    r = p.js("""__T(`(()=>{const q=QUIZ[0];S.reports=[{k:q.t+'|'+q.q,t:q.t,q:q.q,note:'essai',d:'2026-12-23'}];
      for(const e of [{k:'cisco',lab:'vlan',ln:7,lt:'VLAN',cmd:'vlan x',tip:'essai',task:'t'},{k:'linux',lab:'arbo',ln:1,lt:'Arbo',cmd:'x',tip:'essai',task:'t'}])window.TSSRErr&&TSSRErr(e);
      S.exams=[{d:'2026-12-22',note:12,fmt:'court',scope:'mes'},{d:'2026-12-23',note:14,fmt:'court',scope:'mes'}];S.orals=[{d:'2026-12-23',p:60}];
      S.planLog=[{d:20000,theme:'VLAN',prat:'x',done:true}];S.dp=[{id:'dp1',b:1,titre:'Essai',r1:'a',r2:'b',r3:'c',r4:'d',r5:'e'}];S.vm={prep:{ok:{0:1},o:{0:'x'},done:1,d:'2026-12-23'}};S.so={cur:1,d:{1:{a:{0:1},w:{0:'x',1:'y'},c:{0:1},t0:1,done:1}}};
      errAdd({k:'q',id:q.t+'|'+q.q,t:q.t,q:q.q,a:'x',g:q.o[0],e:q.e,s:q.s});errAdd({k:'win',lab:'m1',lt:'x',cmd:'x',tip:'y',fix:'z'});errAdd({k:'ecf',lab:'s1:base',lt:'x',cmd:'x',tip:'y',fix:'z'});errAdd({k:'nat',lab:'a',lt:'x',cmd:'x',tip:'y',fix:'z'});
      localStorage.setItem(PROG.nom('exb'),JSON.stringify({cur:null,e:{e1:{t0:1,end:2,ans:{},notes:'x',pt:{},clo2:{}}},h:[{id:'e1',ts:1,d:'23/12/2026',t:'Sujet 1',min:90,a:10,m:12,er:{q:1},nt:3,n:12}]}));
      S.depFiche={};DEP.forEach(d=>S.depFiche[d.id]='essai');save();return 1})()`)""")
    if r != 1:
        echecs += 1
        print('ÉCHEC préparation :', r)
    r = p.js(TAPE)
    champs, clics, mal = json.loads(r) if r.startswith('[') else (0, 0, [r])
    echecs += len(mal) + (champs < 60)
    print('%d champs remplis, %d boutons cliqués, code devenu actif : %s' % (champs, clics, mal or 'nulle part'))
    for passe in (1, 2, 3):
        n = p.js(IMPORTE.replace('PASSE', str(passe)))
        p.go(U + '?garde')
        r = p.js(VISITE)
        pages, mal = json.loads(r) if r.startswith('[') else (0, [r])
        echecs += len(mal) + (not isinstance(n, int) or n < 50)
        print('progression importée avec %s pièges (%s) : %d pages, code devenu actif : %s' % (n, ('textes', 'noms', 'nombres')[passe - 1], pages, mal or 'nulle part'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not echecs else '%d ÉCHEC(S)' % echecs)
sys.exit(1 if echecs else 0)

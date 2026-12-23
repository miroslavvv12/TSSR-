import sys
U='../ui/new.html'; s=open(U,encoding='utf8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
nl='\r\n' if '\r\n' in s[:20000] else '\n'
rd=lambda f:open(f,encoding='utf8').read().replace('\n',nl)
i=s.index('</style>',s.index('.card{gap:14px}')); s=s[:i]+rd('css.css')+s[i:]
r('<section id="dep" hidden>',rd('sec.html')+'<section id="dep" hidden>')
b='<button data-tab="vm" data-sec="prat">'
r(b,'<button data-tab="reseau" data-sec="prat"><span class="ic" aria-hidden="true">🌐</span><span class="lb">Pannes et trajets réseau</span></button>'+b)
m='/* ========================================================='+nl+'   5. DÉPANNAGE PAR SCÉNARIO'
r(m,rd('mod.js')+m)
r("sr:'prat',ports:'memo'","sr:'prat',reseau:'prat',ports:'memo'")
r("if(t==='dp')dpRender();","if(t==='reseau')RZ.show();if(t==='dp')dpRender();")
r("['quiz','ouv','sr','cmd','ports','ordre','dep'].forEach(renderScore)","['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore)",2)
r("S.srs={};save();['quiz'","S.srs={};S.pMiss={};S.srAuto=null;save();['quiz'")
r("['sr','Sous-réseaux'],['ports','Ports']","['sr','Sous-réseaux'],['reseau','Pannes et trajets'],['ports','Ports']")
# niveau automatique
r('<div class="chips" id="srLvl">','<div class="chips" id="srLvl">'+nl+'      <button class="chip" data-v="auto" title="Monte après 3 réussites de suite, redescend après 2 erreurs de suite">Auto</button>')
r("srLvl=S.pref.srLvl||'1', srEx","srAuto=S.pref.srLvl==='auto', srLvl=srAuto?srAutoSt().l:S.pref.srLvl||'1', srEx")
r("let srMode=S.pref.srMode||'chrono'","""// Niveau automatique : 3 réussites de suite = niveau suivant, 2 erreurs de suite = niveau précédent.
function srAutoSt(){return S.srAuto||(S.srAuto={l:'1',ok:0,ko:0})}
function srAutoRec(ok){if(!srAuto)return'';const a=srAutoSt();if(ok){a.ok++;a.ko=0}else{a.ko++;a.ok=0}const o=a.l;if(a.ok>=3&&a.l<'3')a.l=String(+a.l+1);else if(a.ko>=2&&a.l>'1')a.l=String(+a.l-1);if(a.l!==o)a.ok=a.ko=0;srLvl=a.l;save();
  return a.l===o?'':`<div><strong>${a.l>o?'Tu passes':'On revient'} au niveau ${LVL[a.l]}.</strong></div>`}
let srMode=S.pref.srMode||'chrono'""".replace('\n',nl))
r("$('#srEyebrow').textContent=srEx.eyebrow;","$('#srEyebrow').textContent=srEx.eyebrow+(srAuto?' · niveau auto : '+({1:'facile',2:'moyen',3:'difficile'})[srLvl]:'');")
r("if(!srDone){tally('sr',all);srDone=true}","let up='';if(!srDone){tally('sr',all);srDone=true;up=srAutoRec(all)}")
r("'Il y a des erreurs, regarde la correction.'}</span>`);","'Il y a des erreurs, regarde la correction.'}</span>${up}`);")
r("if(!srDone){tally('sr',false);srDone=true}","if(!srDone){tally('sr',false);srDone=true;srAutoRec(false)}")
r("srLvl=S.pref.srLvl=v;save();srApply()","S.pref.srLvl=v;srAuto=v==='auto';srLvl=srAuto?srAutoSt().l:v;save();srApply()")
r("chips('srLvl',srLvl,","chips('srLvl',srAuto?'auto':srLvl,")
# ports ratés plus souvent
r("$('#pGive').hidden=false;const e=pick(PORTS);","$('#pGive').hidden=false;S.pMiss=S.pMiss||{};const prev=pCur&&pCur.e,L=PORTS.filter(x=>x!==prev),R=L.filter(x=>S.pMiss[x[0]]),e=pick(R.length&&Math.random()<.5?R:L);")
r("pDone=true;tally('ports',ok);","pDone=true;const mk=S.pMiss[e[0]]||0;if(!ok)S.pMiss[e[0]]=2;else if(mk>1)S.pMiss[e[0]]=mk-1;else delete S.pMiss[e[0]];tally('ports',ok);")
open('new.html','w',encoding='utf8',newline='').write(s)
W=sys.argv[1]; t=s.replace('/*TEST*/',',genPanne,problems,genTrajet,sain,PANNES,ping,pingNom,pingTxt,cur:()=>({P,T})').replace("let on=false;"+nl+"return{show()","let on=false;"+nl+"return window.RZ={show()")
assert t!=s
open(W+'/net_test.html','w',encoding='utf8',newline='').write(t)

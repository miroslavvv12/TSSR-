import re,shutil
s=open('../net/new.html',encoding='utf-8',newline='').read()
R=lambda f:open(f,encoding='utf-8').read()
def r(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:140]); s=s.replace(a,b)
# --- menu
i=s.index('<nav id="sideNav">'); j=s.index('</nav>',i); old=s[i:j]
B={}
for m in re.finditer(r'<button data-tab="([^"]+)"(?: data-qm="([^"]+)")?.*?</button>',old,re.S): B[m[1]+(':'+m[2] if m[2] else '')]=m[0]
assert len(B)==30,len(B)
for k in('ecf','fat'): del B[k]
def lab(k,t):
    B[k],n=re.subn(r'(<span class="lb">).*?(</span>)',lambda m:m[1]+t+m[2],B[k]); assert n==1
lab('soirs','15 soirées corrigées'); lab('atelier','Atelier Packet Tracer'); lab('cisco','Labs Cisco'); lab('linux','Labs Linux'); lab('quiz:cartes','Cartes'); lab('quiz:ouv','Ouvertes'); lab('carnet','Mes erreurs'); lab('clib','Fiches Cisco'); lab('dec','Décodeur'); lab('titre','Mon titre'); lab('dp','Dossier pro'); lab('ordre','Modèle OSI'); lab('vm','Labs sur VM')
B['cas']='<button data-tab="cas" data-sec="prat"><span class="ic" aria-hidden="true">🎓</span><span class="lb">Mises en situation</span></button>'
for k in B: B[k]=re.sub(r' id="goalCnt"| id="planCnt"','',B[k]) if k in('home','plan') else B[k]
G=[('search','🔍','Rechercher','titre',''),None,('home','🏠','Accueil','titre',' <span class="cnt" id="goalCnt"></span>'),('plan','📅','Séance du jour','titre',' <span class="cnt" id="planCnt"></span>'),None,
 ('exo','🎓','Exercices TSSR','prat',''),('quest','📝','Questions','cours',' <span class="cnt" id="grpRev"></span>'),('res','🖧','Réseau','prat',''),('sys','🐧','Systèmes','prat',''),None,('memo','📒','Mémo','memo',''),('exam','⏱️','Examen','cours',''),('bilan','📊','Mon bilan','titre','')]
nav='<nav id="sideNav">\n'+'\n'.join('    <div class="navsep"></div>' if g is None else f'    <button class="gb" data-grp="{g[0]}" data-sec="{g[3]}"><span class="ic" aria-hidden="true">{g[1]}</span><span class="lb">{g[2]}</span>{g[4]}</button>' for g in G)+'\n    <div id="navPages" hidden>'+''.join(B.values())+'</div>\n  '
s=s[:i]+nav+s[j:]
r('<main><div class="wrap">','<main><div class="wrap">\n<nav class="subtabs" id="subTabs" aria-label="Pages de la rubrique" hidden></nav>')
r("const c=$('#sideNav [aria-current=\"page\"]')||$('#sideNav button')","const c=$('#sideNav .gb[aria-current=\"page\"]')||$('#sideNav .gb')")
r("  $$('#sideNav button').forEach(b=>{const on=","  $$('#navPages button').forEach(b=>{const on=")
r("$('#curTitle').textContent=cur?'· '+cur.querySelector('.lb').textContent.trim():''}","$('#curTitle').textContent=cur&&t!=='home'?'· '+cur.querySelector('.lb').textContent.trim():'';navTabs()}")
r("$$('#sideNav button').forEach(b=>b.onclick=()=>{if(b.dataset.qm)","$$('#navPages button').forEach(b=>b.onclick=()=>{if(b.dataset.qm)")
r("function navMark(){",R('nav.js')+"function navMark(){")
# --- pages
r('<section id="soirs" hidden>','<section id="cas" hidden><div id="casBody"></div></section>\n\n<section id="soirs" hidden>')
r("if(t==='soirs')soRender();","if(t==='soirs')soRender();if(t==='cas')casRender();")
r("({glo:'memo',quiz:'cours',","({glo:'memo',clib:'memo',dec:'memo',carnet:'cours',cas:'prat',soirs:'prat',quiz:'cours',")
r("netlab:'prat',clib:'prat',","netlab:'prat',")
r("ports:'memo',ordre:'memo',dep:'memo'})[t]","ports:'prat',ordre:'prat',dep:'prat'})[t]")
# un seul planning : plus de plan ECF ni de suivi de fatigue
r("try{fatAdd(ok)}catch(e){}","")
r("function tmStop(){S.tm=null;save();tmTick();if(!$('#ecf').hidden)ecfRender()}","function tmStop(){S.tm=null;save();tmTick()}")
r("save();tmTick();if($('#ecfBody')&&!$('#ecf').hidden)ecfRender()}","save();tmTick()}")
r("t.go||(S.ecf&&wide.matches?'ecf':'plan')","'plan'")
i=s.index("    ${S.ecf&&wide.matches?'<p class=\"empty\" style=\"margin:0\">🎯 Tu suis aussi"); j=s.index('\n',i)+1; s=s[:i]+s[j:]
r("\n  const pe=$('#plToEcf');if(pe)pe.onclick=()=>$('#sideNav button[data-tab=\"ecf\"]').click()}","}")
r("window.TSSRFatLab=()=>{try{const c=fatCur();c.le++;save()}catch(e){}};","window.TSSRFatLab=()=>{};")
for k in('ecf','fat'):
    i=s.index(f'<section id="{k}" hidden>'); j=s.index('</section>',i)+10; s=s[:i]+s[j:]
r("if(t==='ecf')ecfRender();","") ; r("if(t==='fat')fatRender();","")
r("if(S.pref.tab==='ecf')ecfRender();ecfCount();","")
r("  if(typeof DEP!=='undefined')DEP.forEach((d,i)=>I.push({ty:'Dépannage'","  if(typeof TssrCas!=='undefined')TssrCas.forEach(x=>I.push({ty:'Mise en situation',ti:x.t,tx:x.t+' '+x.ctx+' '+x.q.map(q=>q.q).join(' '),body:x.ctx,go:()=>{$('#sideNav button[data-tab=\"cas\"]').click();casOpen(x.id)},gl:'Faire cet exercice'}));\n  if(typeof DEP!=='undefined')DEP.forEach((d,i)=>I.push({ty:'Dépannage'")
r("const ORD=['Glossaire',","const ORD=['Mise en situation','Glossaire',")
# accueil
i=s.index("function homeRender(){"); j=s.index("// À chaque ouverture : la page d'accueil"); s=s[:i]+R('home.js')+s[j:]
r('function bilan(){',R('cas_ui.js')+'function bilan(){')
r("if(t==='cas')casRender();","if(t==='cas')casRender();if(t==='quiz'&&qMode==='bilan')qRefresh();")
r('<div class="hgrid" id="homeCards"></div>','<div id="homeCards"></div>')
# questions « à revoir » dans le menu
r("$('#revCnt').textContent=n||'';","$('#revCnt').textContent=n||'';$('#grpRev').textContent=n||'';")
# bibliothèque : ce qui existe ailleurs est retiré
r('<button class="chip" data-v="cartes" aria-pressed="false">🃏 Cartes</button><button class="chip" data-v="quiz" aria-pressed="false">⌨️ Quiz</button><button class="chip" data-v="scen"','<button class="chip" data-v="scen"')
# atelier : sans dates ni doublon de Sous-réseaux
r("court:'Séance 1 · samedi'","court:'Séance 1'"); r("court:'Séance 2 · dimanche'","court:'Séance 2'")
r(" · Packet Tracer · ${esc(s.jour)}<"," · Packet Tracer<")
r("err:'Trouve l’erreur',calc:'Calcul rapide'}","err:'Trouve l’erreur'}")
r("Planning de la matinée (","Planning conseillé ("); r("retravailler avant jeudi","retravailler avant l’ECF")
r("🌙 Mes 15 soirs de révision","15 soirées corrigées"); r("Un programme de <b>15 soirées à la suite</b>, d'environ <b>1 h 45</b> chacune, tiré de tes cours et de tes TP.","<b>15 soirées d'exercices type ECF</b>, d'environ <b>1 h 45</b> chacune, tirées de tes cours et de tes TP.")
r("menu → Mon titre TSSR","menu Examen → Mon titre"); r("menu → Fiches","menu Mémo → Fiches")
r("questions à revoir, séances, plan de révision, carnet d'erreurs","questions à revoir, séances, exercices, carnet d'erreurs")
r("</style>\n<script>\n/* Téléchargements","</style>\n"+R('css.css')+"<script>\n/* Téléchargements")
# données des mises en situation, avant le script principal
i=s.index('<script>\n',s.index('id="scrim"')); 
k=s.index("function navMark(){"); i=s.rfind('<script>',0,k); s=s[:i]+'<script>\n'+R('cas.js')+'</script>\n'+s[i:]
open('new.html','w',encoding='utf-8',newline='').write(s)
shutil.copy('new.html','../essai/net_test.html'); print(len(s))

# ---------- vitesse : parties lourdes dans des fichiers à part, accueil prêt sans elles ----------
import hashlib
MODS={}
def _sort(nom,debut,avant='<script>\n'):
    """sort du document le bloc <script> qui commence par debut ; son code devient js/<nom>-<empreinte>.js"""
    global s
    a=avant+debut;assert s.count(a)==1,(nom,s.count(a));i=s.index(a);j=s.index('</script>',i)
    MODS[nom]=MODS.get(nom,'')+s[i+len('<script>\n'):j];s=s[:i]+s[j+len('</script>'):].lstrip('\n')
_sort('clib','window.CLIB=(function(){')
_i=s.index('const WsMis=(()=>{');_k=s.rindex('<script>\n',0,_i);_sort('winsrv',s[_k+9:_k+400])
_i=s.index('/*QRLIB_DEBUT*/');_k=s.rindex('<script>',0,_i);_a=s[_k:_i+15];assert s.count(_a)==1;_j=s.index('</script>',_i);MODS['qr']=s[_k+8:_j].lstrip('\n');s=s[:_k]+s[_j+9:].lstrip('\n')
_i=s.index('/*LINUX_DEBUT*/');_k=s.rindex('<script>',0,_i);_j=s.index('</script>',_i);MODS['labs']=s[_k+8:_j].lstrip('\n');s=s[:_k]+s[_j+9:].lstrip('\n')
_i=s.index('window.ECF_DATA = [');_k=s.rindex('<script>',0,_i);_j=s.index('</script>',s.index('/*ATELIER_FIN*/',_i));assert '</script>' not in s[_k+8:_j];MODS['atelier']=s[_k+8:_j].lstrip('\n');s=s[:_k]+s[_j+9:].lstrip('\n')
i,j=bloc('/*SOIRS_DEBUT*/','/*SOIRS_FIN*/\n');MODS['soirs']=s[i:j];s=s[:i]+s[j:]
assert MODS['soirs'].count('var SOIRS=')==1
# liste courte des labs, pour l'accueil, le parcours, la séance et le bilan
r("(()=>{\nconst $=s=>document.querySelector(s)","(()=>{\n/* Liste courte des labs (id, numéro, titre, T = nombre de tâches) : leur contenu est dans des fichiers à part (Mod). */\nconst LABT="+R('labt.json')+";\nconst $=s=>document.querySelector(s)")

# --- bilan, parcours, séance, entretien, dossier : la liste courte suffit
i,j=bloc("  if(typeof NetExos!=='undefined')add('netlab'","L.filter(l=>d.includes(l.id)).length,L.length)}\n  if(typeof VMLABS",False)
j=s.index("  if(typeof VMLABS",i)
s=s[:i]+"""  const labs=k=>{const L=LABT[k].filter(l=>l.T),d=labsFaitsK('tssr-'+k);add(k,L.filter(l=>d.includes(l.id)).length,L.length)},W=LABT.ws.filter(m=>m.T);
  add('netlab',LABT.net.filter(e=>(nl[e.id]||{}).done).length,LABT.net.length);labs('cisco');add('winsrv',W.filter(m=>ws[m.id]).length,W.length);labs('linux');
"""+s[j:]
r("""sc=(box,at)=>{const e=$(`#${box} .sc[data-${at}="${a}"]`);if(e)e.click()};""","""sc=(box,at)=>Mod.quand('labs',()=>{const e=$(`#${box} .sc[data-${at}="${a}"]`);if(e)e.click()});""")
r("const e=typeof NetExos!=='undefined'&&NetExos.E.find(x=>x.id===a);return{ic:'net'","const e=LABT.net.find(x=>x.id===a);return{ic:'net'")
r("const L=m==='cisco'?(typeof CiscoLabs!=='undefined'&&CiscoLabs.LABS):(typeof LinuxLabs!=='undefined'&&LinuxLabs.LABS),e=L&&L.find(x=>x.id===a);return","const e=LABT[m].find(x=>x.id===a);return")
r("(labs||[]).forEach(l=>{const x=st[l.id];if(l.tasks.length&&x&&(x.done||x.n>0))L.push({sys,l})})","labs.forEach(l=>{const x=st[l.id];if(l.T&&x&&(x.done||x.n>0))L.push({sys,l})})")
r("add('tssr-cisco',typeof CiscoLabs!=='undefined'?CiscoLabs.LABS:[],'Cisco');add('tssr-linux',typeof LinuxLabs!=='undefined'?LinuxLabs.LABS:[],'Linux');return L}","add('tssr-cisco',LABT.cisco,'Cisco');add('tssr-linux',LABT.linux,'Linux');return L}")
r("OR={items:shuffle(it),i:0,res:[],t0:Date.now(),phase:'q',notes:''};orRender()}","OR={items:shuffle(it),i:0,res:[],t0:Date.now(),phase:'q',notes:''};if(Ls.length)Mod.quand('labs',orRender);else orRender()}")
r("(L||[]).find(l=>l.tasks.length&&!PLAN_SKIP.includes(l.id)","L.find(l=>l.T&&!PLAN_SKIP.includes(l.id)")
r("const ci=next(typeof CiscoLabs!=='undefined'?CiscoLabs.LABS:[],st('tssr-cisco')),lx=next(typeof LinuxLabs!=='undefined'?LinuxLabs.LABS:[],st('tssr-linux'));","const ci=next(LABT.cisco,st('tssr-cisco')),lx=next(LABT.linux,st('tssr-linux'));")
r("if(!P.lab&&typeof CiscoLabs!=='undefined'){P.lab=","if(!P.lab){P.lab=")
r("if(k==='mix'){nav('clib');return CLIB.view('mix')}","if(k==='mix'){nav('clib');return Mod.quand('clib',()=>CLIB.view('mix'))}")
r("""nav(lab.k);const b=$(`#${lab.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${lab.id}"]`);return b&&b.click()}}""","""nav(lab.k);return Mod.quand('labs',()=>{const b=$(`#${lab.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${lab.id}"]`);b&&b.click()})}}""")
r("""nav(e.k);const s=$(`#${e.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${e.lab}"]`);s&&s.click()});""","""nav(e.k);Mod.quand('labs',()=>{const s=$(`#${e.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${e.lab}"]`);s&&s.click()})});""")
r("""const b=$(`#nlList .sc[data-id="${x.net[0]}"]`);b&&b.click()})}""","""Mod.quand('labs',()=>{const b=$(`#nlList .sc[data-id="${x.net[0]}"]`);b&&b.click()})})}""")
r("  const ideas=dpIdeas();\n","  if(!Mod.pret('labs'))Mod.quand('labs',()=>{if(S.pref.tab==='dp'&&!dpCur)dpRender()},()=>{});\n  const ideas=dpIdeas();\n")
r("const soNext=()=>{const s=SOIRS.find","const soNext=()=>{const s=typeof SOIRS!=='undefined'&&SOIRS.find")
r("if(!e||typeof SOIRS==='undefined')return;const k=SOIRS.filter(s=>(S.so.d[s.n]||{}).done).length;e.textContent=k?k+'/'+SOIRS.length:''}","if(!e)return;const k=LABT.so.filter(n=>(S.so.d[n]||{}).done).length;e.textContent=k?k+'/'+LABT.so.length:''}")

# --- données des labs (jusqu'à 1 Mo) : analysées une seule fois tant qu'elles n'ont pas changé
r("function parcJson(k){try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}}","const JLU={};\nfunction parcJson(k){let t=null,v={};try{t=localStorage.getItem(k)}catch(e){}const c=JLU[k];if(c&&c[0]===t)return c[1];try{v=JSON.parse(t||'{}')||{}}catch(e){}JLU[k]=[t,v];return v}")
r("let st={};try{st=JSON.parse(localStorage.getItem(key)||'{}').labs||{}}catch(e){}","const st=parcJson(key).labs||{};")
r("const st=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}').labs||{}}catch(e){return{}}};","const st=k=>parcJson(k).labs||{};",2)
r("function labDone(key,id){try{const x=(JSON.parse(localStorage.getItem(key)||'{}').labs||{})[id];return !!(x&&x.done)}catch(e){return false}}","function labDone(key,id){const x=(parcJson(key).labs||{})[id];return !!(x&&x.done)}")

# --- recherche : l'index se refait quand un fichier arrive
r("let SIDX=null;\nfunction seIndex(){if(SIDX)return SIDX;const I=[];","const SEMOD=['clib','labs','winsrv'];let SIDX=null,SIDn=-1;\nfunction seIndex(){const k=SEMOD.filter(Mod.pret).length;if(SIDX&&SIDn===k)return SIDX;SIDn=k;const I=[];")
r("  WsMis.L.forEach(m=>I.push({ty:'Windows Server'","  if(typeof WsMis!=='undefined')WsMis.L.forEach(m=>I.push({ty:'Windows Server'")
r("function seRun(){const raw=$('#seIn').value.trim()","function seRun(){if(!Mod.pret(SEMOD))Mod.quand(SEMOD,()=>{if($('#seIn').value.trim())seRun()},()=>{});const raw=$('#seIn').value.trim()")
r("  function rendu(){const brut=D.querySelector('input').value.trim()","  function rendu(){if(!Mod.pret(SEMOD))Mod.quand(SEMOD,()=>{if(!D.hidden&&D.querySelector('input').value.trim())rendu()},()=>{});const brut=D.querySelector('input').value.trim()")

# --- pages : attendre leur fichier
r("function tab(t){const k=t==='quiz'?'quiz:'+qMode:t,s=SEC(k);Volet.montre(k);","""/* Pages dont le contenu est dans un fichier à part */
const PMOD={cisco:['labs'],linux:['labs'],netlab:['labs'],clib:['clib'],dec:['clib','labs'],winsrv:['winsrv'],atelier:['atelier'],soirs:['soirs']};
function attend(t,s){const E=$('#'+s);let b=E.querySelector('.modw');if(b&&!b.querySelector('button'))return;
  if(!b){b=document.createElement('div');b.className='modw';E.append(b)}
  b.innerHTML='<p role="status">Chargement…</p>';E.classList.add('charge');
  Mod.quand(PMOD[t],()=>{b.remove();E.classList.remove('charge');if(t==='atelier')ECF_RENDER();if(t==='soirs')soRender();if(t==='dec')decRender()},
    ()=>{b.innerHTML=`<p>Cette page n'a pas pu se charger. Vérifie ta connexion.</p><button class="btn">${svgI('redo')}Réessayer</button>`;b.querySelector('button').onclick=()=>attend(t,s)})}
function tab(t){const k=t==='quiz'?'quiz:'+qMode:t,s=SEC(k);Volet.montre(k);""")
r("if(t==='quiz'&&qMode==='oral'&&OR&&OR.phase==='q')orTick();\n","if(t==='quiz'&&qMode==='oral'&&OR&&OR.phase==='q')orTick();\n  if(PMOD[t]&&!Mod.pret(PMOD[t]))attend(t,s);\n")
r("function decShow(){const raw=","function decShow(){if(!Mod.pret(PMOD.dec))return;const raw=")

# --- QR codes : seulement si on s'en sert
r("""  if(typeof qrcode==='undefined'){z.innerHTML='<p>Les QR codes ne sont pas disponibles ici. Utilise le code ou le fichier.</p>';return}""","""  try{await Mod.charge('qr')}catch(e){z.innerHTML='<p>Les QR codes n\\'ont pas pu se charger. Vérifie ta connexion, ou utilise le code ou le fichier.</p>';return}""")
r("async function qrScanFn(){qrStop();const z=$('#qrZone');z.hidden=false;\n","async function qrScanFn(){qrStop();const z=$('#qrZone');z.hidden=false;z.innerHTML='<p class=\"empty\">Préparation…</p>';try{await Mod.charge('qr')}catch(e){}\n")

# --- Bip et bibliothèque : attendent ce dont ils ont besoin
r("""let a;try{a=answer(q)}catch(e){a={t:"Oups, je n'ai pas réussi à chercher. Reformule ta question."}}reply(a)}""","""const rep=()=>{let a;try{a=answer(q)}catch(e){a={t:"Oups, je n'ai pas réussi à chercher. Reformule ta question."}}reply(a)};Mod.quand(['clib','labs'],rep,rep)}""")
MODS['clib']=MODS['clib'].replace("function practice(f){if(!f||!window.CiscoUI)return;","function practice(f){if(!f)return;if(!window.CiscoUI)return Mod.quand('labs',()=>practice(f));")
assert "Mod.quand('labs',()=>practice(f))" in MODS['clib']

# --- démarrage : l'accueil n'est dessiné qu'une fois, sans calcul de mise en page forcé
r("""// Les labs Cisco et Linux sont chargés par les scripts suivants : la pratique du jour est choisie une fois tout chargé.
document.addEventListener('DOMContentLoaded',()=>{try{if(S.pref.tab==='parc')parcRender();planCheck();if(S.pref.tab==='home')homeRender();if(S.pref.tab==='plan')planRender();errCount();tmTick();Volet.reprise()}catch(e){}});""",
"""document.addEventListener('DOMContentLoaded',()=>{try{planCheck();errCount();tmTick();Volet.reprise()}catch(e){}});""")
r("r.classList.remove('hop');void r.offsetWidth;r.classList.add('hop')}}}","r.classList.remove('hop');requestAnimationFrame(()=>r.classList.add('hop'))}}}")

# --- polices : elles ne bloquent plus l'affichage
i,j=bloc('<link rel="preconnect" href="https://fonts.googleapis.com">','display=swap">')
_u=re.search(r'href="(https://fonts\.googleapis\.com/css2[^"]+)"',s[i:j])[1]
s=s[:i]+f'<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" id="polices" media="print" href="{_u}">'+s[j:]

# --- synchro : l'empreinte d'une donnée n'est recalculée que si elle a changé
r("const base=k=>M.h[k]||'0';","const HC={},hk=(k,v)=>{const c=HC[k];return c&&c[0]===v?c[1]:(HC[k]=[v,hash(v)])[1]};\nconst base=k=>M.h[k]||'0';")
r("if(hash(ls.get(k))!==base(k))pushNow(k)","if(hk(k,ls.get(k))!==base(k))pushNow(k)")
r("l=ls.get(k),lh=hash(l),dirty","l=ls.get(k),lh=hk(k,l),dirty")

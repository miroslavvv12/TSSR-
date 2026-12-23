# ---------- mémo, examen, titre, dossier, erreurs, fiches Cisco, atelier, réglages ; derniers emojis ----------
def section(id,html):
    global s
    i,j=bloc(f'<section id="{id}" hidden>','</section>');s=s[:i]+f'<section id="{id}" hidden>\n{html}\n</section>'+s[j:]
ph=lambda t,p,d='':f'<div class="phd"><div><h2>{t}</h2><p>{p}</p></div>{d}</div>'
def seg(id,L,lab=''): return f'<div class="seg" id="{id}" role="group"'+(f' aria-label="{lab}"' if lab else '')+'>'+''.join(f'<button data-v="{v}" aria-pressed="{"false" if i else "true"}">{t}</button>' for i,(v,t) in enumerate(L))+'</div>'
# les choix à un seul bouton actif : pastilles (.chips) ou bouton segmenté (.seg)
rx(r'function chips\(box,val,on\)\{[^\n]*\n',"function chips(box,val,on){const B=$$(`#${box} [data-v]`);B.forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===String(val));b.onclick=()=>{B.forEach(x=>x.setAttribute('aria-pressed',x===b));on(b.dataset.v)}})}\n",1)
rx(r'const meter=st=>[^\n]*\n',"const meter=st=>!st.n?'':`<div class=\"tim\"><span class=\"track\" aria-hidden=\"true\"><i style=\"width:${st.p||0}%\"></i></span><small>${st.v?`<b>${st.p} %</b> de réussite · ${st.v} question${st.v>1?'s':''} faite${st.v>1?'s':''} sur ${st.n}`:`0 question faite sur ${st.n}`}</small></div>`;\n",1)

rx(r'const lvlHTML=[^\n]*\n',"const lvlHTML=n=>`Niveau ${n}<span class=\"niv\" aria-hidden=\"true\">${[1,2,3,4,5].map(i=>`<i${i<=n?' class=\"on\"':''}></i>`).join('')}</span>`;\n",1)
for f in ('js/memo.js','js/examen.js'):
    a,F=bouts(R(f));assert not a.strip()
    for n,t in F.items(): fonc(n,t.rstrip()+'\n')
r("t.textContent='⏱ '+exMmss(l);","t.textContent=exMmss(l);")
rx(r'function vfBox\(x\)\{[^\n]*\n',"function vfBox(x){const f=x&&x.vf&&vfGet(x.vf);return f?`<div class=\"note vfb\"><h4>${svgI('scale')}Cours ou réalité</h4>${f.c?`<p>Le cours : ${esc(f.c)}</p>`:''}<p><b>En vrai :</b> ${esc(f.v)}</p>${vfSrc(f)}</div>`:''}\n",1)

# --- en-têtes fixes
section('carnet',ph('Mes erreurs',"Chaque QCM ou carte ratée et chaque commande refusée dans un lab s'ajoute ici toute seule. Relis-les avant un examen blanc et la veille de l'ECF. Quand tu as compris, clique sur « Compris » : l'erreur sort de la liste.")+'\n  <div class="lbar"><div class="seg lfil" id="errF" role="group" aria-label="Afficher"></div></div>\n  <div id="errList" class="exo"></div>')
section('dec',ph('Décodeur de commande',"Tape une commande Cisco ou Linux : l'appli t'explique chaque mot, le mode où la taper et les pièges. Les abréviations marchent (conf t, int g0/0, sh ip int br).")+'''
  <div class="card">
    <div class="decf"><input type="text" id="decIn" class="sein" placeholder="Ex. : switchport trunk allowed vlan 10,20 ou chmod 750 rapport.txt" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Commande à décoder">'''+seg('decK',(('auto','Reconnaître seul'),('cisco','Cisco'),('linux','Linux')),'Langage')+'''</div>
    <div class="chips" id="decEx"></div>
  </div>
  <div id="decOut" hidden></div>
  <div class="card" id="decModes"><h3>Les modes Cisco, et comment passer de l'un à l'autre</h3><div id="decModesB" class="exo"></div></div>''')
section('verif',ph('Cours ou réalité',"Les points où ton cours simplifie, n'est plus à jour ou se trompe, avec ce qui est vrai et les sources. À l'examen, donne la bonne réponse ; en cas de doute, demande à ton formateur.")+f'''
  <div class="fbar"><label class="fch">{ico('search')}<input type="text" id="vfIn" class="sein" placeholder="Filtrer : DNS, SID, GPT…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Filtrer les points vérifiés"></label><span class="empty" id="vfN"></span></div>
  <div id="vfBody" class="exo"></div>''')
section('glo',ph('Glossaire',"Les sigles et les mots de tes cours, avec la définition donnée dans les questions de vocabulaire (source indiquée).")+f'''
  <div class="fbar"><label class="fch">{ico('search')}<input type="text" id="glIn" class="sein" placeholder="Filtrer : DHCP, VLAN, BIOS…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Filtrer le glossaire"></label><span class="empty" id="glN"></span><div class="lett" id="glLet"></div></div>
  <div id="glList" class="gllist"></div>''')
r('<div id="fiCard"><div class="chips" id="fiTheme"></div><article class="card fiche" id="fiBody"></article></div>','<div id="fiCard"><nav class="fin" id="fiTheme" aria-label="Thèmes"></nav><label class="fis"><span class="sr-only">Thème</span><select id="fiSel"></select></label><article class="card fiche" id="fiBody"></article></div>')
r('<div class="card exam" id="exCard"><div id="exBody"></div></div>','<div class="exam" id="exCard"><div id="exBody" class="exo"></div></div>')
r('<div class="card oral" id="orCard"><div id="orBody"></div></div>','<div class="oral" id="orCard"><div id="orBody" class="exo"></div></div>')
for a,b in (('💡 Un indice','bulb'),('📖 Explique-moi','book'),("📍 Où j'en suis ?",'pin'),('✨ Une astuce','spark')): r('>'+a+'</button>','>'+ico(b)+a.split(' ',1)[1]+'</button>')

# --- choix de mode des pages d'exercices
def segs(id,lab):
    """transforme une rangée de pastilles fixes en bouton segmenté"""
    global s
    i,j=bloc(f'<div class="chips" id="{id}">','</div>');t=s[i:j].replace(f'<div class="chips" id="{id}">',f'<div class="seg" id="{id}" role="group" aria-label="{lab}">').replace('<button class="chip" ','<button ');s=s[:i]+t+s[j:]
for a,b in (('rzMode','Exercice'),('rzLvl','Difficulté'),('oMode','Exercice'),('osiModel','Modèle'),('osiLvl','Difficulté'),('srMode','Exercice'),('srLvl','Difficulté'),('cmdMode','Façon de travailler'),('qNiv','Niveau')): segs(a,b)
r('<div class="bar"><span class="eyebrow">Réseau : pannes et trajets</span><span class="score" data-score="reseau"></span></div>\n  <div class="bar">','<div class="bar">')
r('<p class="empty" id="rzDesc" style="margin:0"></p>\n  <div id="rzBody" style="display:flex;flex-direction:column;gap:14px"></div>','<div class="bar"><span class="empty" id="rzDesc"></span><span class="score" data-score="reseau"></span></div>\n  <div id="rzBody" class="exo"></div>')
sup('id="osiWrap" style="display:flex;flex-direction:column;gap:14px"','id="osiWrap" class="exo"');sup('id="seqWrap" style="display:flex;flex-direction:column;gap:14px"','id="seqWrap" class="exo"')
r('<div id="cnBody" style="display:flex;flex-direction:column;gap:12px"></div>','<div id="cnBody" class="exo"></div>');r('<div id="cmdMem">','<div id="cmdMem" class="exo">')
r('<span class="eyebrow">Glisse chaque étiquette dans sa couche</span>','<h3>Glisse chaque étiquette dans sa couche</h3>');r('<span class="eyebrow">Touche les étiquettes dans le bon ordre</span>','<h3>Touche les étiquettes dans le bon ordre</h3>')

# --- schémas de réseau : dessins au trait
r("""<text x="${x}" y="${y-3}" class="rzt">${ic} ${t}</text>""","""<use href="#i-${ic}" x="${x-w/2+9}" y="${y-19}" width="19" height="19" class="rzi"/><text x="${x+10}" y="${y-3}" class="rzt">${t}</text>""")
for a,b in (("'🖥️')","'pc')"),("'🔀')","'switch')"),("'🌐')","'router')"),("'🗄️')","'server')")): sup(a,b)
r('Panne à trouver · une seule erreur</span>','Une seule erreur à trouver</span>');r('<span class="eyebrow">1 · Teste</span>','<h3>1. Teste</h3>');r('<span class="eyebrow">2 · Corrige les réglages</span>','<h3>2. Corrige les réglages</h3>')
r('<div class="bar" style="justify-content:flex-start"><span>Depuis</span>','<div class="rzfr"><span>Depuis</span>')

# --- séries, commandes, ouvertes
CH="${svgI(%s?'cup':%s?'thumb':'redo')}"
r("${p>=.8?'🏆':p>=.5?'👍':'💪'}","${svgI(p>=.8?'cup':p>=.5?'thumb':'redo')}");r("${Z.good===x.st.length?'🏆':Z.good>=x.st.length/2?'👍':'💪'}","${svgI(Z.good===x.st.length?'cup':Z.good>=x.st.length/2?'thumb':'redo')}")
r("` 🔥 ${n} de suite`","` ${n} de suite`");r('data-m="✘"','data-m="✗"')
r("""<div class="exprog" style="height:6px;border:1px solid var(--fg);border-radius:4px"><i style="display:block;height:100%;background:var(--fg);width:${Math.round(100*dr.i/n)}%"></i></div>""","""<span class="track"><i style="width:${Math.round(100*dr.i/n)}%"></i></span>""")
r("Commande ${dr.i+1} / ${n}","Commande ${dr.i+1} sur ${n}");r('<div><h2 style="margin:0;font-size:20px">Dérouler les commandes</h2><p class="empty" style="margin:6px 0 0">','<div><h2>Dérouler les commandes</h2><p class="empty">')
r('<div><span class="eyebrow">Commandes Cisco · un objectif, tu tapes la commande</span></div>\n','<h2>Un objectif, tu tapes la commande</h2>\n')
r('<button class="link" id="cnList">← Toutes les situations</button>',"<button class=\"btn mini\" id=\"cnList\">${svgI('left')}Toutes les situations</button>")
sup('<strong>🤖 Correction de Claude</strong>','<strong>Correction de Claude</strong>',3);r("'➕ Ce qui manque'","'Ce qui manque'");r('<strong>💡 Conseil</strong>','<strong>Conseil</strong>')
r("'SUMMARY:📅 Séance TSSR'","'SUMMARY:Séance TSSR'");sup("'☁️ ","'",6);sup("`☁️ Synchronisée","`Synchronisée");sup("<strong>☁️ ","<strong>",2)

# --- fiches Cisco
i,j=bloc('<div class="bar"><div class="chips" id="clView">','id="clCount"></span></div>')
s=s[:i]+ph('Fiches Cisco',"Chaque commande avec son mode, sa syntaxe, un exemple, la façon de vérifier et les pièges. Puis des scénarios complets à taper, et des séries mélangées pour mieux retenir.",'<div class="phk1"><span class="empty" id="clCount"></span></div>')+'\n  '+seg('clView',(('lib','Fiches'),('scen','Scénarios'),('mix','Mélange')),'Afficher')+s[j:]
r("#clView .chip'","#clView button'");r('dans « ⚠ Mes erreurs ».','dans « Mes erreurs ».');r('<option value="fav">★ Mes favoris','<option value="fav">Mes favoris');r('<option value="err">⚠ Mes erreurs','<option value="err">Mes erreurs')
i,j=bloc('<div id="clListV" class="cl-top">','<div id="clList"></div>');s=s[:i]+f'''<div id="clListV" class="cl-top">
      <div class="fbar"><label class="fch">{ico('search')}<input id="clQ" class="sein" type="search" autocomplete="off" spellcheck="false" placeholder="Chercher : configurer OSPF, ip address, mot de passe console…" aria-label="Chercher une opération ou une commande Cisco"></label><select id="clCat" aria-label="Catégorie"></select></div>
      <div class="chips cl-ex" id="clEx"></div>
      <div id="clList" class="exo"></div>'''+s[j:]
r("""<button class="chip" data-q="${esc(e)}">${esc(e)}</button>""","""<button class="chip" data-q="${esc(e)}">${esc(e)}</button>""")
r("""<b>${FAV.includes(f.id)?'<span class="cl-fv">★ </span>':''}${esc(f.t)}</b>""","""<b>${FAV.includes(f.id)?'<span class="cl-fv">'+svgI('star')+'</span>':''}${esc(f.t)}</b>""")
fonc_clib=("+res.map(item).join('')}","+grp(res)}"),("l.length?l.map(item).join(''):'<p class=\"cl-info\">Aucun favori. Ouvre une fiche et touche ☆ pour l\\'ajouter (gardé sur cet appareil).</p>'","l.length?grp(l):'<p class=\"cl-info\">Aucun favori. Ouvre une fiche, puis clique sur l\\'étoile pour l\\'ajouter (gardé sur cet appareil).</p>'"),("h+=`<div class=\"cl-gh\">${esc(l)}</div>`+fs.map(item).join('')}","h+=`<div class=\"cl-gr\"><h3 class=\"labh\">${esc(l)}<small>${fs.length} fiche${fs.length>1?'s':''}</small></h3>${grp(fs)}</div>`}")
for a,b in fonc_clib: r(a,b)
r("function renderList(){let h='';","const grp=L=>`<div class=\"cl-g\">${L.map(item).join('')}</div>`;\nfunction renderList(){let h='';")
i,j=bloc("function renderDet(){const f=BY[st.cur];","go(0)}}\n");s=s[:i]+R('js/fichecisco.js').rstrip()+'\n'+s[j:]
r("'🏆 Scénario réussi sans aide ! '","'Scénario réussi sans aide ! '");r('Série terminée : ${MX.ok}/${n} 🎯</div>','Série terminée : ${MX.ok} sur ${n}</div>');r('<div class="lab">🤔 Pourquoi ?</div>','<div class="lab">Pourquoi ?</div>');r("l'instant 🎉</div>","l'instant</div>");r("à revoir 🎉'","à revoir'")
sup("Suivante →'","Suivante'",1);r("'Question suivante →');go(0)" if "'Question suivante →');go(0)" in s else "'Question suivante');go(0)","'Question suivante');go(0)")

# --- atelier
i,j=bloc("const css=document.createElement('style');css.textContent=`\n#atelier .dr-ta","document.head.appendChild(css);\n");s=s[:i]+s[j:]
i,j=bloc("const css2=document.createElement('style');","document.head.appendChild(css2);\n");s=s[:i]+s[j:]
i,j=bloc("/* styles propres à la page (préfixe ecf-) */\n","document.head.appendChild(css);\n");s=s[:i]+s[j:]
i,j=bloc('function stepHTML(s,step,i,openId){','\n}\n');s=s[:i]+R('js/atelier.js')+s[j:]
rx(r'<p class="ecf-lab"[^>]*>(.*?)<\\/p>',lambda m:'<h4>'+m[1]+'<\\/h4>')
r('<div class="chips" id="ecfSess">','<div class="seg" id="ecfSess" role="group" aria-label="Séances et entraînements">');r("""<button class="chip" data-v="${id}" aria-pressed="${id===cur}">""","""<button data-v="${id}" aria-pressed="${id===cur}">""");r("'#ecfSess .chip'","'#ecfSess button'")
i,j=bloc("  root.innerHTML=`\n  ${chipsHTML(s.id)}","${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}\n")
s=s[:i]+r"""  root.innerHTML=`
  ${chipsHTML(s.id)}
  <div class="exog etroit"><div class="exol"><div class="card ecf-head">
   <h2 class="ptitle">${esc(s.titre)}<\/h2>
   <div class="ecf-prog"><span class="track"><i style="width:${100*nOk/s.steps.length}%"><\/i><\/span><span>${nOk} étape${nOk>1?'s':''} réussie${nOk>1?'s':''} sur ${s.steps.length}${nH?` · ${nH} indice${nH>1?'s':''} ouvert${nH>1?'s':''}`:''}<\/span><\/div>
   <div class="exnv">${s.steps.map((x,i)=>{const o=sst(s,x.id);return `<button data-go="${x.id}" class="${x.id===openId?'cur':''}"><span class="exn${o.ok?' ok':''}">${o.ok?svgI('check'):i+1}<\/span><span>${esc(x.titre)}<small>${x.min} min<\/small><\/span><\/button>`}).join('')}<\/div>
   <\/div><\/div><div class="exor">
  <details class="card pas" ${nOk?'':'open'}><summary><span class="exn">${svgI('net')}<\/span><span>L’entreprise et le schéma<small>Séance conseillée de ${hhmm(toMin(s.debut))} à ${pl.fin}<\/small><\/span><\/summary><div class="pasc">${s.contexte}
   <pre class="ecf-topo">${esc(s.topo)}<\/pre>
   <details><summary>Le planning conseillé<\/summary>${pl.html}<\/details><\/div><\/details>
  ${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}
"""+s[j:]
r('<p class="ecf-msg" id="ecfMsg"><\\/p>\n  <\\/div>\n','<p class="ecf-msg" id="ecfMsg"><\\/p>\n  <\\/div><\\/div><\\/div>\n')
r("  root.querySelectorAll('[data-a]').forEach(el=>{\n","  root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const c=root.querySelector(`.ecf-step[data-id=\"${b.dataset.go}\"]`);c.open=true;c.scrollIntoView({block:'start',behavior:'smooth'})});\n  root.querySelectorAll('[data-a]').forEach(el=>{\n")
sup(' style="margin:0;font-size:22px"','');sup(' style="margin:0;font-size:20px"','')

# --- réglages et sauvegardes (bas du bilan)
i,j=bloc('<p class="foot"><span id="autoSyncFoot">','id="resetAll">Tout remettre à zéro</button></p>')
s=s[:i]+f'''<div class="card mesd"><div><h3>Mes données</h3><p class="empty" id="autoSyncFoot">Ta progression est enregistrée sur cet appareil.</p></div>
  <div class="actions"><button class="btn mini" id="syncOpen">{ico('cloud')}Sauvegardes et transfert</button><button class="btn mini" id="repOpen">{ico('flag')}Mes signalements</button><button class="btn mini" id="reset">Remettre les scores à zéro</button><span id="resetConfirm" hidden><button class="btn mini primary" id="resetYes">Confirmer</button></span><button class="btn mini" id="resetAll">Tout remettre à zéro</button></div></div>'''+s[j:]
sup('« Transférer ma progression » → « Mes sauvegardes »','« Sauvegardes et transfert »');r('« Mes sauvegardes » (en bas de page → Transférer ma progression)','« Sauvegardes et transfert » (en bas de Mon bilan)')
r('<h2>🧹 Tout remettre à zéro</h2>','<h3>Tout remettre à zéro</h3>');r('<label style="flex-direction:row;align-items:center;gap:8px;color:var(--fg)"><input type="checkbox" id="resetAllBk">','<label class="lig"><input type="checkbox" id="resetAllBk">')
r('<h2>Mes signalements</h2>','<h3>Mes signalements</h3>')
i,j=bloc('<div class="card sync" id="syncBox" hidden>','</div>\n</section>',False)
s=s[:i]+f'''<div class="card sync" id="syncBox" hidden>
  <h3>Sauvegardes et transfert</h3>
  <p id="autoSyncSt"></p>
  <p class="empty">Ouverte dans Claude, l'appli synchronise ta progression toute seule entre ton PC et ton iPhone (même compte Claude). Les moyens ci-dessous restent utiles hors de Claude ou sans connexion.</p>
  <div class="syg">
  <div><h4>Mes sauvegardes</h4>
  <p>Chaque jour, l'appli garde une copie de ta progression (7 derniers jours). En cas d'erreur, tu peux revenir en arrière. Pour être protégé même si l'appli est effacée, télécharge aussi un fichier de temps en temps.</p>
  <div id="bkList"></div>
  <div class="actions"><button class="btn mini" id="bkDl">{ico('dl')}Télécharger une sauvegarde</button></div>
  <p class="empty" id="bkMsg"></p></div>
  <div><h4>Par QR codes (le plus simple)</h4>
  <p>Sur l'appareil qui a ta progression, affiche les QR codes. Sur l'autre, scanne-les : vise l'écran avec l'appareil photo et garde-le pointé jusqu'à 100 %. Sans Internet, sans copier-coller.</p>
  <div class="actions"><button class="btn mini primary" id="qrShow">{ico('qr')}Afficher mes QR codes</button><button class="btn mini" id="qrScan">{ico('scan')}Scanner avec cet appareil</button></div>
  <div id="qrZone" hidden></div></div>
  <div><h4>Avec un code à copier</h4>
  <p>Copie ton code sur un appareil, colle-le sur l'autre, puis importe. Il contient tes scores, tes questions à revoir et tes labs.</p>
  <div class="actions"><button class="btn mini" id="syncCopy">{ico('copy')}Copier mon code</button><button class="btn mini" id="syncFile">Enregistrer dans un fichier</button></div>
  <p class="empty" id="syncMsg"></p>
  <label for="syncIn">Sur l'autre appareil, colle le code ici (ou choisis le fichier) :</label>
  <textarea class="oqin" id="syncIn" placeholder="Colle ici le code qui commence par TSSR…" spellcheck="false" autocapitalize="off"></textarea>
  <div class="actions"><input type="file" id="syncPick" accept=".txt,text/plain" hidden><button class="btn mini" id="syncPickBtn">Choisir un fichier</button><button class="btn mini primary" id="syncImp">Importer</button></div>
  <p class="empty">L'import <strong>remplace</strong> la progression de cet appareil par celle du code.</p></div></div>
'''+s[j:]
sup('/* ---------- 🌙 Mes 15 soirs','/* ---------- Mes 15 soirs');sup('/* ---------- 🖥️ Labs','/* ---------- Labs');sup('« 🖥️ Labs sur VM »','« Labs sur VM »');sup('« 🧠 Analyse','« Analyse')

# --- textes des leçons : typographie hors du code ; schéma à taille raisonnable ; suivi de l'étape ouverte
rx(r"function pf\(t\)\{[^\n]*\n","function pf(t){return esc(t).split(/(\\[\\[.+?\\]\\])/).map((x,i)=>i%2?'<code>'+x.slice(2,-2)+'</code>':typo(x)).join('').replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>')}\n",1)
r('<svg viewBox="0 0 ${w} 220" role="img"','<svg viewBox="0 0 ${w} 220" style="max-width:${Math.round(w*1.12)}px" role="img"')
r("  root.querySelectorAll('[data-a]').forEach(el=>{\n","  root.querySelectorAll('.ecf-step').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)root.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('cur',b.dataset.go===d.dataset.id))}));\n  root.querySelectorAll('[data-a]').forEach(el=>{\n")
# filtres : un clic à côté ou Échap referme le menu
r("$('#qNext').onclick=qNew;","$('#qNext').onclick=qNew;\ndocument.addEventListener('pointerdown',e=>{const f=$('#qFiltres');if(f.open&&wide.matches&&!f.contains(e.target))f.open=false});\n$('#qFiltres').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.currentTarget.open){e.currentTarget.open=false;e.currentTarget.firstElementChild.focus()}});")

# filtres : niveau avant thème
i,j=bloc('        <div class="eyebrow">Thème</div>','<div class="chips" id="qTheme"></div>\n');_th=s[i:j];s=s[:i]+s[j:]
i,j=bloc('<details class="niv-aide">','</details>\n');s=s[:j]+_th+s[j:]

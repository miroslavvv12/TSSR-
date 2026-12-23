# ---------- labs : finitions ; panneau de Bip ; dépannage, soirées, mises en situation, machines virtuelles ----------
def sup(a,b,n=None):
    """remplace toutes les occurrences (au moins une ; n si le nombre est connu)"""
    global s
    c=s.count(a);assert c and (n is None or c==n),(c,n,a[:120]);s=s.replace(a,b)
B="${svgI('%s')}"
# --- Windows Server
r("const IC={dom:'🌐',ou:'📁',cont:'🗀',user:'👤',group:'👥',computer:'🖥️'};","const IC={dom:'globe',ou:'folder',cont:'folder',user:'user',group:'users',computer:'pc'};")
r("""'':' off'):''}" aria-hidden="true">${IC[o.c]}</span>`""","""'':' off'):''}" data-c="${o.c}" aria-hidden="true">${svgI(IC[o.c])}</span>`""")
r("""<span aria-hidden="true">${ic}</span>${t}</button>`,one""","""${ic?svgI(ic):''}${t}</button>`,one""")
r("'👤＋'","'uplus'");r("'👥＋'","'users'");r("'📁＋'","'folder'");r("'Rechercher','🔍'","'Rechercher','search'");r("'Propriétés','☰'","'Propriétés','props'")
r('<p class="ws-aide">💡 ${esc(aide)}</p>','<p class="ws-aide">'+B%'bulb'+'<span>${esc(aide)}</span></p>');r('<p class="ws-aide">💡 ${esc(CL.a)}</p>','<p class="ws-aide">'+B%'bulb'+'<span>${esc(CL.a)}</span></p>')
r("<p class=\"ws-aide\">💡 Cette liste ne bouge plus tant que la session reste ouverte, même si tu changes les groupes dans l'annuaire.</p>",'<p class="ws-aide">'+B%'bulb'+"<span>Cette liste ne bouge plus tant que la session reste ouverte, même si tu changes les groupes dans l'annuaire.</span></p>")
r("p.textContent='💡 '+m}","p.innerHTML=svgI('bulb')+'<span>'+esc(m)+'</span>'}")
r('<div class="ws-av" aria-hidden="true">🔑</div>','<div class="ws-av">'+B%'key'+'</div>');r('<div class="ws-av" aria-hidden="true">👤</div>','<div class="ws-av">'+B%'user'+'</div>')
r("this.io.out('💡 '+e.aide,'ti')","this.io.out('Conseil : '+e.aide,'ti')");r("this.io.out('💡 '+t,'ti')","this.io.out('Conseil : '+t,'ti')")
r("b('nor','Unité d\\'organisation','folder'","b('nor','OU','folder'")
# --- simulateur de réseau
r("""${esc(id)}${locked(id) ? ' 🔒' : ''}</text>""","""${esc(id)}</text>${locked(id) ? '<use href="#i-lock" class="lkx" x="26" y="-36" width="22" height="22"/>' : ''}""")
r('<b>${esc(sel)} 🔒</b><p style="margin:0">','<b>${esc(sel)}</b><p style="margin:0">')
r("""<button class="chip add" data-k="${k}">+ ${KIND[k]}</button>""","""<button class="chip add" data-k="${k}">${svgI({ router: 'router', switch: 'switch', pc: 'pc', srv: 'server' }[k])}${KIND[k]}</button>""")
r("""aria-pressed="${k === tool}">${t}</button>""","""aria-pressed="${k === tool}">${CAB[k] ? `<svg class="cbl ${k}" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>` : svgI({ sel: 'cursor', ping: 'send', del: 'trash' }[k])}${t}</button>""")
r("""${k === 'droit' ? '<span class="empty">Câble :</span>' : ''}""","""${k === 'droit' ? '<span class="empty">Câble</span>' : ''}""")
# --- textes des labs Cisco et Linux
sup("'💡 Rappel (sans la réponse)\\n'","'Rappel, sans la réponse\\n'");sup("'✅ Commande attendue\\n'","'Commande attendue\\n'")
sup("🏆 Lab réussi, bravo","Lab réussi, bravo",2);sup("Ça, c\\'est passé 👍 Continue.","Ça, c\\'est passé. Continue.");sup("Ça, c\\'est accepté 👍 Continue.","Ça, c\\'est accepté. Continue.");sup("tâches. 🏆`","tâches.`",2)
r("'📚 Revoir la fiche : '","'Revoir la fiche : '");sup("`⏱ Réussi en","`Réussi en");sup("`⏱ ${fmtT(t)}","`${fmtT(t)}");r("Je regarde ton terminal… 🧐 (10 à 30 secondes)","Je regarde ton terminal… (10 à 30 secondes)")

# --- panneau de Bip
i,j=bloc("const st=document.createElement('style');st.textContent=`\n#bipV{","document.head.appendChild(st);\n");s=s[:i]+s[j:]
r("btn.className='backapp';btn.type='button';btn.textContent='🎤';btn.title='Poser une question à Bip';btn.setAttribute('aria-label','Poser une question à Bip');","btn.className='tb';btn.type='button';btn.innerHTML=svgI('bot')+'<span class=\"tl\">Demander à Bip</span>';btn.title='Poser une question à Bip, au clavier ou au micro';btn.setAttribute('aria-label','Demander à Bip');")
r('<b>🤖 Demande à Bip</b><button type="button" class="bv-x" aria-label="Fermer">✕</button>',B%'bot'+'<b>Demande à Bip</b><button type="button" class="tb bv-x" aria-label="Fermer">'+B%'x'+'</button>')
r('<button type="button" class="bv-mic" id="bvMic" aria-label="Parler à Bip">🎤</button>','<button type="button" class="btn carre bv-mic" id="bvMic" aria-label="Parler à Bip" title="Parler à Bip">'+B%'mic'+'</button>')
r('<button class="btn primary" type="submit">Demander</button></form>\n<label class="bv-o">','<button class="btn primary carre" type="submit" aria-label="Envoyer ma question" title="Envoyer">'+B%'send'+'</button></form>\n<label class="bv-o">')
r('<summary>⚙️ Régler la voix de Bip</summary>','<summary>Régler la voix de Bip</summary>');r('Petit robot 🤖</button>','Petit robot</button>');r('id="bvTest">▶ Écouter</button>','id="bvTest">'+B%'play'+'Écouter</button>');r('<b>🌟 Voix naturelle (sans Internet)</b>','<b>Voix naturelle (sans Internet)</b>')
r("dans ⚙️ Régler la voix de Bip.","dans « Régler la voix de Bip ».");sup("le micro 🎙️ du clavier","le micro du clavier",2);r("avec le micro 🎤 ou au clavier","au micro ou au clavier")
r("b.textContent='📚 Ouvrir la fiche : '+f.t;","b.className='chip';b.innerHTML=svgI('lib')+'<span>Ouvrir la fiche : '+esc(f.t)+'</span>';");r("b.type='button';b.textContent=a.more.label;","b.type='button';b.className='chip';b.textContent=a.more.label;")
r("$b('bvNatDel').onclick=async()=>{if(!confirm('Supprimer la voix naturelle de cet appareil ? Il faudra la retélécharger pour la réutiliser.'))return;delete P.nat;","$b('bvNatDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer la suppression';setTimeout(()=>{delete b.dataset.arm;b.textContent='Supprimer la voix'},6000);return}delete b.dataset.arm;b.textContent='Supprimer la voix';delete P.nat;")

# --- dépannage
_d=R('js/depannage.js')
def bouts(t):
    """découpe un fichier de fonctions : {nom: texte}, et ce qui précède la première"""
    M=[(m.start(),m[1]) for m in re.finditer(r'(?m)^(?:async )?function (\w+)\(',t)];o={}
    for k,(a,n) in enumerate(M):
        o[n]=t[a:M[k+1][0] if k+1<len(M) else len(t)]
    return t[:M[0][0]],o
tete0,F0=bouts(_d)
r("const stars=n=>n>=90?'★★★':n>=60?'★★☆':'★☆☆';\n",tete0)
for n,t in F0.items(): fonc(n,t.rstrip()+'\n')
dans('depEnd',("""<span class="eyebrow">Bilan</span>
   <div class="hud"><span class="big">${pts}/100</span><span class="streak">${stars(pts)}</span></div>""","""${depH(svgI('check'),depMot(pts))}
   <p class="casnote">${pts}<small>/100</small></p>"""),
 ("(t[3]?'✔':'✘'):'○'","(t[3]?'✓':'✗'):'·'"),('<strong>4 · Ta fiche d\'intervention</strong> <span class="empty">— comme à l\'examen : tu dois tracer ce que tu fais. Rédige la clôture du ticket.</span>',"${depH(4,'Ta fiche d\\'intervention')}<p class=\"empty\">Comme à l'examen, tu dois tracer ce que tu fais. Rédige la clôture du ticket.</p>"),
 ('<div><strong>Tes tests, un par un</strong>\n','<div><h4 style="margin-bottom:9px">Tes tests, un par un</h4>\n'),
 ('<button class="btn primary" id="depNext">Scénario suivant</button>','<button class="btn primary" id="depNext">Panne suivante</button>'),('id="depAll">Tous les scénarios</button>','id="depAll">Toutes les pannes</button>'))
r("$('#depAll').onclick=depList;","$('#depAll').onclick=()=>{depList();vHaut()};")
i,j=bloc('<section id="dep" hidden>','</section>');s=s[:i]+'<section id="dep" hidden><div id="depBox" class="exo"></div></section>'+s[j:]
# --- soirées
tete0,F0=bouts(R('js/soirs.js'))
k=F0['soRender'];a,b=k.split('const soOk=',1);F0['soRender']=a;r("function soRender(){","const soOk="+b.strip()+"\nfunction soRender(){")
for n,t in F0.items(): fonc(n,t.rstrip()+'\n')
r('<div id="soBody" style="display:flex;flex-direction:column;gap:14px"></div>','<div id="soBody" class="exo"></div>')
# --- mises en situation
fonc('casList',R('js/cas.js'))
dans('casOne',('<button class="btn" id="casBack">← Tous les exercices</button>','<button class="btn mini" id="casBack">'+B%'left'+'Tous les exercices</button>'),("e.textContent=`⏱️ ${m} min / ${x.min} min`","e.textContent=`${m} min sur ${x.min} min`"),
 ('id="casAgain">Refaire l\'exercice</button>','id="casAgain">'+B%'redo'+'Refaire l\'exercice</button>'),('<button class="btn" id="casNet">','<button class="btn" id="casNet">'+B%'net'),("${rep}/${x.q.length} questions remplies.</p>","${rep} question${rep>1?'s':''} remplie${rep>1?'s':''} sur ${x.q.length}.</p>"),
 ("c.textContent=`${x.q.filter((_,j)=>{const a=r.a[j];return Array.isArray(a)?a.length:a!=null&&a!==''}).length}/${x.q.length} questions remplies.`","{const n=x.q.filter((_,j)=>{const a=r.a[j];return Array.isArray(a)?a.length:a!=null&&a!==''}).length;c.dataset.n=n;c.textContent=`${n} question${n>1?'s':''} remplie${n>1?'s':''} sur ${x.q.length}.`}"),
 ("$('#casRep').textContent.split('/')[0]<x.q.length","+($('#casRep').dataset.n||rep)<x.q.length"),("${r.c[i].length}/${q.cr.length} points`","${r.c[i].length} critère${r.c[i].length>1?'s':''} sur ${q.cr.length}`"),
 ("`Temps conseillé : ${x.min} min`","`Temps conseillé : ${x.min} min`"),('<span class="eyebrow">Résultat</span>','<h3>Ta note</h3>'))
dans('casQ',("""`<span class="mk" aria-hidden="true">${multi?(on(k)?'☑':'☐'):(on(k)?'●':'○')}</span>`""","""`<span class="mk${multi?' c':''}" aria-hidden="true"></span>`"""),("""(good||on(k)?'':'<span class="mk"></span>')""","""(good||on(k)?'':'<span class="mk vide"></span>')"""),
 ("Question ${i+1}/${x.q.length}</span>","Question ${i+1} sur ${x.q.length}</span>"),("${c.length}/${q.cr.length} points</p>","${c.length} critère${c.length>1?'s':''} sur ${q.cr.length}</p>"))
# --- machines virtuelles
tete0,F0=bouts(R('js/vm.js'))
for n,t in F0.items(): fonc(n,t.rstrip()+'\n')
r('<div id="vmBody" style="display:flex;flex-direction:column;gap:14px"></div>','<div id="vmBody" class="exo"></div>')

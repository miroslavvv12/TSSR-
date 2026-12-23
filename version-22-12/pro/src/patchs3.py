# ---------- listes de labs, écrans de lab ----------
def ligne(debut,fin,neuf):
    """remplace le bloc qui commence à debut et finit avec fin (compris)"""
    global s
    i,j=bloc(debut,fin);s=s[:i]+neuf+s[j:]
def tete(t,p,id,u):
    return f'<div class="phd"><div><h2>{t}</h2><p>{p}</p></div><div class="phk"><span><span>{u}</span><b id="{id}"></b></span><span class="track"><i style="width:0"></i></span></div></div>'
# en-têtes
ligne('<div class="lead"><p>Choisis un lab : un petit réseau simulé','id="ciCount"></span></div>',tete('Labs Cisco',"Un petit réseau simulé et des tâches à faire dans le terminal, comme sur un vrai routeur. Si une commande est refusée, Bip t'explique pourquoi.",'ciCount','Labs réussis'))
ligne('<div class="lead"><p>Choisis un lab : des tâches à faire dans un terminal Linux','id="lxCount"></span></div>',tete('Labs Linux',"Des tâches à faire dans un terminal Linux simulé, du plus simple au plus complet. Si une commande échoue, Bip t'explique pourquoi.",'lxCount','Labs réussis'))
ligne('<div class="lead"><p>Tu montes le réseau toi-même','id="nlCount"></span></div>',tete('Monter un réseau',"Comme dans Packet Tracer : tu poses les appareils, tu branches les câbles, tu configures, puis tu regardes les paquets circuler. Les objectifs se cochent tout seuls.",'nlCount','Réseaux réussis'))
ligne('<div class="lead"><p>Un contrôleur de domaine simulé','id="wsCount"></span></div>',tete('Windows Server',"Un contrôleur de domaine simulé : tu gères les comptes, les groupes et les OU à la souris ou en PowerShell. Les missions se corrigent toutes seules.",'wsCount','Missions réussies'))
r('<div class="sclist" id="ciLabs"></div>','<div class="lbox" id="ciLabs"></div>');r('<div class="sclist" id="lxLabs"></div>','<div class="lbox" id="lxLabs"></div>')
r('<h3 class="nl-h">Exercices de mise en place</h3>\n    <div class="sclist" id="nlList"></div>\n    <h3 class="nl-h">Mes réseaux libres</h3>','<div class="lbox" id="nlList"></div>\n    <h3 class="labh">Mes réseaux libres</h3>')
r('<div id="wsList"></div>','<div class="lbox" id="wsList"></div>')

# Cisco
ligne("    q('#ciCount').textContent = `${ok}/","\n    qa('#ciLabs .sc').forEach(",r"""    LabUI.prog('ciCount', ok, LABS.filter(l => l.tasks.length).length);
    const G = ['Prise en main', 'VLAN', 'Routage', 'Passerelle de secours', 'Services et sécurité', 'Dépannage', 'Au hasard et libre'],
      gr = t => G[/^Dépannage/.test(t) ? 5 : /aléatoire|Défi du jour|Bac à sable/.test(t) ? 6 : /VLAN|Trunk/.test(t) ? 1 : /HSRP|GLBP/.test(t) ? 3 : /EIGRP|OSPF|Routage|RIP/.test(t) ? 2 : /ACL|NAT|DHCP|SSH|contrôle/.test(t) ? 4 : 0];
    LabUI.liste(q('#ciLabs'), 'cisco', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length; let vieux = false; if (l.stale) try { vieux = !s.net || l.stale(JSON.parse(s.net)); } catch (e) { vieux = true; }
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, g: gr(l.titre), libre: !T, st: vieux ? '' : s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans tâche' : vieux ? 'Nouveau défi aujourd\'hui' : s.done ? 'Réussi' : s.n ? `${s.n} tâche${s.n > 1 ? 's' : ''} sur ${T}` : `${T} tâches` }; }).sort((a, b) => G.indexOf(a.g) - G.indexOf(b.g)));
    qa('#ciLabs .sc').forEach(""")
# Linux
ligne("    q('#lxCount').textContent = `${ok}/","\n    qa('#lxLabs .sc').forEach(",r"""    LabUI.prog('lxCount', ok, LABS.filter(l => l.tasks.length).length);
    LabUI.liste(q('#lxLabs'), 'linux', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length;
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, libre: !T, st: s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans tâche' : s.done ? 'Réussi' : s.n ? `${s.n} tâche${s.n > 1 ? 's' : ''} sur ${T}` : `${T} tâches` }; }));
    qa('#lxLabs .sc').forEach(""")
# simulateur de réseau
ligne("  q('#nlCount').textContent = `${done}/${X.E.length} réussis`;","\n  qa('#nlList .sc').forEach(",r"""  LabUI.prog('nlCount', done, X.E.length);
  LabUI.liste(q('#nlList'), 'netlab', X.E.map((e, i) => { const s = ST.ex[e.id] || {}; return { at: `data-id="${e.id}"`, n: i + 1, t: e.t, l: e.niv, g: ['', 'Les bases', 'Les bases', 'VLAN, DHCP et routes statiques', 'Relier les VLAN, sortir sur Internet', 'Comme en entreprise'][e.niv],
    st: s.done ? 'ok' : s.n ? 'run' : '', m: (s.done ? 'Réussi' : s.n ? `${s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''}` : '') + (s.done || s.n ? ' · ' : '') + e.min + ' min' }; }));
  q('#nlFree').innerHTML = LabUI.carte({ at: 'data-new="1"', ic: 'plus', t: 'Nouveau réseau', m: 'Construis ce que tu veux' }) + ST.free.map((f, i) => { const n = Object.keys(f.net.devs).length; return LabUI.carte({ at: `data-free="${i}"`, ic: 'net', t: f.name, m: `${n} appareil${n > 1 ? 's' : ''}` }); }).join('');
  qa('#nlList .sc').forEach(""")
# Windows Server
ligne("  q('#wsCount').textContent=`${n} mission","\n  qa('#wsList .sc').forEach(",r"""  LabUI.prog('wsCount',n,N);let k0=0;
  LabUI.liste(q('#wsList'),'winsrv',[1,2,3,4,0].flatMap(v=>L.filter(m=>m.n===v).map(m=>{const k=ST.run[m.id],c=k&&k.ok||0,T=m.T.length;return{at:`data-id="${m.id}"`,n:++k0,ic:T?'':'win',t:m.t,l:0,g:v?WsMis.NV[v]:'Sans consigne',libre:!T,st:ST.done[m.id]?'ok':c?'run':'',p:c/T,
    m:!T?'Société déjà en place':(ST.done[m.id]?'Réussie · ':c?`${c} tâche${c>1?'s':''} sur ${T} · `:'')+m.min+' min · '+(m.mode==='ps'?'PowerShell':'souris ou PowerShell')}})));
  qa('#wsList .sc').forEach(""")

# ---------- barre du haut d'un lab ----------
for t in ('Tous les labs',"Tous les exercices","Toutes les missions"): rx(r'<button class="btn" id="(ciBack|lxBack|nlBack|wsBack)">← '+t+'</button>',lambda m:f'<button class="btn mini" id="{m[1]}">{ico("left")}{t}</button>')
r('<button class="btn" data-lz="-1" aria-label="Texte plus petit">A−</button>','<button class="tb" data-lz="-1" aria-label="Texte plus petit" title="Texte plus petit">A−</button>',4)
r('<button class="btn" data-lz="1" aria-label="Texte plus grand">A+</button>','<button class="tb" data-lz="1" aria-label="Texte plus grand" title="Texte plus grand">A+</button>',4)
r('<button class="btn lfull" aria-pressed="false">⛶ Plein écran</button>',f'<button class="btn mini lfull" aria-pressed="false">{ico("full")}Plein écran</button>',4)

# ---------- consignes et terminaux ----------
# la notion et le récapitulatif passent dans la colonne des consignes : le terminal garde toute la hauteur
not_=ote('    <details class="card ci-notion" id="ciNot">','</details>\n').replace('class="card ci-notion"','class="ci-notion"').replace('📘 La notion de ce lab (à lire avant de commencer)',ico('book')+'<span>La notion de ce lab<small>À lire avant de commencer</small></span>').strip()
r('    <div class="card ci-recap" id="ciRecap" hidden></div>\n','')
r('      <p style="margin:0" id="ciIntro"></p>\n','      <p id="ciIntro"></p>\n      '+not_+'\n');r('      <p style="margin:0" id="lxIntro"></p>\n','      <p id="lxIntro"></p>\n')
r('<div class="ci-done" id="ciDone" hidden>✓ Lab réussi : toutes les tâches sont validées.</div>','<div class="ci-done" id="ciDone" hidden>'+ico('check')+'Lab réussi : toutes les tâches sont validées.</div>\n      <div class="ci-recap" id="ciRecap" hidden></div>')
r('<div class="ci-done" id="lxDone" hidden>✓ Lab réussi : toutes les tâches sont validées.</div>','<div class="ci-done" id="lxDone" hidden>'+ico('check')+'Lab réussi : toutes les tâches sont validées.</div>')
efface=lambda id:f'<button class="tclr" id="{id}">Effacer l\'écran</button>'
r("""      <div class="chips" id="ciDevs"></div>
      <div>
        <pre class="term" id="ciOut\"""","""      <div class="termw">
        <div class="tbar2"><div class="tdevs" id="ciDevs" role="group" aria-label="Appareils"></div>"""+efface('ciClr')+"""</div>
        <pre class="term" id="ciOut\"""")
r("""      <div>
        <pre class="term" id="lxOut\"""","""      <div class="termw">
        <div class="tbar2"><div class="tdevs"><b>"""+ico('term')+"""tssr-pc</b></div>"""+efface('lxClr')+"""</div>
        <pre class="term" id="lxOut\"""")
r('<button class="btn" id="ciClr">Effacer l\'écran</button>','');r('<button class="btn" id="lxClr">Effacer l\'écran</button>','')
r("""        <div class="ws-con" id="wsCon" hidden>
          <pre class="term\"""","""        <div class="ws-con" id="wsCon" hidden>
          <div class="termw"><div class="tbar2"><div class="tdevs"><b>"""+ico('term')+"""Administrateur : Windows PowerShell</b></div><button class="tclr" id="wsMemo" aria-expanded="false">Aide-mémoire</button>"""+efface('wsCls')+"""</div>
          <pre class="term\"""")
r("""hidden aria-label="Saisie masquée"></div>
          <div class="term-keys"><button class="btn" id="wsTab">Tab</button><button class="btn" id="wsUp">↑</button><button class="btn" id="wsCls">Effacer l'écran</button><button class="btn" id="wsMemo" aria-expanded="false">Aide-mémoire</button></div>""","""hidden aria-label="Saisie masquée"></div></div>
          <div class="term-keys"><button class="btn" id="wsTab">Tab</button><button class="btn" id="wsUp">↑</button></div>""")
for p in ('ci','lx'):
    i,j=bloc(f'id="{p}BudActs" hidden>','</div>');t=s[i:j]
    for a,b in (('🧠',ico('spark')),('🆘',ico('sos')),('🤔',ico('q')),('📘',ico('book')),('📍',ico('pin')),('✨',ico('bulb'))): assert t.count(a+' ')==1,a;t=t.replace(a+' ',b)
    s=s[:i]+t+s[j:]
r('<small>· ton coach (touche-moi)</small>',"<small>· touche-moi si tu bloques</small>",3)
# sur grand écran, les questions à poser à Bip sont toujours visibles
r("budOops = false; acts.hidden = true;","budOops = false; acts.hidden = innerWidth < 1000;",2)
# terminal : l'invite, la commande et les erreurs se distinguent du reste
r("    out.textContent = outs[dev]; ps.textContent = pr;","    LabUI.term(out, outs[dev]); ps.textContent = pr;")
r("  function paint() { out.textContent = screen;","  function paint() { LabUI.term(out, screen);")
r("const paint = () => { out.textContent = outs[id];","const paint = () => { LabUI.term(out, outs[id]);")
# fenêtre d'un appareil du simulateur : même terminal
i,j=bloc("""  B.innerHTML = `<pre class="term" tabindex="0" aria-label="Terminal de ${esc(id)}"></pre>""",'\n');t=s[i:j]
k=t.index('<div class="nl-tip"');t=t[:k]+'</div>'+t[k:];t=t.replace('`<pre class="term"','`<div class="termw"><pre class="term"',1);s=s[:i]+t+s[j:]

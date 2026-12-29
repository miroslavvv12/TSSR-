/* =====================================================================
   Interface : terminal, appareils, panneau du lab (section #cisco)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('cisco'); if (!root) return;
  const S = CiscoSim, L = CiscoLabs, LABS = CiscoLabs.LABS;
  /* La CLI et les consignes peuvent être dans une autre fenêtre (trois-colonnes.js) : on cherche partout. */
  let COL = null; const ici = () => COL ? [root, ...COL.racines()] : [root];
  const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr2-cisco'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const strip = (k, v) => k === 'pend' ? undefined : v;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  for (const k in ST.labs) if (k.startsWith('cible-')) delete ST.labs[k];   // un exercice ciblé ne dure que le temps de la page
  let CIB = null;   // l'exercice ciblé ouvert (7h-exercices-cibles.js)
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } if (RET) RET.note(ST.labs[lab.id].net, fait); };
  let RET = null, fait = '', lab = null, N = null, dev = null, outs = {}, hpos = {}, ouverts = [], brouillon = {}, TR = null, vt = false, der = null, taille = null, showAll = false, armReset = false;
  const out = q('#ciOut'), inp = q('#ciIn'), ps = q('#ciPs');
  const kindName = { router: 'Routeur', switch: 'Switch', pc: 'PC' };

  function welcome(d) {
    if (d.kind === 'pc') return `${d.id} : invite de commandes Windows.\nCommandes : ipconfig, ipconfig /renew, ping <IP>, curl http://<IP>, ssh -l <utilisateur> <IP>, telnet <IP>. Tape help pour la liste.\n`;
    return `${d.id} (${d.kind === 'router' ? 'routeur Cisco 1941' : 'switch Cisco 2960'}) : connexion console.\nAide : « ? » liste les commandes, Tab complète, ↑ ↓ rappellent l'historique.\n\nPress RETURN to get started!\n`;
  }
  function loadLab(id, fresh) {
    relit(); vieux = false;
    if (lab && lab.cible && lab.id !== id) { delete ST.labs[lab.id]; CIB = null; }
    lab = CIB && CIB.id === id ? CIB : LABS.find(l => l.id === id) || LABS[0]; if (!lab.cible) ST.cur = lab.id; else if (!lab.cible.v) { lab.cible.fois = 0; lab.cible.dit = ''; } q('#ciView').dataset.lab = lab.id;
    if (fresh && ST.labs[lab.id]) Object.assign(ST.labs[lab.id], { h: 0, n: 0 });   // nouveau passage : aide et objectifs repartent de zéro
    const s = !fresh && ST.labs[lab.id] && ST.labs[lab.id].net;
    N = null; if (s) { try { N = JSON.parse(s); } catch (e) { N = null; } }
    if (N && lab.stale && lab.stale(N)) N = null;
    if (!N) N = lab.make(); else { try { S.fixup(N); } catch (e) { N = lab.make(); } }
    if (N.params && 'p' in lab) lab.p = N.params;
    for (const d of Object.values(N.devs)) d.pend = null;
    oublie(); der = null; outs = {}; hpos = {}; ouverts = []; brouillon = {}; dev = null; inp.value = ''; showAll = false; armReset = false;
    renderLabs(); renderBrief(); showDev(lab.devs[0]); check(); save(); RET.debut(ST.labs[lab.id].net);
  }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('ciCount', ok, LABS.filter(l => l.tasks.length).length);
    const G = ['Prise en main', 'VLAN', 'Routage', 'Passerelle de secours', 'Services et sécurité', 'Dépannage', 'Au hasard et libre'],
      gr = t => G[/^Dépannage/.test(t) ? 5 : /aléatoire|Défi du jour|Bac à sable/.test(t) ? 6 : /VLAN|Trunk/.test(t) ? 1 : /HSRP|GLBP/.test(t) ? 3 : /EIGRP|OSPF|Routage|RIP/.test(t) ? 2 : /ACL|NAT|DHCP|SSH|contrôle/.test(t) ? 4 : 0];
    LabUI.liste(q('#ciLabs'), 'cisco', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length; let vieux = false; if (l.stale) try { vieux = !s.net || l.stale(JSON.parse(s.net)); } catch (e) { vieux = true; }
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, g: gr(l.titre), libre: !T, st: vieux ? '' : s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans objectif' : vieux ? 'Nouveau défi aujourd\'hui' : s.done ? 'Réussi' : s.n ? `${obj(+s.n)} sur ${T}` : obj(T) }; }).sort((a, b) => G.indexOf(a.g) - G.indexOf(b.g)));
    qa('#ciLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); });
  }
  function openLab() { if (lab.chrono && !N.t0) { N.t0 = Date.now(); save(); } chronoTick(); q('#ciPick').hidden = true; q('#ciView').hidden = false; Volet.labo(); vHaut(); if (!ouverts.length) showDev(lab.devs[0]); COL.ouvre(); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#ciBack').onclick = () => { if (lab.cible) loadLab(ST.cur || LABS[0].id); renderLabs(); q('#ciView').hidden = true; q('#ciPick').hidden = false; vHaut(); };
  q('#ciPick').addEventListener('labs', renderLabs);

  // Indice en 2 temps : 1) rappel de la notion / méthode (sans la commande) ; 2) commande attendue + explication ; puis on cache.
  function hintPaint(btn, box, t, k) {
    if (!t) { box.hidden = true; return; }
    box.hidden = k === 0; box.classList.toggle('h2', k === 2);
    box.textContent = k === 1 ? 'Rappel, sans la réponse\n' + (t[3] || L.autoRappel(t)) : k === 2 ? 'Commande attendue\n' + L.solExplain(t) : '';
    btn.textContent = k === 0 ? 'Indice' : k === 1 ? 'Voir la commande' : 'Cacher l\'indice';
  }
  function renderBrief() {
    q('#ciTitle').textContent = lab.cible ? lab.titre : `Lab ${lab.n} · ${lab.titre}`;
    q('#ciLvl').textContent = lab.cible ? 'Quelques minutes' : `Difficulté ${lab.niv} sur 5`;
    q('#ciIntro').textContent = lab.cible ? typo(lab.intro) : lab.intro || ''; q('#ciSav').textContent = window.SAVOIRS_TXT('cisco', lab.id); q('#ciTopo').textContent = lab.topo;
    const tasks = lab.tasks; TK = tasks;
    q('#ciTasks').innerHTML = tasks.map((T, i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(T[0]).replace(/ (?=[:;!?»])/g, '\u00a0')}<\/span><button class="link hb" data-i="${i}">Indice<\/button>${metaHtml(T)}<pre class="hint" hidden><\/pre><\/li>`).join('') || '<li class="free">Aucun objectif : configure ce que tu veux, puis vérifie avec show et ping.<\/li>';
    qa('#ciTasks .hb').forEach(b => { let k = 0; b.onclick = () => { k = (k + 1) % 3; aide(k); hintPaint(b, b.parentElement.querySelector('.hint'), TK[+b.dataset.i], k); if (k === 2) bloque(+b.dataset.i); }; });
    qa('#ciTasks .ci-devb').forEach(b => b.onclick = () => ouvreDev(b.dataset.v));
    renderNotion(); q('#ciRecap').hidden = true; budReset();
    q('#ciSol').hidden = !lab.tasks.length; q('#ciCmp').hidden = !lab.tasks.length || !!lab.cible; q('#ciSol').textContent = 'Voir toutes les solutions';
    q('#ciReset').textContent = lab.cible ? 'Recommencer cet exercice' : 'Recommencer ce lab';
  }
  let TK = [];
  /* Pour chaque tâche : sur quel appareil et dans quel mode commencer, sans donner la commande */
  function taskMeta(t) {
    const inTxt = x => lab.devs.filter(id => new RegExp('(^|[^\\w-])' + id.replace(/[-]/g, '\\-') + '(?![\\w-])').test(x));
    const lead = /^\s*(?:Sur|Depuis|Dans|De)\s+([^,:]+)[,:]/.exec(t[0]);
    let devs = lead && inTxt(lead[1]).length ? inTxt(lead[1]) : inTxt(t[0]);
    const net = lab.devs.filter(id => N.devs[id] && N.devs[id].kind !== 'pc');
    if (!devs.length && net.length === 1) devs = net;
    else if (!devs.length && !/panne|tous les|chaque/i.test(t[0])) { const k = lab.tasks.findIndex(x => x[0] === t[0]); if (k > 0) devs = taskMeta(lab.tasks[k - 1]).devs; }
    const skip = /^(enable|en|conf t|configure terminal|end|exit|)$/i, first = String(t[1] || '').split('\n').map(x => x.trim()).find(x => !skip.test(x)) || '';
    const doc = L.CMD_DOC.find(([re]) => re.test(first)), d0 = devs[0] && N.devs[devs[0]];
    let mode = d0 && d0.kind === 'pc' ? 'pc' : doc ? doc[1] : null; if (mode === 'any' || mode === 'user') mode = null;
    const M = mode && L.MODES[mode], name = d0 ? d0.id : '$1';
    return { devs, inv: M ? (mode === 'pc' ? 'C:\\>' : M[0].replace(/^(R1|S1)/, name)) : null, how: M ? M[1] + ' : ' + M[2].replace(/\b(R1|S1)\b/g, name) : '' };
  }
  function metaHtml(t) { const m = taskMeta(t); if (!m.devs.length && !m.inv) return '';
    return `<span class="ci-tmeta">${m.devs.map(id => `<button class="ci-devb" data-v="${esc(id)}" title="Ouvrir la console de ${esc(id)}">${esc(id)}<\/button>`).join('')}${m.inv ? `<span title="${esc(m.how)}">commence en <code>${esc(m.inv)}<\/code><\/span>` : ''}<\/span>`; }
  /* Annuler, rétablir : l'état du réseau juste avant. Les commandes tapées, le chrono et les preuves de réussite ne reviennent pas en arrière. */
  function remet(t) {
    const av = N; N = JSON.parse(t); S.fixup(N); for (const d of Object.values(N.devs)) { d.pend = null; d.hist = (av.devs[d.id] || {}).hist || d.hist; }
    for (const k of ['pr', 't0', 'tDone']) if (av[k] != null) N[k] = av[k]; if (N.params && 'p' in lab) lab.p = N.params;
    hpos = {}; inp.value = ''; brouillon = {}; paint(); check(); if (vt && q('#ciTrV')) q('#ciTrV').hidden = sigN() === TR.sig; budN = (ST.labs[lab.id] || {}).n || 0; save();
  }
  function drawSch() { const f = curIdx(); CiscoSchema.draw(q('#ciSch'), N, lab, vt ? null : dev, f >= 0 && lab.tasks[f] ? taskMeta(lab.tasks[f]).devs : [], ouvreDev, taille); if (vt) INSP.replace(); }
  /* ---------- Inspecteur de paquets (5c, 5d) : l'onglet « Trajet » ----------
     TR : le paquet choisi { de, dst, port }. Suivre un paquet ne change rien au réseau : aucun objectif n'est validé par là. */
  const INSP = InspecteurUI.monte({ svg: () => q('#ciSch svg'), pos: id => { const g = q(`#ciSch .dv[data-v="${id}"]`), m = g && /translate\(([-\d.]+)[ ,]+([-\d.]+)/.exec(g.getAttribute('transform')); return m && { x: +m[1], y: +m[2] }; } });
  const oublie = () => { TR = null; vt = false; INSP.ferme(); vueT(); }, PORTS = [[0, 'Ping'], [80, 'Web (80)'], [443, 'Web sécurisé (443)'], [22, 'SSH (22)'], [23, 'Telnet (23)']];
  const adrs = id => { const d = N.devs[id]; return d.kind === 'pc' ? d.ip != null ? [['', d.ip]] : [] : Object.entries(d.ifs).filter(([, i]) => i.ip != null).map(([n, i]) => [S.shortIf(n), i.ip]); }, ids = () => Object.keys(N.devs);
  /* Le terminal et le trajet partagent la colonne de droite */
  function vueT() { q('#ciTr').hidden = !vt; q('#ciCli .cli-c').hidden = vt; q('#ciClr').hidden = vt; }
  /* p : { de, dst, port, avant } ; avant = ce que les tables ARP contenaient avant la commande tapée */
  function suivre(p) {
    if (chronoLocked()) { say(`Défi chronométré : l'inspecteur est disponible à ${fmtT(lab.cur().min * 30000)}. En attendant : ping, tracert et les commandes show.`, 'think', 'Inspecteur indisponible'); return; }
    const pcs = ids().filter(i => N.devs[i].kind === 'pc' && N.devs[i].ip != null), de = p && p.de || TR && N.devs[TR.de] && TR.de || pcs[0] || lab.devs[0], loin = pcs.filter(i => i !== de).pop() || ids().find(i => i !== de && adrs(i).length);
    TR = { de, dst: p && p.dst != null ? p.dst : TR && TR.dst != null ? TR.dst : loin ? adrs(loin)[0][1] : null, port: p ? p.port || 0 : TR ? TR.port : 0 };
    vt = true; renderDevs(); COL.ouvre(); COL.devant(); envoie(p && p.avant); if (matchMedia('(pointer:fine)').matches) { const b = q('#ciTr [data-c=jeu]'); if (b) b.focus({ preventScroll: true }); }
  }
  function choix() {
    const A = ids().flatMap(id => adrs(id).map(([n, x]) => [x, `${id}${n ? ' ' + n : ''} · ${S.n2ip(x)}`])), op = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`; if (TR.dst != null && !A.some(a => a[0] === TR.dst)) A.push([TR.dst, S.n2ip(TR.dst) + ' (aucun appareil)']);
    return `<form class="in-f"><label>De<select data-f="de">${ids().filter(i => N.devs[i].kind !== 'ap').map(i => op(i, i, i === TR.de)).join('')}</select></label><label>Vers<select data-f="dst">${A.map(([x, t]) => op(x, t, x === TR.dst)).join('')}</select></label><label>Envoi<select data-f="port">${PORTS.map(([x, t]) => op(x, t, x === TR.port)).join('')}</select></label><button class="btn mini" type="submit">Envoyer</button></form>`;
  }
  function envoie(avant) {
    const Z = q('#ciTr'); vueT(); INSP.ferme(); const o = TR.port ? { proto: 'tcp', dport: TR.port } : {}, moi = TR.dst != null && adrs(TR.de).some(a => a[1] === TR.dst), seul = t => { Z.innerHTML = choix() + `<p class="empty">${esc(t)}</p>`; ecoute(); drawSch(); };
    if (TR.dst == null) return seul('Aucun autre appareil n\'a encore d\'adresse IP : il n\'y a rien à joindre.'); if (moi) return seul('Choisis un autre appareil que l\'expéditeur.');
    TR.sig = sigN(); INSP.charge(InspecteurIOS.suit(N, TR.de, TR.dst, { ...o, avant }), { vite: true, tete: choix() + '<p class="in-n" id="ciTrV" hidden>Le réseau a changé depuis : clique sur « Envoyer » pour refaire le trajet.</p>', panne: EST_PANNE('cisco', lab.id), aide: () => aide(1) }); INSP.dessine(Z); ecoute(); drawSch();
  }
  function ecoute() { const F = q('#ciTr .in-f'); F.onsubmit = e => { e.preventDefault(); const v = n => F.querySelector(`[data-f=${n}]`).value; if (chronoLocked()) return suivre(); TR = { de: v('de'), dst: v('dst') ? +v('dst') : null, port: +v('port') }; envoie(); }; }
  const sigN = () => Retour.signe(JSON.stringify(N, strip), (k, o) => k === 'fhrp' || k === 'leases' || Retour.reseau(k, o));   /* HSRP et baux DHCP : calculés, pas réglés */
  function retourT() { vt = true; renderDevs(); vueT(); INSP.dessine(q('#ciTr')); if (!INSP.t) return envoie(); ecoute(); q('#ciTrV').hidden = sigN() === TR.sig; drawSch(); }
  /* Le dernier test tapé dans un terminal : « Suivre un paquet » le reprend */
  function testTape(raw, d, avant) {
    const m = /^\s*(?:do\s+)?(ping|tracert|traceroute|tnc|test-netconnection|curl|telnet|ssh)\b(.*)$/i.exec(raw), ip = m && /\b(\d+\.\d+\.\d+\.\d+)\b/.exec(m[2]), dst = ip && S.ip2n(ip[1]); if (!m || dst == null) return;
    const c = m[1].toLowerCase(), po = /-port\s+(\d+)/i.exec(m[2]); der = { de: d.id, dst, port: po ? +po[1] : { curl: /https:/i.test(m[2]) ? 443 : 80, telnet: 23, ssh: 22 }[c] || 0, avant }; if (!PORTS.some(p => p[0] === der.port)) der.port = 0; q('#ciInsp').title = `Reprendre le dernier test : ${d.id} vers ${ip[1]}`;
  }
  q('#ciInsp').onclick = () => { const p = der; der = null; q('#ciInsp').title = ''; suivre(p); };
  /* La place du schéma est mesurée quand elle change, pas à chaque commande. */
  let attS = 0; if (window.ResizeObserver) new ResizeObserver(L => { const r = L[0].contentRect; if (!r.width || !r.height) return; taille = { w: r.width, h: r.height }; if (!attS) attS = requestAnimationFrame(() => { attS = 0; if (N) drawSch(); }); }).observe(q('#ciSch'));
  q('#ciLeg').onclick = () => { const t = q('#ciLegT'); t.hidden = !t.hidden; q('#ciLeg').setAttribute('aria-expanded', String(!t.hidden)); };
  /* ---------- Assistant : dit ce qui vient de se passer, puis aide par paliers ---------- */
  const bud = q('#ciBuddy'), bubble = q('#ciCoach'), acts = q('#ciBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const ASTUCES = ['Tab complète le mot que tu as commencé : « conf » + Tab → « configure ».', 'Tape ? pour voir les commandes possibles dans le mode où tu es. « show ? » liste tout ce qu\'on peut afficher.', 'En configuration, ajoute « do » devant une commande show ou ping : do show ip interface brief.', 'Lis l\'invite avant de taper : R1> utilisateur, R1# privilégié, R1(config)# configuration, R1(config-if)# interface.', 'end (ou Ctrl+Z) te ramène directement en mode privilégié, d\'où que tu sois.', 'Les flèches ↑ et ↓ rappellent tes commandes précédentes : pratique pour corriger une faute.', 'Les abréviations marchent : conf t, int g0/1, sh ip int br, copy run start.', 'Après chaque étape, vérifie : show ip interface brief, show ip route, show running-config.', 'Un ping qui échoue ? Pense à l\'aller ET au retour : chaque routeur doit connaître les deux réseaux.', 'Sur un PC, ipconfig affiche son adresse et sa passerelle ; tracert montre par où passent les paquets.'];
  const ASI = { neutral: 'assist', happy: 'check', oops: 'alert', think: 'bulb' }, AST = { neutral: 'Assistant', happy: 'Objectif validé', oops: 'Commande refusée', think: 'Indice' };
  function say(text, mood, titre) { const m = mood || 'neutral'; bubble.classList.remove('ai'); q('#ciAsT').textContent = titre || AST[m]; q('#ciAsI').setAttribute('href', '#i-' + ASI[m]); bubble.textContent = text; bubble.scrollTop = 0; bud.dataset.mood = m; }
  /* Aide utilisée dans ce lab : 0 aucune, 1 la méthode, 2 la commande. Elle compte dans le niveau de maîtrise. */
  function aide(k) { if (lab.cible) lab.cible.h = Math.max(lab.cible.h || 0, k); const s = ST.labs[lab.id] = ST.labs[lab.id] || {}; AIDE('cisco', lab.id); if ((s.h || 0) < k) { s.h = k; save(); } }
  const obj = n => `${n} objectif${n > 1 ? 's' : ''}`;
  /* Ce qui bloque : quel savoir-faire est en cause (js/app/24c-ce-qui-bloque.js) */
  const faits = () => qa('#ciTasks li[data-i]').map(li => li.classList.contains('ok')), ouLi = i => q(`#ciTasks li[data-i="${i}"]`);
  const bloque = i => BLOQUE.aide('cisco', lab.id, i, faits(), ouLi);
  function curIdx() { return qa('#ciTasks li[data-i]').findIndex(li => !li.classList.contains('ok')); }
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; if (libBtn) libBtn.hidden = true;
    budN = (ST.labs[lab.id] || {}).n || 0; const T = lab.tasks.length;
    if (!T) say('Bac à sable : aucune consigne. Chaque commande refusée est expliquée ici.');
    else if (budN) say(`${obj(budN)} sur ${T} ${budN > 1 ? 'validés' : 'validé'}.`, 'neutral', 'Lab repris');
    else say('Chaque commande refusée est expliquée ici. « Indice » donne d\'abord la méthode, puis la commande.'); }
  function budAfter(raw, tip, n0, n1, refus, faits) {
    budN = n1; const T = lab.tasks, f = curIdx();
    if (tip) { budTip = tip; budOops = true; say(tip, 'oops', refus ? 'Commande refusée' : 'À vérifier'); if (!lab.cible) try { window.TSSRErr && window.TSSRErr({ k: 'cisco', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && T[f] ? T[f][0] : '' }); } catch (e) {} return; }
    if (T.length && n1 === T.length && n0 < n1) { budOops = false; if (lab.cible) { say(lab.cible.dit || '', 'happy', 'Exercice terminé'); return; } const h = (ST.labs[lab.id] || {}).h || 0; say(`${obj(n1)} sur ${T.length}. ${h ? 'Réussi avec un indice : niveau Guidé. Refais-le sans aide pour passer Autonome.' : 'Réussi sans aide : niveau Autonome.'} Le bilan est sous les objectifs.`, 'happy', 'Lab réussi'); return; }
    if (n1 > n0) { budOops = false; const c = (faits || []).map(i => T[i][5]).filter(Boolean).join(' '); say(`${c ? c + '\n' : ''}${n1} sur ${T.length}.${f >= 0 ? ` Suite : ${T[f][0]}` : ''}`, 'happy', n1 - n0 > 1 ? `${n1 - n0} objectifs validés` : 'Objectif validé'); return; }
    if (n1 < n0) { say(`Cette commande a défait un objectif déjà validé. ${n1} sur ${T.length}.`, 'oops', 'Objectif perdu'); return; }
    if (budOops && raw.trim()) { budOops = false; say(f >= 0 ? `En cours : ${T[f][0]}` : 'Aucune erreur sur la dernière commande.', 'neutral', 'Commande acceptée'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque' && chronoLocked()) { say(`Défi chronométré : pas d'indice avant ${fmtT(lab.cur().min * 30000)}. En attendant : « ? » et les commandes show.`, 'think', 'Indice indisponible'); return; }
    if (a === 'bloque') { if (!T.length) { say('Aucune consigne ici. Commence par enable, puis configure terminal, et tape ? pour lister les commandes.', 'think'); return; } if (f < 0) { say('Tous les objectifs sont validés. « Recommencer ce lab » le remet à zéro.', 'neutral'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1); aide(budH); if (budH === 2) bloque(f);
      say(budH === 1 ? `${T[f][3] || L.autoRappel(T[f])}\nClique encore sur « Indice » pour voir la commande.` : L.solExplain(T[f]), 'think', `Objectif ${f + 1}, ${budH === 1 ? 'la méthode' : 'la commande'}`); return; }
    if (a === 'pourquoi') { say(budTip || 'Aucune commande refusée pour l\'instant.', budTip ? 'oops' : 'neutral', budTip ? 'Dernière erreur' : 'Assistant'); return; }
    if (a === 'ia') { if (chronoLocked()) { say(`Défi chronométré : pas d'analyse avant ${fmtT(lab.cur().min * 30000)}. En attendant : « ? » et les commandes show.`, 'think', 'Analyse indisponible'); return; }
      window.tssrBipAI({ kind: 'Cisco IOS (simulateur de type Packet Tracer)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return L.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#ciTasks li.ok .tx').map(e => e.textContent), screen: q('#ciOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'astuce') say(ASTUCES.join('\n'), 'neutral', 'Astuces du terminal');
  }
  qa('#ciBudActs button').forEach(b => b.onclick = () => budAct(b.dataset.b));
  // La notion du lab (en tête) : ce que c'est, à quoi ça sert, un exemple, les mots à connaître
  function renderNotion() {
    const n = L.NOTIONS[lab.id], box = q('#ciNot'); if (!n) { box.hidden = true; return; } box.hidden = false;
    const s = ST.labs[lab.id] || {}; box.open = !s.n && !s.done;
    q('#ciNotB').innerHTML = `<p><b>Ce que c'est.<\/b> ${esc(n.quoi)}<\/p><p><b>À quoi ça sert.<\/b> ${esc(n.sert)}<\/p><p><b>Exemple concret.<\/b> ${esc(n.ex)}<\/p>` + (n.mots.length ? `<h4 aria-level="2">Les mots à connaître<\/h4><dl>${n.mots.map(([t, d]) => `<dt>${typo(esc(t))}<\/dt><dd>${typo(esc(d))}<\/dd>`).join('')}<\/dl>` : '');
  }
  // Récapitulatif de fin de lab
  function renderRecap() {
    const box = q('#ciRecap'); if (lab.cible) { box.innerHTML = erBilan(lab.cible); box.hidden = false; return; }
    const n = L.NOTIONS[lab.id] || {}, R = L.recap(lab);
    box.innerHTML = `<span class="eyebrow">✓ Lab réussi · récapitulatif<\/span>` + (n.learn && n.learn.length ? `<h4 aria-level="2">Ce que tu as appris<\/h4><ul>${n.learn.map(x => `<li>${typo(esc(x))}<\/li>`).join('')}<\/ul>` : '') +
      `<h4 aria-level="2">Les commandes utilisées<\/h4><div class="rc-tab">${R.map(x => `<div class="rc"><code>${esc(x.c)}<\/code><span class="rc-m">${esc(x.mode[0])} · ${esc(x.mode[1])}<\/span><span>${esc(x.quoi)}<\/span><\/div>`).join('')}<\/div>`;
    box.hidden = false;
  }
  function renderDevs() { Colonnes.onglets(q('#ciDevs'), ouverts.map(id => ({ k: id, t: id, titre: kindName[N.devs[id].kind] })).concat(TR ? [{ k: '*', t: 'Trajet', titre: 'Le dernier paquet suivi, pas à pas' }] : []), vt ? '*' : dev, { choisit: k => k === '*' ? retourT() : showDev(k), ferme: fermeDev }); }
  function fermeDev(id) { if (id === '*') { oublie(); if (dev) return showDev(dev); renderDevs(); drawSch(); return COL.ferme(); }
    const i = ouverts.indexOf(id); if (i < 0) return; ouverts.splice(i, 1); delete brouillon[id]; if (id !== dev || vt) { if (id === dev) dev = ouverts[i] || ouverts[i - 1] || null; return renderDevs(); } const n = ouverts[i] || ouverts[i - 1]; dev = null; inp.value = '';
    if (!n && TR) return retourT();
    if (n) return showDev(n); renderDevs(); drawSch(); COL.ferme(); }
  /* Depuis le schéma ou les consignes : ouvre l'onglet, et la CLI si elle était fermée */
  function ouvreDev(id) { showDev(id); COL.ouvre(); COL.devant(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  function showDev(id) {
    if (vt) { vt = false; INSP.arrete(); vueT(); }
    if (dev && dev !== id) { brouillon[dev] = inp.value; inp.value = brouillon[id] || ''; } dev = id; if (!ouverts.includes(id)) ouverts.push(id); renderDevs();
    if (!outs[id]) outs[id] = welcome(N.devs[id]);
    paint(); drawSch(); if (matchMedia('(pointer:fine)').matches) inp.focus();
  }
  function eff() { const d = N.devs[dev]; return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
  function paint() {
    if (!dev) return; const d = eff(); const pr = S.prompt(N.devs[dev], N);
    LabUI.term(out, outs[dev]); ps.textContent = pr;
    inp.type = d.pend && d.pend.secret ? 'password' : 'text';
    LabUI.bas(out);
  }
  function write(s) { outs[dev] += s; const L = outs[dev].split('\n'); if (L.length > 600) outs[dev] = L.slice(-600).join('\n'); }
  function check() {
    if (!lab.tasks.length) { q('#ciProg').textContent = ''; drawSch(); return 0; }
    let n = 0;
    lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(N); } catch (e) { } if (r) n++; const li = q(`#ciTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    drawSch();
    BLOQUE.leve('cisco', lab.id, faits());
    const all = n === lab.tasks.length;
    q('#ciProg').textContent = `${obj(n)} sur ${lab.tasks.length}`;
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    if (all && lab.chrono && N.t0 && !N.tDone) { N.tDone = Date.now(); const dd = lab.cur(), b = ST.defi = ST.defi || {}, t = N.tDone - N.t0; if (!b[dd.id] || t < b[dd.id]) b[dd.id] = t; chronoTick(); }
    if (all && lab.cible) { const c = lab.cible; if (!c.dit) c.dit = ERREURS.fin('cisco:' + c.k, c.v, c.h || 0, c.fois || 0); } else if (all && !N.pr) { N.pr = 1; const s = ST.labs[lab.id], j = new Date(); s.pr = PREUVE.ajoute('cisco', lab.id, s.pr, { d: Math.floor((j - j.getTimezoneOffset() * 60000) / 864e5), h: s.h || 0 }); BLOQUE.fin('cisco', lab.id, ouLi(lab.tasks.length - 1)); }
    q('#ciDone').hidden = !all; if (all) { if (q('#ciRecap').hidden) renderRecap(); } else q('#ciRecap').hidden = true;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const d = N.devs[dev]; const e = eff(); const pr = S.prompt(d, N); const secret = (d.pend && d.pend.secret) || (e.pend && e.pend.secret); fait = `${dev}, ${secret ? 'mot de passe' : raw.trim()}`;
    write(pr + (secret ? '' : raw) + '\n');
    if (raw.trim() && !secret && d.kind !== 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    if (raw.trim() && !secret && d.kind === 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    hpos[dev] = (d.hist || []).length;
    const b = L.before(N, dev), avant = InspecteurIOS.arp(N), ou = e;
    const r = S.exec(N, dev, raw);
    if (r.out) write(r.out.replace(/\n?$/, '\n'));
    // Messages %DUAL… arrivés sur la console des autres appareils
    for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== dev) { if (!outs[x.id]) outs[x.id] = welcome(x); outs[x.id] += x.logq.join('\n') + '\n'; } x.logq = []; }
    let tip = ''; try { tip = L.coach(N, b, raw, r.out, lab); } catch (e) { } if (!secret && lab.cible) erreur(tip, r.out, raw);
    inp.value = r.keep != null ? r.keep : '';
    const ouv = qa('#ciTasks li[data-i]:not(.ok)').map(li => +li.dataset.i);
    paint(); const n0 = budN, n1 = check(); if (!secret && !lab.cible && n1 <= n0) erreur(tip, r.out, raw); save(); budAfter(raw, tip, n0, n1, /^\s*%\s*(Invalid|Incomplete|Ambiguous|Unrecognized|Unknown|Bad)/m.test(r.out || ''), ouv.filter(i => q(`#ciTasks li[data-i="${i}"]`).classList.contains('ok')));
    if (!secret) testTape(raw, ou, avant); if (S.echec(raw, r.out)) BLOQUE.teste('cisco', lab.id, faits(), ouLi);
    libLink(raw, /%\s*(Invalid|Incomplete|Ambiguous|Unrecognized)/.test(r.out || '') || !!tip);
  }
  /* Une erreur connue : dans son exercice ciblé, elle compte contre lui ; ailleurs, elle est notée, sauf si ce refus était l'objectif (js/app/39a-erreurs-qui-reviennent.js) */
  function erreur(tip, sortie, raw) { const f = Cibles.famille('cisco', tip, sortie), c = lab.cible; if (!f || c && c.dit) return; if (c && c.k === f.k) c.fois = (c.fois || 0) + 1; else ERREURS.vu('cisco:' + f.k, f.n, 'cisco:' + lab.id, raw, EST_PANNE('cisco', lab.id)); }
  // Commande refusée : lien vers la fiche de la Bibliothèque Cisco (onglet Bibliothèque, window.CLIB) qui l'explique
  let libBtn = null;
  function libLink(raw, bad) {
    if (!libBtn) { libBtn = document.createElement('button'); libBtn.className = 'link'; libBtn.id = 'ciLib'; libBtn.hidden = true; bubble.insertAdjacentElement('afterend', libBtn);
      libBtn.onclick = () => { const t = document.querySelector('#sideNav button[data-tab="clib"]'); if (t) t.click(); window.CLIB.open(libBtn.dataset.f); }; }
    const d = N && N.devs[dev], m = bad && raw.trim() && d && d.kind !== 'pc' && window.CLIB ? window.CLIB.match(raw, d.kind === 'switch' ? 'sw' : 'r') : null;
    libBtn.hidden = !m; if (m) { libBtn.dataset.f = m.id; libBtn.textContent = 'Fiche : ' + m.t; }
  }
  // Défi chronométré : temps écoulé, indices cachés pendant la première moitié du temps
  const fmtT = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const chronoLocked = () => !!(lab && lab.chrono && N && N.t0 && !N.tDone && Date.now() - N.t0 < lab.cur().min * 30000);
  let chEl = null;
  function chronoTick() {
    if (!chEl) { chEl = document.createElement('span'); chEl.id = 'ciChrono'; chEl.style.cssText = 'margin-left:10px;font-variant-numeric:tabular-nums'; q('#ciProg').insertAdjacentElement('afterend', chEl);}
    const on = !!(lab && lab.chrono && N && N.t0); chEl.hidden = !on; q('#ciCons').classList.toggle('lock', chronoLocked()); if (!on) return;
    const d = lab.cur(), t = (N.tDone || Date.now()) - N.t0, best = (ST.defi || {})[d.id];
    chEl.textContent = N.tDone ? `Réussi en ${fmtT(t)} (objectif ${d.min}:00${best ? ', record ' + fmtT(best) : ''})` : `${fmtT(t)} / ${d.min}:00` + (chronoLocked() ? ` · indices à ${fmtT(d.min * 30000)}` : '');
  }
  setInterval(() => { if (lab && lab.chrono && !q('#ciView').hidden) chronoTick(); }, 1000);
  // Depuis une fiche de la Bibliothèque : ouvrir le bac à sable sur le bon appareil, l’Assistant affiche les commandes à essayer
  window.CiscoUI = { cible(l) { CIB = l; loadLab(l.id, true); openLab(); }, ctx() { const open = !!lab && !q('#ciView').hidden && !root.hidden, f = open ? curIdx() : -1, T = lab ? lab.tasks : [];
      return { open, lab: lab && (lab.cible ? lab.titre : `Lab ${lab.n} · ${lab.titre}`), task: f >= 0 ? T[f][0] : null, rappel: f >= 0 ? (T[f][3] || L.autoRappel(T[f])) : null, sol: f >= 0 ? L.solExplain(T[f]) : null, tip: budTip, locked: chronoLocked(), dev }; },
    practice(text, devId) { if (lab.id !== 'libre') loadLab('libre'); openLab(); if (devId && lab.devs.includes(devId)) showDev(devId); say(text, 'think'); libLink('', false); } };
  function help() { const d = eff(); if (d.kind === 'pc') { run('help'); return; } const v = inp.value.replace(/\?$/, ''); write(S.prompt(N.devs[dev], N) + v + '?\n'); const r = S.exec(N, dev, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); }
  inp.addEventListener('keydown', e => {
    const d = eff();
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (d.kind !== 'pc' && !(d.pend)) inp.value = S.complete(d, inp.value); return; }
    if (e.key === '?' && d.kind !== 'pc' && !d.pend) { e.preventDefault(); help(); return; }
    if ((e.key === 'z' || e.key === 'Z') && e.ctrlKey && d.kind !== 'pc') { e.preventDefault(); inp.value = ''; run('^Z'); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[dev] == null ? h.length : hpos[dev]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[dev] = p; inp.value = h[p] || ''; }
  });
  inp.addEventListener('input', () => { const d = eff(); if (inp.value.endsWith('?') && d.kind !== 'pc' && !d.pend) help(); });
  out.addEventListener('click', () => { if (!out.ownerDocument.getSelection().toString()) inp.focus(); });
  const efface = () => { outs[dev] = ''; paint(); inp.focus(); };
  function stop() { const d = N.devs[dev]; write(S.prompt(d, N) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = ''; hpos[dev] = (d.hist || []).length; const r = S.ctrlC(N, dev); if (r.out) write(r.out.replace(/\n?$/, '\n')); paint(); check(); save(); }
  q('#ciClr').onclick = efface;
  RET = Retour.monte(q('#ciView'), { bar: q('#ciSch').parentElement.querySelector('.bar'), hors: Retour.reseau, remet, dit: t => say(`Le réseau est revenu à cet état. Un vrai appareil n'a pas de bouton « Annuler » : on retire une commande avec no.`, 'neutral', t) });
  Terminal.monte(inp, { out: () => out, hist: () => N.devs[dev].hist, sys: () => eff().kind === 'pc' ? 'cmd' : 'cisco', secret: () => !!eff().pend, run, stop, efface, retour: RET });
  /* Clic droit sur un appareil du schéma */
  q('#ciSch').addEventListener('contextmenu', e => { const g = e.target.closest('.dv'); if (!g) return; e.preventDefault(); const id = g.dataset.v;
    MenuCtx.ouvre(e, id, [['Ouvrir ' + id, () => ouvreDev(id)], ['Suivre un paquet depuis ' + id, () => suivre({ de: id })], ['Fermer son onglet', () => fermeDev(id), '', !ouverts.includes(id)], [COL.ext.cli ? 'Ramener la CLI ici' : 'Mettre la CLI dans une autre fenêtre', () => { showDev(id); if (COL.ext.cli) COL.ramene('cli'); else { COL.ouvre(); COL.detache('cli'); } }], '-', ['Annuler le dernier changement', RET.annule, 'Ctrl+Z', !RET.peut], ['Rétablir', RET.refait, 'Ctrl+Y', !RET.peutR]]); });
  q('#ciSol').onclick = () => { showAll = !showAll; if (showAll) { aide(2); bloque(curIdx()); } qa('#ciTasks .hint').forEach((p, i) => { p.hidden = !showAll; p.classList.add('h2'); p.textContent = 'Commande attendue\n' + L.solExplain(TK[i]); }); qa('#ciTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#ciSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#ciCmp').onclick = ev => CompareUI.ouvre({ doc: ev.currentTarget.ownerDocument, cle: 'cisco:' + lab.id, lab: () => CompareIOS.cisco(lab, N), panne: EST_PANNE('cisco', lab.id), aide, bloque });
  q('#ciReset').onclick = () => { if (!armReset) { armReset = true; q('#ciReset').textContent = 'Confirmer : tout effacer'; return; } loadLab(lab.id, true); };
  COL = Colonnes.monte(q('#ciView'), { quand: n => { if (n === 'cli' && N && COL && COL.ouvert && !vt) { if (!dev) showDev(lab.devs[0]); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); } } });
  window.CiscoUI.cols = COL; window.CiscoUI.insp = INSP; window.CiscoUI.suivre = suivre;
  loadLab(ST.cur || LABS[0].id);
})();

/*CISCO_FIN*/

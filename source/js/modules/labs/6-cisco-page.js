/* =====================================================================
   Interface : terminal, appareils, panneau du lab (section #cisco)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('cisco'); if (!root) return;
  const S = CiscoSim, L = CiscoLabs, LABS = CiscoLabs.LABS;
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr2-cisco'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const strip = (k, v) => k === 'pend' ? undefined : v;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } };
  let lab = null, N = null, dev = null, outs = {}, hpos = {}, showAll = false, armReset = false;
  const out = q('#ciOut'), inp = q('#ciIn'), ps = q('#ciPs');
  const kindName = { router: 'Routeur', switch: 'Switch', pc: 'PC' };

  function welcome(d) {
    if (d.kind === 'pc') return `${d.id} : invite de commandes Windows.\nCommandes : ipconfig, ipconfig /renew, ping <IP>, curl http://<IP>, ssh -l <utilisateur> <IP>, telnet <IP>. Tape help pour la liste.\n`;
    return `${d.id} (${d.kind === 'router' ? 'routeur Cisco 1941' : 'switch Cisco 2960'}) : connexion console.\nAide : « ? » liste les commandes, Tab complète, ↑ ↓ rappellent l'historique.\n\nPress RETURN to get started!\n`;
  }
  function loadLab(id, fresh) {
    relit(); vieux = false;
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#ciView').dataset.lab = lab.id;
    const s = !fresh && ST.labs[lab.id] && ST.labs[lab.id].net;
    N = null; if (s) { try { N = JSON.parse(s); } catch (e) { N = null; } }
    if (N && lab.stale && lab.stale(N)) N = null;
    if (!N) N = lab.make(); else { try { S.fixup(N); } catch (e) { N = lab.make(); } }
    if (N.params && 'p' in lab) lab.p = N.params;
    for (const d of Object.values(N.devs)) d.pend = null;
    outs = {}; hpos = {}; showAll = false; armReset = false;
    dev = lab.devs[0]; renderLabs(); renderBrief(); renderDevs(); showDev(dev); check(); save();
  }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('ciCount', ok, LABS.filter(l => l.tasks.length).length);
    const G = ['Prise en main', 'VLAN', 'Routage', 'Passerelle de secours', 'Services et sécurité', 'Dépannage', 'Au hasard et libre'],
      gr = t => G[/^Dépannage/.test(t) ? 5 : /aléatoire|Défi du jour|Bac à sable/.test(t) ? 6 : /VLAN|Trunk/.test(t) ? 1 : /HSRP|GLBP/.test(t) ? 3 : /EIGRP|OSPF|Routage|RIP/.test(t) ? 2 : /ACL|NAT|DHCP|SSH|contrôle/.test(t) ? 4 : 0];
    LabUI.liste(q('#ciLabs'), 'cisco', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length; let vieux = false; if (l.stale) try { vieux = !s.net || l.stale(JSON.parse(s.net)); } catch (e) { vieux = true; }
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, g: gr(l.titre), libre: !T, st: vieux ? '' : s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans tâche' : vieux ? 'Nouveau défi aujourd\'hui' : s.done ? 'Réussi' : s.n ? `${s.n} tâche${s.n > 1 ? 's' : ''} sur ${T}` : `${T} tâches` }; }).sort((a, b) => G.indexOf(a.g) - G.indexOf(b.g)));
    qa('#ciLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); });
  }
  function openLab() { if (lab.chrono && !N.t0) { N.t0 = Date.now(); save(); } chronoTick(); q('#ciPick').hidden = true; q('#ciView').hidden = false; vHaut(); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#ciBack').onclick = () => { renderLabs(); q('#ciView').hidden = true; q('#ciPick').hidden = false; vHaut(); };
  q('#ciPick').addEventListener('labs', renderLabs);

  // Indice en 2 temps : 1) rappel de la notion / méthode (sans la commande) ; 2) commande attendue + explication ; puis on cache.
  function hintPaint(btn, box, t, k) {
    if (!t) { box.hidden = true; return; }
    box.hidden = k === 0; box.classList.toggle('h2', k === 2);
    box.textContent = k === 1 ? 'Rappel, sans la réponse\n' + (t[3] || L.autoRappel(t)) : k === 2 ? 'Commande attendue\n' + L.solExplain(t) : '';
    btn.textContent = k === 0 ? 'Indice' : k === 1 ? 'Je bloque encore : voir la commande' : 'Cacher l\'indice';
  }
  function renderBrief() {
    q('#ciTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#ciLvl').innerHTML = `Niveau ${lab.niv}<span class="d" aria-hidden="true">${'●'.repeat(lab.niv)}${'○'.repeat(5 - lab.niv)}<\/span>`;
    q('#ciIntro').textContent = lab.intro || ''; q('#ciTopo').textContent = lab.topo;
    const tasks = lab.tasks; TK = tasks;
    q('#ciTasks').innerHTML = tasks.map((T, i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(T[0])}<\/span><button class="link hb" data-i="${i}">Indice<\/button>${metaHtml(T)}<pre class="hint" hidden><\/pre><\/li>`).join('') || '<li class="free">Pas de tâche : configure ce que tu veux, puis vérifie avec show et ping.<\/li>';
    qa('#ciTasks .hb').forEach(b => { let k = 0; b.onclick = () => { k = (k + 1) % 3; hintPaint(b, b.parentElement.querySelector('.hint'), TK[+b.dataset.i], k); }; });
    qa('#ciTasks .ci-devb').forEach(b => b.onclick = () => showDev(b.dataset.v));
    renderNotion(); q('#ciRecap').hidden = true; budReset();
    q('#ciSol').hidden = !lab.tasks.length; q('#ciSol').textContent = 'Voir toutes les solutions';
    q('#ciReset').textContent = 'Recommencer ce lab';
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
  function drawSch() { const f = curIdx(); CiscoSchema.draw(q('#ciSch'), N, lab, dev, f >= 0 && lab.tasks[f] ? taskMeta(lab.tasks[f]).devs : [], id => { grand(false); showDev(id); }); }
  function grand(on) { q('.ci-schc').classList.toggle('big', on); q('#ciBig').textContent = on ? 'Fermer' : 'Agrandir'; }
  const voir = () => { q('.ci-schc').classList.toggle('off', !!ST.sansSch); q('#ciVoir').textContent = ST.sansSch ? 'Afficher' : 'Cacher'; };
  q('#ciVoir').onclick = () => { ST.sansSch = !ST.sansSch; save(); voir(); inp.focus(); }; voir();
  q('#ciLeg').onclick = () => { const t = q('#ciLegT'); t.hidden = !t.hidden; q('#ciLeg').setAttribute('aria-expanded', String(!t.hidden)); };
  q('#ciBig').onclick = () => grand(!q('.ci-schc').classList.contains('big'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && q('.ci-schc.big')) { e.stopPropagation(); grand(false); q('#ciBig').focus(); } }, true);
  /* ---------- Bip, le coach : une tête qui réagit et répond quand on la touche ---------- */
  const bud = q('#ciBuddy'), bubble = q('#ciCoach'), acts = q('#ciBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const CHEERS = ['Bien joué !', 'Super !', 'Validé, bravo !', 'Excellent !', 'Parfait !', 'Ça avance bien !'];
  const ASTUCES = ['Tab complète le mot que tu as commencé : « conf » + Tab → « configure ».', 'Tape ? pour voir les commandes possibles dans le mode où tu es. « show ? » liste tout ce qu\'on peut afficher.', 'En configuration, ajoute « do » devant une commande show ou ping : do show ip interface brief.', 'Lis l\'invite avant de taper : R1> utilisateur, R1# privilégié, R1(config)# configuration, R1(config-if)# interface.', 'end (ou Ctrl+Z) te ramène directement en mode privilégié, d\'où que tu sois.', 'Les flèches ↑ et ↓ rappellent tes commandes précédentes : pratique pour corriger une faute.', 'Les abréviations marchent : conf t, int g0/1, sh ip int br, copy run start.', 'Après chaque étape, vérifie : show ip interface brief, show ip route, show running-config.', 'Un ping qui échoue ? Pense à l\'aller ET au retour : chaque routeur doit connaître les deux réseaux.', 'Sur un PC, ipconfig affiche son adresse et sa passerelle ; tracert montre par où passent les paquets.'];
  function say(text, mood) { bubble.classList.remove('ai'); bubble.textContent = text; bud.dataset.mood = mood || 'neutral'; bud.classList.remove('hop'); void bud.offsetWidth; bud.classList.add('hop'); }
  function curIdx() { return qa('#ciTasks li[data-i]').findIndex(li => !li.classList.contains('ok')); }
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; acts.hidden = innerWidth < 1000; if (libBtn) libBtn.hidden = true; q('#ciBudFace').setAttribute('aria-expanded', 'false');
    budN = (ST.labs[lab.id] || {}).n || 0;
    say(lab.tasks.length ? (budN ? `Re-bonjour ! On reprend le lab ${lab.n} là où tu l'avais laissé.` : `Salut, je suis Bip ! Je regarde ce que tu tapes : si tu te trompes, je t'explique pourquoi. Clique sur moi si tu bloques.`) : `Salut, je suis Bip ! Ici c'est le bac à sable : essaie ce que tu veux, je t'explique les erreurs.`, budN ? 'happy' : 'neutral'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1;
    if (tip) { budTip = tip; budOops = true; say('Oups ! ' + tip, 'oops'); try { const f = curIdx(); window.TSSRErr && window.TSSRErr({ k: 'cisco', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && lab.tasks[f] ? lab.tasks[f][0] : '' }); } catch (e) {} return; }
    if (lab.tasks.length && n1 === lab.tasks.length && n0 < n1) { budOops = false; say('Lab réussi, bravo ! Regarde le récapitulatif : ce que tu as appris et les commandes utilisées.', 'happy'); return; }
    if (n1 > n0) { budOops = false; const f = curIdx(); say(CHEERS[n1 % CHEERS.length] + (f >= 0 ? ` Tâche suivante : ${lab.tasks[f][0]}` : ''), 'happy'); return; }
    if (budOops && raw.trim()) { budOops = false; say('Ça, c\'est accepté. Continue.', 'neutral'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque' && chronoLocked()) { say(`Défi chronométré : pas d'indice avant ${fmtT(lab.cur().min * 30000)}. Cherche avec ? et les commandes show, tu peux le faire !`, 'think'); return; }
    if (a === 'bloque') { if (!T.length) { say('Pas de consigne ici. Commence par enable puis configure terminal, et tape ? pour voir les commandes.', 'think'); return; } if (f < 0) { say('Toutes les tâches sont faites ! Tu peux recommencer le lab pour t\'entraîner encore.', 'happy'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `Pas de panique ! Voici la méthode, sans la réponse :\n${T[f][3] || L.autoRappel(T[f])}\n\nSi tu bloques encore, appuie de nouveau sur « Je bloque ».` : `D'accord, voici la commande attendue :\n${L.solExplain(T[f])}`, 'think'); return; }
    if (a === 'pourquoi') { say(budTip ? `Ta dernière erreur :\n${budTip}` : 'Pour l\'instant, je n\'ai rien vu de faux. Si une commande ne fait pas ce que tu veux, retape-la : je regarderai.', 'think'); return; }
    if (a === 'ia') { if (chronoLocked()) { say(`Défi chronométré : pas d'analyse avant ${fmtT(lab.cur().min * 30000)}. Cherche avec ? et les commandes show !`, 'think'); return; }
      window.tssrBipAI({ kind: 'Cisco IOS (simulateur de type Packet Tracer)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return L.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#ciTasks li.ok .tx').map(e => e.textContent), screen: q('#ciOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'notion') { const n = L.NOTIONS[lab.id]; say(n ? `${n.quoi}\n\nÀ quoi ça sert : ${n.sert}\n\n(Tout le détail et les mots expliqués sont dans « La notion de ce lab », en haut.)` : 'Ce lab n\'a pas de fiche notion.', 'neutral'); return; }
    if (a === 'ou') { if (!T.length) { say('Ici, pas de tâche : c\'est le bac à sable.', 'neutral'); return; } const n = T.length - qa('#ciTasks li[data-i]').filter(li => !li.classList.contains('ok')).length;
      say(f < 0 ? `Tout est fait : ${n}/${T.length} tâches.` : `Tu as validé ${n} tâche${n > 1 ? 's' : ''} sur ${T.length}. Maintenant, tâche ${f + 1} : ${T[f][0]}`, n ? 'happy' : 'neutral'); return; }
    if (a === 'astuce') say('Astuce : ' + ASTUCES[Math.floor(Math.random() * ASTUCES.length)], 'happy');
  }
  q('#ciBudFace').onclick = () => { acts.hidden = !acts.hidden; q('#ciBudFace').setAttribute('aria-expanded', String(!acts.hidden)); if (!acts.hidden) say('Oui ? Qu\'est-ce que je peux faire pour toi ?', 'happy'); };
  qa('#ciBudActs .chip').forEach(b => b.onclick = () => budAct(b.dataset.b));
  // La notion du lab (en tête) : ce que c'est, à quoi ça sert, un exemple, les mots à connaître
  function renderNotion() {
    const n = L.NOTIONS[lab.id], box = q('#ciNot'); if (!n) { box.hidden = true; return; } box.hidden = false;
    const s = ST.labs[lab.id] || {}; box.open = !s.n && !s.done;
    q('#ciNotB').innerHTML = `<p><b>Ce que c'est.<\/b> ${esc(n.quoi)}<\/p><p><b>À quoi ça sert.<\/b> ${esc(n.sert)}<\/p><p><b>Exemple concret.<\/b> ${esc(n.ex)}<\/p>` + (n.mots.length ? `<h4>Les mots à connaître<\/h4><dl>${n.mots.map(([t, d]) => `<dt>${typo(esc(t))}<\/dt><dd>${typo(esc(d))}<\/dd>`).join('')}<\/dl>` : '');
  }
  // Récapitulatif de fin de lab
  function renderRecap() {
    const n = L.NOTIONS[lab.id] || {}, R = L.recap(lab), box = q('#ciRecap');
    box.innerHTML = `<span class="eyebrow">✓ Lab réussi · récapitulatif<\/span>` + (n.learn && n.learn.length ? `<h4>Ce que tu as appris<\/h4><ul>${n.learn.map(x => `<li>${typo(esc(x))}<\/li>`).join('')}<\/ul>` : '') +
      `<h4>Les commandes utilisées<\/h4><div class="rc-tab">${R.map(x => `<div class="rc"><code>${esc(x.c)}<\/code><span class="rc-m">${esc(x.mode[0])} · ${esc(x.mode[1])}<\/span><span>${esc(x.quoi)}<\/span><\/div>`).join('')}<\/div>`;
    box.hidden = false;
  }
  function renderDevs() {
    q('#ciDevs').innerHTML = lab.devs.map(id => { const d = N.devs[id]; return `<button class="chip" data-v="${id}" aria-pressed="${id === dev}">${id} <small>${kindName[d.kind]}<\/small><\/button>`; }).join('');
    qa('#ciDevs .chip').forEach(b => b.onclick = () => showDev(b.dataset.v));
  }
  function showDev(id) {
    dev = id; qa('#ciDevs .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id));
    if (!outs[id]) outs[id] = welcome(N.devs[id]);
    paint(); drawSch(); if (matchMedia('(pointer:fine)').matches) inp.focus();
  }
  function eff() { const d = N.devs[dev]; return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
  function paint() {
    const d = eff(); const pr = S.prompt(N.devs[dev], N);
    LabUI.term(out, outs[dev]); ps.textContent = pr;
    inp.type = d.pend && d.pend.secret ? 'password' : 'text';
    out.scrollTop = out.scrollHeight;
  }
  function write(s) { outs[dev] += s; const L = outs[dev].split('\n'); if (L.length > 600) outs[dev] = L.slice(-600).join('\n'); }
  function check() {
    if (!lab.tasks.length) { q('#ciProg').textContent = ''; drawSch(); return 0; }
    let n = 0;
    lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(N); } catch (e) { } if (r) n++; const li = q(`#ciTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    drawSch();
    const all = n === lab.tasks.length;
    q('#ciProg').textContent = `${n}/${lab.tasks.length} tâches` + (all ? ' · Lab réussi ✓' : '');
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    if (all && lab.chrono && N.t0 && !N.tDone) { N.tDone = Date.now(); const dd = lab.cur(), b = ST.defi = ST.defi || {}, t = N.tDone - N.t0; if (!b[dd.id] || t < b[dd.id]) b[dd.id] = t; chronoTick(); }
    q('#ciDone').hidden = !all; if (all) { if (q('#ciRecap').hidden) renderRecap(); } else q('#ciRecap').hidden = true;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const d = N.devs[dev]; const e = eff(); const pr = S.prompt(d, N); const secret = (d.pend && d.pend.secret) || (e.pend && e.pend.secret);
    write(pr + (secret ? '' : raw) + '\n');
    if (raw.trim() && !secret && d.kind !== 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    if (raw.trim() && !secret && d.kind === 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    hpos[dev] = (d.hist || []).length;
    const b = L.before(N, dev);
    const r = S.exec(N, dev, raw);
    if (r.out) write(r.out.replace(/\n?$/, '\n'));
    // Messages %DUAL… arrivés sur la console des autres appareils
    for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== dev) { if (!outs[x.id]) outs[x.id] = welcome(x); outs[x.id] += x.logq.join('\n') + '\n'; } x.logq = []; }
    let tip = ''; try { tip = L.coach(N, b, raw, r.out, lab); } catch (e) { }
    inp.value = r.keep != null ? r.keep : '';
    paint(); const n0 = budN, n1 = check(); save(); budAfter(raw, tip, n0, n1);
    libLink(raw, /%\s*(Invalid|Incomplete|Ambiguous|Unrecognized)/.test(r.out || '') || !!tip);
  }
  // Commande refusée : lien vers la fiche de la Bibliothèque Cisco (onglet Bibliothèque, window.CLIB) qui l'explique
  let libBtn = null;
  function libLink(raw, bad) {
    if (!libBtn) { libBtn = document.createElement('button'); libBtn.className = 'link'; libBtn.id = 'ciLib'; libBtn.hidden = true; bubble.insertAdjacentElement('afterend', libBtn);
      libBtn.onclick = () => { const t = document.querySelector('#sideNav button[data-tab="clib"]'); if (t) t.click(); window.CLIB.open(libBtn.dataset.f); }; }
    const d = N && N.devs[dev], m = bad && raw.trim() && d && d.kind !== 'pc' && window.CLIB ? window.CLIB.match(raw) : null;
    libBtn.hidden = !m; if (m) { libBtn.dataset.f = m.id; libBtn.textContent = 'Revoir la fiche : ' + m.t; }
  }
  // Défi chronométré : temps écoulé, indices cachés pendant la première moitié du temps
  const fmtT = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const chronoLocked = () => !!(lab && lab.chrono && N && N.t0 && !N.tDone && Date.now() - N.t0 < lab.cur().min * 30000);
  let chEl = null;
  function chronoTick() {
    if (!chEl) { chEl = document.createElement('span'); chEl.id = 'ciChrono'; chEl.style.cssText = 'margin-left:10px;font-variant-numeric:tabular-nums'; q('#ciProg').insertAdjacentElement('afterend', chEl);
      const st = document.createElement('style'); st.textContent = '#ciView.lock .hb,#ciView.lock #ciSol{display:none!important}'; document.head.appendChild(st); }
    const on = !!(lab && lab.chrono && N && N.t0); chEl.hidden = !on; q('#ciView').classList.toggle('lock', chronoLocked()); if (!on) return;
    const d = lab.cur(), t = (N.tDone || Date.now()) - N.t0, best = (ST.defi || {})[d.id];
    chEl.textContent = N.tDone ? `Réussi en ${fmtT(t)} (objectif ${d.min}:00${best ? ', record ' + fmtT(best) : ''})` : `${fmtT(t)} / ${d.min}:00` + (chronoLocked() ? ` · indices à ${fmtT(d.min * 30000)}` : '');
  }
  setInterval(() => { if (lab && lab.chrono && !q('#ciView').hidden) chronoTick(); }, 1000);
  // Depuis une fiche de la Bibliothèque : ouvrir le bac à sable sur le bon appareil, Bip affiche les commandes à essayer
  window.CiscoUI = { ctx() { const open = !!lab && !q('#ciView').hidden && !root.hidden, f = open ? curIdx() : -1, T = lab ? lab.tasks : [];
      return { open, lab: lab && `Lab ${lab.n} · ${lab.titre}`, task: f >= 0 ? T[f][0] : null, rappel: f >= 0 ? (T[f][3] || L.autoRappel(T[f])) : null, sol: f >= 0 ? L.solExplain(T[f]) : null, tip: budTip, locked: chronoLocked(), dev }; },
    practice(text, devId) { if (lab.id !== 'libre') loadLab('libre'); openLab(); if (devId && lab.devs.includes(devId)) showDev(devId); say(text, 'think'); libLink('', false); } };
  function help() { const d = eff(); if (d.kind === 'pc') { run('help'); return; } const v = inp.value.replace(/\?$/, ''); write(S.prompt(N.devs[dev], N) + v + '?\n'); const r = S.exec(N, dev, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); }
  inp.addEventListener('keydown', e => {
    const d = eff();
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (d.kind !== 'pc' && !(d.pend)) inp.value = S.complete(d, inp.value); return; }
    if (e.key === '?' && d.kind !== 'pc' && !d.pend) { e.preventDefault(); help(); return; }
    if ((e.key === 'z' || e.key === 'Z') && e.ctrlKey) { e.preventDefault(); inp.value = ''; run('^Z'); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[dev] == null ? h.length : hpos[dev]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[dev] = p; inp.value = h[p] || ''; }
  });
  inp.addEventListener('input', () => { const d = eff(); if (inp.value.endsWith('?') && d.kind !== 'pc' && !d.pend) help(); });
  out.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
  q('#ciClr').onclick = () => { outs[dev] = ''; paint(); inp.focus(); };
  q('#ciSol').onclick = () => { showAll = !showAll; qa('#ciTasks .hint').forEach((p, i) => { p.hidden = !showAll; p.classList.add('h2'); p.textContent = 'Commande attendue\n' + L.solExplain(TK[i]); }); qa('#ciTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#ciSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#ciReset').onclick = () => { if (!armReset) { armReset = true; q('#ciReset').textContent = 'Confirmer : tout effacer'; return; } loadLab(lab.id, true); };
  loadLab(ST.cur || LABS[0].id);
})();

/*CISCO_FIN*/

/* =====================================================================
   Interface (section #linux)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('linux'); if (!root) return;
  const S = LinuxSim, LL = LinuxLabs, LABS = LinuxLabs.LABS;
  let COL = null; const ici = () => COL ? [root, ...COL.racines()] : [root];   // la CLI ou les consignes peuvent être dans une autre fenêtre
  const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr2-linux'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const out = q('#lxOut'), inp = q('#lxIn'), ps = q('#lxPs');
  let lab, st, screen = '', hpos = 0, showAll = false, armReset = false;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: S.sauve(st) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } if (RET) RET.note(ST.labs[lab.id].st, fait); };
  let RET = null, NANO = null, fait = '';
  function fresh(l) { const s = S.newSys(); l.setup(s); s.seen = {}; s.hist = []; return s; }
  function load(id, reset) {
    relit(); vieux = false;
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#lxView').dataset.lab = lab.id; st = null;
    const sv = !reset && ST.labs[lab.id] && ST.labs[lab.id].st; if (sv) { try { st = S.charge(sv); } catch (e) { st = null; } }
    if (!st) st = fresh(lab);
    if (NANO && NANO.ouvert) { if (NANO.modifie()) toast('Le texte ouvert dans nano n\'avait pas été enregistré.'); NANO.ferme(); }
    screen = `Debian GNU/Linux 12 simulé. Tu es ${st.user} sur ${S.hote(st)} ; ton mot de passe est tssr (sudo le demande).\nhelp : la liste des commandes. Tab complète, ↑ rappelle une commande.\n\n`;
    hpos = st.hist.length; showAll = false; armReset = false; renderLabs(); renderBrief(); paint(); budN = check(); save(); RET.debut(ST.labs[lab.id].st); budReset();
  }
  /* Annuler, rétablir : le système juste avant ; les commandes tapées restent dans l'historique */
  function remet(t) { if (NANO.ouvert) NANO.ferme(); const h = st.hist, a = st; st = S.charge(t); st.hist = h; if (a.user === st.user && a.stack.length === st.stack.length && !a.pend) st.sh = a.sh; hpos = h.length; inp.value = ''; paint(); budN = check(); save(); }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('lxCount', ok, LABS.filter(l => l.tasks.length).length);
    LabUI.liste(q('#lxLabs'), 'linux', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length;
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, libre: !T, st: s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans objectif' : s.done ? 'Réussi' : s.n ? `${obj(+s.n)} sur ${T}` : obj(T) }; }));
    qa('#lxLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id) load(b.dataset.v); openLab(); });
  }
  function openLab() { q('#lxPick').hidden = true; q('#lxView').hidden = false; Volet.labo(); vHaut(); COL.ouvre(); paint(); if (matchMedia('(pointer:fine)').matches) curseur(); }
  const curseur = () => NANO.ouvert ? NANO.focus() : inp.focus();
  q('#lxBack').onclick = () => { renderLabs(); q('#lxView').hidden = true; q('#lxPick').hidden = false; vHaut(); };
  q('#lxPick').addEventListener('labs', renderLabs);

  function renderBrief() {
    q('#lxTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#lxLvl').textContent = lab.niv ? `Difficulté ${lab.niv} sur 5` : '';
    q('#lxIntro').textContent = lab.intro; q('#lxSrc').textContent = lab.src ? 'Notions : ' + lab.src + ' · commandes : notions générales (hors cours)' : '';
    q('#lxTasks').innerHTML = lab.tasks.map(([t, h], i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(t)}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden>${esc(h)}<\/pre><\/li>`).join('') || '<li class="free">Aucun objectif : essaie ce que tu veux (help pour la liste).<\/li>';
    qa('#lxTasks .hb').forEach(b => b.onclick = () => { const p = b.parentElement.querySelector('.hint'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Indice' : 'Cacher'; });
    q('#lxSol').hidden = !lab.tasks.length; q('#lxSol').textContent = 'Voir toutes les solutions'; q('#lxReset').textContent = 'Recommencer ce lab';
  }
  function paint() { LabUI.term(out, screen); ps.textContent = S.prompt(st); const o = q('#lxCli .ong b'); if (o && o.textContent !== S.hote(st)) o.textContent = S.hote(st); inp.type = st.pend && st.pend.secret ? 'password' : 'text'; LabUI.bas(out); }
  /* Arborescence au centre : elle montre seulement ce que tu connais déjà. Un dossier s'ouvre quand tu l'as listé, créé ou copié ;
     ton dossier personnel et le chemin jusqu'à toi sont toujours là. Les fichiers cachés arrivent avec ls -a, les droits avec ls -l. */
  let arbH = '';
  function arbre() {
    const V = st.seen, vus = new Set(['/']), ouv = new Set([S.cur(st).home]), add = p => { while (p && p !== '/') { vus.add(p); p = p.replace(/\/[^/]*$/, '') || '/'; } };
    add(st.cwd); add(S.cur(st).home);
    for (const k in V) { const m = /^([a-z-]+):(\/.*)$/.exec(k); if (!m) continue; const L = m[2].split('>'); L.forEach(add); if (/^(ls|mkdir)$/.test(m[1])) ouv.add(m[2]); else if (/^(mv|cp)$/.test(m[1]) && L[1]) ouv.add(L[1]); }
    const T = Object.keys(V).filter(k => k.startsWith('tree:')).map(k => k.slice(5)), ouvert = p => ouv.has(p) || T.some(t => t === '/' || p === t || p.startsWith(t + '/')), droits = V['ls-l'];
    const ligne = (ino, nom, p, prof) => { const n = st.fs[ino], d = n.t === 'd', la = p === st.cwd, K = d ? Object.keys(n.k) : [];
      const L = K.filter(k => { const c = (p === '/' ? '' : p) + '/' + k; return vus.has(c) || (ouvert(p) && (V['ls-a'] || !k.startsWith('.'))); }).sort((a, b) => (st.fs[n.k[b]].t === 'd') - (st.fs[n.k[a]].t === 'd') || a.localeCompare(b));
      return `<li><div class="lx-l${la ? ' ici' : ''}" style="padding-left:${prof * 16 + 6}px">${LabUI.svg(d ? 'folder' : 'doc')}<span class="lx-n">${esc(nom)}${n.t === 'l' ? ' → ' + esc(n.l) : ''}<\/span>${la ? '<b>tu es ici<\/b>' : ''}${droits ? `<code>${S.modeStr(n)}<\/code>` : ''}<\/div>${L.length ? `<ul>${L.map(k => ligne(n.k[k], k, (p === '/' ? '' : p) + '/' + k, prof + 1)).join('')}<\/ul>` : ''}<\/li>`; };
    const h = `<ul>${ligne(S.ROOT, '/', '/', 0)}<\/ul>`; if (h === arbH) return; arbH = h; q('#lxArbre').innerHTML = h; q('#lxOu').textContent = `${S.cur(st).n} dans ${st.cwd}`;
    const l = q('#lxArbre .ici'); if (l) requestAnimationFrame(() => { const b = q('#lxArbre'), r = b.getBoundingClientRect(), a = l.getBoundingClientRect(); if (a.top < r.top || a.bottom > r.bottom) b.scrollTop += a.top - r.top - r.height * .35; });
  }
  function write(s) { screen += s; const L = screen.split('\n'); if (L.length > 600) screen = L.slice(-600).join('\n'); }
  function check() {
    arbre();
    if (!lab.tasks.length) { q('#lxProg').textContent = ''; q('#lxDone').hidden = true; return 0; }
    let n = 0; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(st); } catch (e) { } if (r) n++; const li = q(`#lxTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    const all = n === lab.tasks.length; q('#lxProg').textContent = `${obj(n)} sur ${lab.tasks.length}`; q('#lxDone').hidden = !all;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    /* raw = null : Ctrl+D, la fin de l'entrée */
    const secret = st.pend && st.pend.secret, b = { pend: !!st.pend }; if (!st.pend) fait = (raw || 'exit').trim(); write(S.prompt(st) + (secret || raw == null ? '' : raw) + '\n');
    const r = S.exec(st, raw); raw = raw || ''; if (r.clear) screen = ''; else if (r.out) write(r.out.replace(/\n?$/, '\n'));
    hpos = st.hist.length; inp.value = ''; suite(b, raw, r.out); if (st.pend && st.pend.edit) NANO.ouvre(st.pend.edit);
  }
  /* Ce qui suit chaque commande : l'écran, les objectifs, l'enregistrement, l'Assistant */
  function suite(b, raw, out) {
    paint(); const n0 = budN, n1 = check(); save();
    let tip = ''; try { tip = LL.coach(st, b, raw, out); } catch (e) { } budAfter(raw, tip, n0, n1);
  }
  /* nano enregistre ou se ferme : rend le nouvel état de l'éditeur, ou null si le shell a repris la main */
  function repond(x) { const r = S.exec(st, x), e = st.pend && st.pend.edit; if (!e) { NANO.ferme(); if (r.out) write(r.out.replace(/\n?$/, '\n')); } suite({ pend: true, nano: true }, '', r.out); if (!e) inp.focus(); return e || null; }
  /* ---------- Assistant : le même que dans les labs Cisco ---------- */
  const bud = q('#lxBuddy'), bubble = q('#lxCoach');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const ASTUCES = ['Tab complète les noms de commandes, de fichiers et de dossiers : moins de fautes de frappe.', 'pwd dit où tu es, ls ce qu\'il y a ici : en cas de doute, commence par ces deux-là.', 'Linux fait la différence entre majuscules et minuscules : Fichier.txt et fichier.txt sont deux fichiers différents.', 'ls -l affiche les droits : d = dossier, puis rwx pour le propriétaire, le groupe et les autres.', 'Droits en chiffres : r = 4, w = 2, x = 1. On additionne : 7 = rwx, 5 = r-x, 4 = r--.', '> écrase le fichier, >> ajoute à la fin : attention à ne pas tout effacer avec >.', 'sudo devant une commande l\'exécute en root (l\'administrateur). On l\'utilise seulement quand c\'est nécessaire.', 'Les flèches ↑ et ↓ rappellent tes commandes : pratique pour corriger une faute sans tout retaper.', '~ veut dire ton dossier personnel, . le dossier où tu es, .. le dossier au-dessus.', 'Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, tape-le puis Entrée.'];
  const ASI = { neutral: 'assist', happy: 'check', oops: 'alert', think: 'bulb' }, AST = { neutral: 'Assistant', happy: 'Objectif validé', oops: 'Commande refusée', think: 'Indice' };
  function say(text, mood, titre) { const m = mood || 'neutral'; bubble.classList.remove('ai'); q('#lxAsT').textContent = titre || AST[m]; q('#lxAsI').setAttribute('href', '#i-' + ASI[m]); bubble.textContent = text; bubble.scrollTop = 0; bud.dataset.mood = m; }
  function obj(n) { return `${n} objectif${n > 1 ? 's' : ''}`; }
  const curIdx = () => qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'));
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; const T = lab.tasks.length;
    if (!T) say('Bac à sable : aucune consigne (help pour la liste des commandes). Chaque commande refusée est expliquée ici.');
    else if (budN) say(`${obj(budN)} sur ${T} ${budN > 1 ? 'validés' : 'validé'}.`, 'neutral', 'Lab repris');
    else say('Chaque commande refusée est expliquée ici. « Indice » donne d\'abord la méthode, puis la commande.'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1; const T = lab.tasks, f = curIdx(), voulu = tip ? `Ce refus était voulu : ${tip}\n` : '';
    if (T.length && n1 === T.length && n0 < n1) { budOops = false; say(`${voulu}${obj(n1)} sur ${T.length}.`, 'happy', 'Lab réussi'); return; }
    if (n1 > n0) { budOops = false; say(`${voulu}${n1} sur ${T.length}.${f >= 0 ? ` Suite : ${T[f][0]}` : ''}`, 'happy', n1 - n0 > 1 ? `${n1 - n0} objectifs validés` : 'Objectif validé'); return; }
    if (tip) { budTip = tip; budOops = true; say(tip, 'oops'); try { window.TSSRErr && window.TSSRErr({ k: 'linux', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && T[f] ? T[f][0] : '' }); } catch (e) {} return; }
    if (n1 < n0) { say(`Cette commande a défait un objectif déjà validé. ${n1} sur ${T.length}.`, 'oops', 'Objectif perdu'); return; }
    if (budOops && raw.trim()) { budOops = false; say(f >= 0 ? `En cours : ${T[f][0]}` : 'Aucune erreur sur la dernière commande.', 'neutral', 'Commande acceptée'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque') { if (!T.length) { say('Aucune consigne ici. Commence par pwd et ls, puis help pour la liste des commandes.', 'think'); return; } if (f < 0) { say('Tous les objectifs sont validés. « Recommencer ce lab » le remet à zéro.'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `${LL.rappel(T[f])}\nClique encore sur « Indice » pour voir la commande.` : LL.solExplain(T[f]), 'think', `Objectif ${f + 1}, ${budH === 1 ? 'la méthode' : 'la commande'}`); return; }
    if (a === 'pourquoi') { say(budTip || 'Aucune commande refusée pour l\'instant.', budTip ? 'oops' : 'neutral', budTip ? 'Dernière erreur' : 'Assistant'); return; }
    if (a === 'ia') { window.tssrBipAI({ kind: 'Linux (terminal Debian 12 simulé)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return LL.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#lxTasks li.ok .tx').map(e => e.textContent), screen: q('#lxOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'astuce') say(ASTUCES.join('\n'), 'neutral', 'Astuces du terminal');
  }
  qa('#lxBudActs button').forEach(b => b.onclick = () => budAct(b.dataset.b));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (!st.pend) inp.value = S.complete(st, inp.value); return; }
    if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); screen = ''; paint(); return; }
    if ((e.key === 'd' || e.key === 'D') && e.ctrlKey && !e.altKey) { e.preventDefault(); if (!inp.value) run(null); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); if (st.pend) return; const h = st.hist; hpos = Math.max(0, Math.min(h.length, hpos + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = h[hpos] || ''; }
  });
  out.addEventListener('click', () => { if (!out.ownerDocument.getSelection().toString()) inp.focus(); });
  const efface = () => { screen = ''; paint(); inp.focus(); };
  const stop = () => { write(S.prompt(st) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = ''; S.coupe(st); hpos = st.hist.length; paint(); };
  q('#lxClr').onclick = efface; NANO = Nano.monte(inp.closest('.termw'), repond);
  RET = Retour.monte(q('#lxView'), { bar: q('#lxOu').parentElement, hors: Retour.linux, remet, dit: t => say('Le système est revenu à cet état. Un vrai Linux n\'a pas de bouton « Annuler » : un fichier supprimé avec rm est perdu, sauf sauvegarde.', 'neutral', t) });
  Terminal.monte(inp, { out: () => out, hist: () => st.hist, sys: () => 'linux', secret: () => !!st.pend, run, stop, efface, retour: RET });
  q('#lxSol').onclick = () => { showAll = !showAll; qa('#lxTasks .hint').forEach(p => p.hidden = !showAll); qa('#lxTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#lxSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#lxReset').onclick = () => { if (!armReset) { armReset = true; q('#lxReset').textContent = 'Confirmer : tout effacer'; return; } load(lab.id, true); };
  COL = Colonnes.monte(q('#lxView'), { cle: 'lx', G: 27, D: 45, quand: n => { if (n === 'cli' && COL && COL.ouvert && st) { paint(); if (matchMedia('(pointer:fine)').matches) curseur(); } } });
  window.LinuxUI = { cols: COL };
  load(ST.cur || LABS[0].id);
})();


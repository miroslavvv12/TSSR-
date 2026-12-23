/* =====================================================================
   Interface (section #linux)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('linux'); if (!root) return;
  const S = LinuxSim, LL = LinuxLabs, LABS = LinuxLabs.LABS;
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr-linux'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const out = q('#lxOut'), inp = q('#lxIn'), ps = q('#lxPs');
  let lab, st, screen = '', hpos = 0, showAll = false, armReset = false;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: JSON.stringify(st, (k, v) => k === 'pend' ? undefined : v) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } };
  function fresh(l) { const s = S.newSys(); l.setup(s); s.seen = {}; s.hist = []; return s; }
  function load(id, reset) {
    relit(); vieux = false;
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#lxView').dataset.lab = lab.id; st = null;
    const sv = !reset && ST.labs[lab.id] && ST.labs[lab.id].st; if (sv) { try { st = JSON.parse(sv); } catch (e) { st = null; } }
    if (!st) st = fresh(lab); st.pend = null;
    screen = `Terminal Linux simulé (Ubuntu) : connecté en tant que dimitri sur ${'tssr-pc'}.\nTape help pour la liste des commandes. Tab complète, ↑ rappelle les commandes.\n\n`;
    hpos = st.hist.length; showAll = false; armReset = false; renderLabs(); renderBrief(); paint(); budN = check(); save(); budReset();
  }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('lxCount', ok, LABS.filter(l => l.tasks.length).length);
    LabUI.liste(q('#lxLabs'), 'linux', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length;
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, libre: !T, st: s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans tâche' : s.done ? 'Réussi' : s.n ? `${s.n} tâche${s.n > 1 ? 's' : ''} sur ${T}` : `${T} tâches` }; }));
    qa('#lxLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id) load(b.dataset.v); openLab(); });
  }
  function openLab() { q('#lxPick').hidden = true; q('#lxView').hidden = false; vHaut(); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#lxBack').onclick = () => { renderLabs(); q('#lxView').hidden = true; q('#lxPick').hidden = false; vHaut(); };
  q('#lxPick').addEventListener('labs', renderLabs);

  // Tâche en cours (affichée seule au-dessus du terminal sur téléphone)
  let curF = -2, curN = null, full = false;
  function curReset() { curF = -2; curN = null; full = !lab.tasks.length; q('#lxCurR').textContent = 'Recommencer ce lab'; q('#lxView').classList.toggle('full', full); q('#lxAll').textContent = 'Voir toutes les tâches et le schéma'; }
  function curTask() {
    const box = q('#lxCur'); if (!lab.tasks.length) { box.hidden = true; return; } box.hidden = false;
    const res = qa('#lxTasks li[data-i]').map(li => li.classList.contains('ok')), f = res.indexOf(false), n = res.filter(Boolean).length;
    const gained = curN != null && n > curN; curN = n;
    q('#lxCurE').textContent = `Lab ${lab.n} · ` + (f < 0 ? 'terminé' : `tâche ${f + 1}/${res.length}`) + (gained ? ' · ✓ tâche validée' : '');
    if (f === curF) return; curF = f;
    q('#lxCurT').textContent = f < 0 ? '✓ Lab réussi : toutes les tâches sont validées.' : lab.tasks[f][0];
    q('#lxCurH').hidden = f < 0; q('#lxCurH').textContent = 'Indice'; q('#lxCurP').hidden = true; q('#lxCurP').textContent = f < 0 ? '' : lab.tasks[f][1];
  }
  q('#lxCurH').onclick = () => { const h = q('#lxCurP'); h.hidden = !h.hidden; q('#lxCurH').textContent = h.hidden ? 'Indice' : 'Cacher l\'indice'; };
  q('#lxCurR').onclick = () => { q('#lxReset').click(); q('#lxCurR').textContent = q('#lxReset').textContent; };
  q('#lxAll').onclick = () => { full = !full; q('#lxView').classList.toggle('full', full); q('#lxAll').textContent = full ? 'Masquer le détail' : 'Voir toutes les tâches et le schéma'; };
  // Clavier ouvert sur téléphone : garder la ligne de saisie visible.
  inp.addEventListener('focus', () => { if (innerWidth < 1024) setTimeout(() => inp.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); });
  function renderBrief() {
    curReset();
    q('#lxTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#lxLvl').innerHTML = `Niveau ${lab.niv}<span class="d" aria-hidden="true">${'●'.repeat(lab.niv)}${'○'.repeat(5 - lab.niv)}<\/span>`;
    q('#lxIntro').textContent = lab.intro; q('#lxSrc').textContent = lab.src ? 'Notions : ' + lab.src + ' · commandes : notions générales (hors cours)' : '';
    q('#lxTasks').innerHTML = lab.tasks.map(([t, h], i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(t)}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden>${esc(h)}<\/pre><\/li>`).join('') || '<li class="free">Pas de tâche : essaie ce que tu veux (help pour la liste).<\/li>';
    qa('#lxTasks .hb').forEach(b => b.onclick = () => { const p = b.parentElement.querySelector('.hint'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Indice' : 'Cacher'; });
    q('#lxSol').hidden = !lab.tasks.length; q('#lxSol').textContent = 'Voir toutes les solutions'; q('#lxReset').textContent = 'Recommencer ce lab';
  }
  function paint() { LabUI.term(out, screen); ps.textContent = S.prompt(st); inp.type = st.pend && st.pend.secret ? 'password' : 'text'; out.scrollTop = out.scrollHeight; }
  function write(s) { screen += s; const L = screen.split('\n'); if (L.length > 600) screen = L.slice(-600).join('\n'); }
  function check() {
    if (!lab.tasks.length) { q('#lxProg').textContent = ''; q('#lxDone').hidden = true; curTask(); return 0; }
    let n = 0; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(st); } catch (e) { } if (r) n++; const li = q(`#lxTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    const all = n === lab.tasks.length; q('#lxProg').textContent = `${n}/${lab.tasks.length} tâches` + (all ? ' · Lab réussi ✓' : ''); q('#lxDone').hidden = !all; curTask();
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const secret = st.pend && st.pend.secret; write(S.prompt(st) + (secret ? '' : raw) + '\n');
    const b = { pend: !!st.pend };
    const r = S.exec(st, raw); if (r.clear) screen = ''; else if (r.out) write(r.out.replace(/\n?$/, '\n'));
    hpos = st.hist.length; inp.value = ''; paint(); const n0 = budN, n1 = check(); save();
    let tip = ''; try { tip = LL.coach(st, b, raw, r.out); } catch (e) { } budAfter(raw, tip, n0, n1);
  }
  /* ---------- Bip, le coach des labs Linux ---------- */
  const bud = q('#lxBuddy'), bubble = q('#lxCoach'), acts = q('#lxBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const CHEERS = ['Bien joué !', 'Super !', 'Validé, bravo !', 'Excellent !', 'Parfait !', 'Ça avance bien !'];
  const ASTUCES = ['Tab complète les noms de commandes, de fichiers et de dossiers : moins de fautes de frappe.', 'pwd dit où tu es, ls ce qu\'il y a ici : en cas de doute, commence par ces deux-là.', 'Linux fait la différence entre majuscules et minuscules : Fichier.txt et fichier.txt sont deux fichiers différents.', 'ls -l affiche les droits : d = dossier, puis rwx pour le propriétaire, le groupe et les autres.', 'Droits en chiffres : r = 4, w = 2, x = 1. On additionne : 7 = rwx, 5 = r-x, 4 = r--.', '> écrase le fichier, >> ajoute à la fin : attention à ne pas tout effacer avec >.', 'sudo devant une commande l\'exécute en root (l\'administrateur). On l\'utilise seulement quand c\'est nécessaire.', 'Les flèches ↑ et ↓ rappellent tes commandes : pratique pour corriger une faute sans tout retaper.', '~ veut dire ton dossier personnel, . le dossier où tu es, .. le dossier au-dessus.', 'Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, tape-le puis Entrée.'];
  function say(text, mood) { bubble.classList.remove('ai'); bubble.textContent = text; bud.dataset.mood = mood || 'neutral'; bud.classList.remove('hop'); void bud.offsetWidth; bud.classList.add('hop'); }
  const curIdx = () => qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'));
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; acts.hidden = innerWidth < 1000; q('#lxBudFace').setAttribute('aria-expanded', 'false');
    say(!lab.tasks.length ? 'Salut, je suis Bip ! Ici c\'est le bac à sable : essaie ce que tu veux (help pour la liste), je t\'explique les erreurs.' : budN ? `Re-bonjour ! On reprend le lab ${lab.n} là où tu l'avais laissé.` : 'Salut, je suis Bip ! Je regarde ce que tu tapes : si une commande échoue, je t\'explique pourquoi. Touche-moi si tu bloques.', budN ? 'happy' : 'neutral'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1;
    if (lab.tasks.length && n1 === lab.tasks.length && n0 < n1) { budOops = false; say('Lab réussi, bravo !' + (tip ? '\n(Et ce refus était voulu : ' + tip + ')' : ''), 'happy'); return; }
    if (n1 > n0) { budOops = false; const f = curIdx(); say(CHEERS[n1 % CHEERS.length] + (tip ? ' Ce refus était justement voulu : ' + tip : '') + (f >= 0 ? `\nTâche suivante : ${lab.tasks[f][0]}` : ''), 'happy'); return; }
    if (tip) { budTip = tip; budOops = true; say('Oups ! ' + tip, 'oops'); try { const f = curIdx(); window.TSSRErr && window.TSSRErr({ k: 'linux', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && lab.tasks[f] ? lab.tasks[f][0] : '' }); } catch (e) {} return; }
    if (budOops && raw.trim()) { budOops = false; say('Ça, c\'est passé. Continue.', 'neutral'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque') { if (!T.length) { say('Pas de consigne ici. Commence par pwd et ls, puis help pour la liste des commandes.', 'think'); return; } if (f < 0) { say('Toutes les tâches sont faites ! Tu peux recommencer le lab pour t\'entraîner encore.', 'happy'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `Pas de panique ! ${LL.rappel(T[f])}\n\nSi tu bloques encore, appuie de nouveau sur « Je bloque ».` : `D'accord, voici la commande attendue :\n${LL.solExplain(T[f])}`, 'think'); return; }
    if (a === 'pourquoi') { say(budTip ? `Ta dernière erreur :\n${budTip}` : 'Pour l\'instant, je n\'ai rien vu de faux. Si une commande ne fait pas ce que tu veux, retape-la : je regarderai.', 'think'); return; }
    if (a === 'ia') { window.tssrBipAI({ kind: 'Linux (terminal Ubuntu simulé)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return LL.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#lxTasks li.ok .tx').map(e => e.textContent), screen: q('#lxOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'notion') { say(lab.intro + (lab.src ? `\n\n(Notions de ton ${lab.src}.)` : ''), 'neutral'); return; }
    if (a === 'ou') { if (!T.length) { say('Ici, pas de tâche : c\'est le bac à sable.', 'neutral'); return; } const n = T.length - qa('#lxTasks li[data-i]').filter(li => !li.classList.contains('ok')).length;
      say(f < 0 ? `Tout est fait : ${n}/${T.length} tâches.` : `Tu as validé ${n} tâche${n > 1 ? 's' : ''} sur ${T.length}. Maintenant, tâche ${f + 1} : ${T[f][0]}`, n ? 'happy' : 'neutral'); return; }
    if (a === 'astuce') say('Astuce : ' + ASTUCES[Math.floor(Math.random() * ASTUCES.length)], 'happy');
  }
  q('#lxBudFace').onclick = () => { acts.hidden = !acts.hidden; q('#lxBudFace').setAttribute('aria-expanded', String(!acts.hidden)); if (!acts.hidden) say('Oui ? Qu\'est-ce que je peux faire pour toi ?', 'happy'); };
  qa('#lxBudActs .chip').forEach(b => b.onclick = () => budAct(b.dataset.b));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (!st.pend) inp.value = S.complete(st, inp.value); return; }
    if ((e.key === 'c' || e.key === 'C') && e.ctrlKey) { e.preventDefault(); write(S.prompt(st) + inp.value + '^C\n'); inp.value = ''; st.pend = null; paint(); return; }
    if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); screen = ''; paint(); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = st.hist; hpos = Math.max(0, Math.min(h.length, hpos + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = h[hpos] || ''; }
  });
  out.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
  q('#lxTab').onclick = () => { if (!st.pend) inp.value = S.complete(st, inp.value); inp.focus(); };
  q('#lxUp').onclick = () => { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); inp.focus(); };
  q('#lxCtc').onclick = () => { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true })); inp.focus(); };
  q('#lxClr').onclick = () => { screen = ''; paint(); inp.focus(); };
  q('#lxHelp').onclick = () => { run('help'); inp.focus(); };
  q('#lxSol').onclick = () => { showAll = !showAll; qa('#lxTasks .hint').forEach(p => p.hidden = !showAll); qa('#lxTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#lxSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#lxReset').onclick = () => { if (!armReset) { armReset = true; q('#lxReset').textContent = 'Confirmer : tout effacer'; return; } load(lab.id, true); };
  load(ST.cur || LABS[0].id);
})();

/*LINUX_FIN*/

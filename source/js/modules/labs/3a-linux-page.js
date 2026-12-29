/* =====================================================================
   Interface (section #linux)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('linux'); if (!root) return;
  const S = LinuxSim, LL = LinuxLabs, LABS = LinuxLabs.LABS;
  const V0 = document.getElementById('lxView');   // prêtée à la page « L'entreprise », qui la déplace dans sa section
  let COL = null; const ici = () => [root, ...(root.contains(V0) ? [] : [V0.parentNode]), ...(COL ? COL.racines() : [])];   // la CLI ou les consignes peuvent être dans une autre fenêtre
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
  for (const k in ST.labs) if (k.startsWith('cible-')) delete ST.labs[k];   // un exercice ciblé ne dure que le temps de la page
  let CIB = null;   // l'exercice ciblé ouvert (7h-exercices-cibles.js)
  const save = () => { if (lab.pme) { lab.pme.P.L = st; lab.pme.note(); if (RET) RET.note(S.sauve(st), fait); return; } try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: S.sauve(st) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } if (RET) RET.note(ST.labs[lab.id].st, fait); };
  /* NANO : l'éditeur ouvert dans le terminal, nano ou vim */
  let RET = null, NANO = null, fait = '';
  function fresh(l) { const s = S.newSys(); l.setup(s); s.seen = {}; s.hist = []; return s; }
  /* s.k : version du lab (0 = guidée, 1 et plus = variante sans aide). s.h : aide utilisée dans ce passage (0 aucune, 1 une question ou la méthode, 2 la commande, null inconnue). s.vu : ce passage est déjà compté comme preuve. */
  function load(id, reset, k) {
    relit(); vieux = false;
    if (lab && lab.cible && lab.id !== id) { delete ST.labs[lab.id]; CIB = null; }
    lab = CIB && CIB.id === id ? CIB : LABS.find(l => l.id === id) || LABS[0]; const s = ST.labs[lab.id] = ST.labs[lab.id] || {}; if (reset || !s.st) Object.assign(s, { h: 0, n: 0, vu: 0 }); else if (s.h === undefined) { s.h = null; s.vu = s.done ? 1 : 0; }
    if (k !== undefined) s.k = k; lab = LL.version(lab, +s.k || 0); if (lab.k) s.kv = lab.k; if (!lab.cible) ST.cur = lab.id; else if (!lab.cible.v) { lab.cible.fois = 0; lab.cible.dit = ''; } q('#lxView').dataset.lab = lab.id; st = null;
    const sv = !reset && ST.labs[lab.id] && ST.labs[lab.id].st; if (sv) { try { st = S.charge(sv); } catch (e) { st = null; } }
    if (!st) st = fresh(lab);
    if (NANO && NANO.ouvert) { if (NANO.modifie()) toast('Le texte ouvert dans l\'éditeur n\'avait pas été enregistré.'); NANO.ferme(); }
    screen = `Debian GNU/Linux 12 simulé. Tu es ${st.user} sur ${S.hote(st)} ; ton mot de passe est tssr (sudo le demande).\nhelp : la liste des commandes. Tab complète, ↑ rappelle une commande.\n\n`;
    hpos = st.hist.length; showAll = false; armReset = false; renderLabs(); renderBrief(); paint(); budN = check(); DV = retours(); save(); RET.debut(ST.labs[lab.id].st); budReset();
  }
  /* SRV-WEB, dans l'entreprise simulée. H : voir openPme dans 8-reseau-simulateur.js */
  function openPme(H) {
    lab = { id: 'pme', titre: '', tasks: [], pme: H }; V0.dataset.lab = 'pme'; st = H.P.L; if (NANO && NANO.ouvert) NANO.ferme();
    screen = `${S.lis(st, '/etc/motd') || ''}Tu es ${st.user} sur ${S.hote(st)} ; ton mot de passe est tssr (sudo le demande).\nhelp : la liste des commandes. Tab complète, ↑ rappelle une commande.\n\n`;
    hpos = st.hist.length; showAll = false; renderBrief(); paint(); budN = check(); DV = []; save(); RET.debut(S.sauve(st)); budReset(); openLab();
  }
  /* Annuler, rétablir : le système juste avant ; les commandes tapées restent dans l'historique */
  function remet(t) { if (NANO.ouvert) NANO.ferme(); const h = st.hist, a = st; st = S.charge(t); st.hist = h; if (a.user === st.user && a.stack.length === st.stack.length && !a.pend) st.sh = a.sh; if (lab.pme) lab.pme.P.L = st; hpos = h.length; inp.value = ''; paint(); budN = check(); DV = retours(); save(); }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('lxCount', ok, LABS.filter(l => l.tasks.length).length);
    LabUI.liste(q('#lxLabs'), 'linux', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length;
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, g: l.g, libre: !T, st: s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans objectif' : s.done ? (s.pr || []).some(p => p.v && p.h === 0) ? 'Réussi, variante comprise' : 'Réussi' : s.n ? `${obj(+s.n)} sur ${T}` : obj(T) + (l.min ? `, environ ${l.min} min` : '') }; }));
    qa('#lxLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id) load(b.dataset.v); openLab(); });
  }
  function openLab() { q('#lxPick').hidden = true; q('#lxView').hidden = false; Volet.labo(); vHaut(); COL.ouvre(); paint(); if (matchMedia('(pointer:fine)').matches) curseur(); }
  const curseur = () => NANO.ouvert ? NANO.focus() : inp.focus();
  q('#lxBack').onclick = () => { if (lab.pme) { const H = lab.pme; load(ST.cur); return H.retour(); } if (lab.cible) load(ST.cur || LABS[0].id); renderLabs(); q('#lxView').hidden = true; q('#lxPick').hidden = false; vHaut(); };
  q('#lxPick').addEventListener('labs', () => { if (lab.pme) { const H = lab.pme; load(ST.cur); H.retour(); } renderLabs(); });

  function renderBrief() {
    const E = q('#lxPme'); E.hidden = !lab.pme; q('#lxBrief').hidden = !!lab.pme; if (lab.pme) return lab.pme.brief(E); E.innerHTML = '';
    q('#lxTitle').textContent = lab.niv ? `Lab ${lab.n} · ${lab.titre}` : lab.titre;
    q('#lxLvl').textContent = lab.niv ? `Difficulté ${lab.niv} sur 5${lab.min ? `, environ ${lab.min} min` : ''}` : lab.cible ? 'Quelques minutes' : '';
    q('#lxVar').hidden = !lab.k; renderNotion(); q('#lxRecap').hidden = true; versions(); seul();
    q('#lxIntro').textContent = typo(lab.intro); q('#lxSrc').textContent = lab.vals ? `${lab.but} ${window.SAVOIRS_TXT('linux', lab.id)} À faire avant : ${lab.pre.map(p => { const x = LABS.find(l => l.id === p); return `lab ${x.n} (${x.titre})`; }).join(', ')}.` : lab.src ? 'Notions : ' + lab.src + ' · commandes : notions générales (hors cours). ' + window.SAVOIRS_TXT('linux', lab.id) : '';
    q('#lxTasks').innerHTML = lab.tasks.map(([t], i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(t)}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden><\/pre><\/li>`).join('') || '<li class="free">Aucun objectif : essaie ce que tu veux (help pour la liste).<\/li>';
    qa('#lxTasks .hb').forEach(b => { let k = 0; b.onclick = () => { const A = aides(lab.tasks[+b.dataset.i]), p = b.parentElement.querySelector('.hint'); k = showAll ? 0 : (k + 1) % (A.length + 1); if (k) { aide(k, A.length); p.textContent = A[k - 1][0] + '\n' + A[k - 1][1]; p.classList.toggle('texte', k < A.length); if (k === A.length) bloque(+b.dataset.i); } p.hidden = !k; b.textContent = !k ? 'Indice' : k < A.length ? A[k][2] : 'Cacher'; }; });
    q('#lxSol').hidden = !lab.tasks.length; q('#lxSol').textContent = 'Voir toutes les solutions'; q('#lxReset').textContent = lab.cible ? 'Recommencer cet exercice' : 'Recommencer ce lab';
  }
  /* Les niveaux d'aide d'un objectif : [titre, texte, bouton qui y mène]. Un lab complet en a trois, les six premiers labs en ont deux. */
  const aides = t => [...(t.q ? [['Question pour t\'orienter', t.q, 'Indice'], ['Méthode', t[3], 'Voir la méthode']] : [['Méthode', LL.rappel(t).replace(/^Méthode.*\n/, ''), 'Indice']]), ['Commande expliquée', LL.solExplain(t), 'Voir la commande']];
  /* L'aide utilisée compte dans le niveau de maîtrise */
  const bloque = i => BLOQUE.aide('linux', lab.id, i, qa('#lxTasks li[data-i]').map(li => li.classList.contains('ok')), n => q(`#lxTasks li[data-i="${n}"]`));
  function aide(k, n) { const s = ST.labs[lab.id], h = k >= n ? 2 : 1; if (lab.cible) lab.cible.h = Math.max(lab.cible.h || 0, h); AIDE('linux', lab.id, lab.k); if ((s.h || 0) < h) { s.h = h; save(); seul(); } }
  /* Variante : aucune aide, sauf si on a demandé les solutions (elle compte alors comme aidée) */
  const sansAide = () => lab.pme ? !!lab.pme.seul : !!lab.k && !ST.labs[lab.id].h, seul = () => q('#lxView').classList.toggle('seul', sansAide());
  function versions() { const V = lab.vals; q('#lxVarB').hidden = !V; q('#lxGuide').hidden = !lab.k; q('#lxVarB').textContent = lab.k ? 'Autre variante' : 'Faire la variante sans aide'; q('#lxGuide').textContent = 'Version guidée'; armV = null; }
  let armV = null;
  function change(b, k) { const s = ST.labs[lab.id]; if (s.n && !s.vu && armV !== b) { versions(); armV = b; b.textContent = 'Confirmer : ce passage sera effacé'; return; } load(lab.id, true, k); q('#lxTitle').scrollIntoView({ block: 'nearest' }); }
  function renderNotion() {
    const n = lab.notion, box = q('#lxNot'), s = ST.labs[lab.id] || {}; box.hidden = !n; if (!n) return; box.open = !s.n && !s.done && !lab.k;
    q('#lxNotB').innerHTML = n.p.map(x => `<p>${typo(esc(x))}<\/p>`).join('') + `<pre class="topo">${esc(n.schema)}<\/pre><h4 aria-level="2">Les mots à connaître<\/h4><dl>${n.mots.map(([t, d]) => `<dt>${typo(esc(t))}<\/dt><dd>${typo(esc(d))}<\/dd>`).join('')}<\/dl><p class="empty">Hors cours. Sources lues le ${lab.lu || '23/12/2026'} : ${lab.sources.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${typo(esc(t))}<\/a>`).join(' · ')}<\/p>`;
  }
  /* Bilan de fin de lab */
  function renderRecap() {
    if (lab.cible) { q('#lxRecap').innerHTML = erBilan(lab.cible); q('#lxRecap').hidden = false; return; }
    const b = lab.bilan, box = q('#lxRecap'), s = ST.labs[lab.id]; if (!b) { box.hidden = true; return; } if (!box.hidden) return;
    box.innerHTML = `<h4 aria-level="2">À retenir<\/h4><ul>${b.retenir.map(x => `<li>${typo(esc(x))}<\/li>`).join('')}<\/ul><h4 aria-level="2">Le piège classique<\/h4><p>${typo(esc(b.piege))}<\/p><h4 aria-level="2">Sur une vraie machine<\/h4><p>${typo(esc(b.vrai))}<\/p><p class="empty">${s.h ? lab.k ? 'Variante réussie avec de l\'aide : niveau Guidé.' : 'Réussi avec de l\'aide : niveau Guidé. La variante sans aide te fera passer Autonome.' : s.h === 0 ? 'Réussi sans aide : niveau Autonome. Une variante réussie sans aide au moins 7 jours plus tard donne Confirmé.' : 'Réussi avant que l\'aide soit notée : niveau Guidé.'}<\/p>`; box.hidden = false;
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
  let FAIT = [], FAIT0 = [];
  function check() {
    arbre();
    if (!lab.tasks.length) { q('#lxProg').textContent = ''; q('#lxDone').hidden = true; return 0; }
    let n = 0; FAIT0 = FAIT; FAIT = []; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(st); } catch (e) { } if (r) n++; FAIT[i] = r; const li = q(`#lxTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    const all = n === lab.tasks.length, s = ST.labs[lab.id]; q('#lxProg').textContent = `${obj(n)} sur ${lab.tasks.length}`; q('#lxDone').hidden = !all; if (!all) q('#lxRecap').hidden = true;
    if (all && lab.cible) { const c = lab.cible; if (!c.dit) c.dit = ERREURS.fin('linux:' + c.k, c.v, c.h || 0, c.fois || 0); } else if (all && !s.vu) { const j = new Date(); s.vu = 1; s.pr = PREUVE.ajoute('linux', lab.id, s.pr, Object.assign({ d: Math.floor((j - j.getTimezoneOffset() * 60000) / 864e5), h: s.h === undefined ? null : s.h }, lab.k ? { v: lab.k } : {})); BLOQUE.fin('linux', lab.id, q('#lxTasks').lastElementChild); renderLabs(); }
    if (all) renderRecap();
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  /* Retour précis : ce que l'état de la machine a de faux pour chaque objectif pas encore atteint. DV : ceux déjà donnés. */
  let DV = [];
  const retours = () => lab.vals ? lab.tasks.map(t => { try { return t[2](st) ? '' : t.d(st); } catch (e) { return ''; } }) : [];
  function run(raw) {
    /* raw = null : Ctrl+D, la fin de l'entrée */
    const secret = st.pend && st.pend.secret, b = { pend: !!st.pend }; if (!st.pend) fait = (raw || 'exit').trim(); write(S.prompt(st) + (secret || raw == null ? '' : raw) + '\n');
    const r = S.exec(st, raw); raw = raw || ''; if (r.clear) screen = ''; else if (r.out) write(r.out.replace(/\n?$/, '\n'));
    hpos = st.hist.length; inp.value = ''; suite(b, raw, r.out); if (lab.pme) lab.pme.fait('SRV-WEB', secret ? '' : raw); if (st.pend && st.pend.edit) NANO.ouvre(st.pend.edit);
  }
  /* Ce qui suit chaque commande : l'écran, les objectifs, l'enregistrement, l'Assistant */
  function suite(b, raw, out) {
    paint(); let tip = ''; try { tip = LL.coach(st, b, raw, out); } catch (e) { } const err = () => erreur(tip, out, b.pend ? st.hist[st.hist.length - 1] : raw); if (lab.cible) err();
    const n0 = budN, n1 = check(); if (!lab.cible && n1 <= n0) err(); save(); const R = retours(), i = R.findIndex((x, j) => x && x !== DV[j]); if (!tip || n1 !== n0) DV = R; budAfter(raw, tip, n0, n1, i < 0 ? '' : R[i]);
  }
  /* nano enregistre ou se ferme : rend le nouvel état de l'éditeur, ou null si le shell a repris la main */
  function repond(x) { const r = S.exec(st, x), e = st.pend && st.pend.edit; if (!e) { NANO.ferme(); if (r.out) write(r.out.replace(/\n?$/, '\n')); } suite({ pend: true, nano: true }, '', r.out); if (lab.pme) lab.pme.fait('SRV-WEB', ''); if (!e) inp.focus(); return e || null; }
  /* ---------- Assistant : le même que dans les labs Cisco ---------- */
  const bud = q('#lxBuddy'), bubble = q('#lxCoach');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const ASTUCES = ['Tab complète les noms de commandes, de fichiers et de dossiers : moins de fautes de frappe.', 'pwd dit où tu es, ls ce qu\'il y a ici : en cas de doute, commence par ces deux-là.', 'Linux fait la différence entre majuscules et minuscules : Fichier.txt et fichier.txt sont deux fichiers différents.', 'ls -l affiche les droits : d = dossier, puis rwx pour le propriétaire, le groupe et les autres.', 'Droits en chiffres : r = 4, w = 2, x = 1. On additionne : 7 = rwx, 5 = r-x, 4 = r--.', '> écrase le fichier, >> ajoute à la fin : attention à ne pas tout effacer avec >.', 'sudo devant une commande l\'exécute en root (l\'administrateur). On l\'utilise seulement quand c\'est nécessaire.', 'Les flèches ↑ et ↓ rappellent tes commandes : pratique pour corriger une faute sans tout retaper.', '~ veut dire ton dossier personnel, . le dossier où tu es, .. le dossier au-dessus.', 'Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, tape-le puis Entrée.'];
  const ASI = { neutral: 'assist', happy: 'check', oops: 'alert', think: 'bulb' }, AST = { neutral: 'Assistant', happy: 'Objectif validé', oops: 'Commande refusée', think: 'Indice' };
  function say(text, mood, titre) { const m = mood || 'neutral'; bubble.classList.remove('ai'); q('#lxAsT').textContent = titre || AST[m]; q('#lxAsI').setAttribute('href', '#i-' + ASI[m]); bubble.textContent = text; bubble.scrollTop = 0; bud.dataset.mood = m; }
  function obj(n) { return `${n} objectif${n > 1 ? 's' : ''}`; }
  const curIdx = () => qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'));
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; const T = lab.tasks.length;
    if (sansAide()) { say(`${budN ? `${obj(budN)} sur ${T}. ` : ''}Ni indice, ni explication des erreurs. Lis les réponses du terminal : elles suffisent.`, 'neutral', lab.pme ? 'Examen' : 'Variante sans aide'); return; }
    if (lab.pme) say('Chaque commande refusée est expliquée ici.');
    else if (!T) say('Bac à sable : aucune consigne (help pour la liste des commandes). Chaque commande refusée est expliquée ici.');
    else if (budN) say(`${obj(budN)} sur ${T} ${budN > 1 ? 'validés' : 'validé'}.`, 'neutral', 'Lab repris');
    else say('Chaque commande refusée est expliquée ici. « Indice » donne d\'abord ' + (lab.vals ? 'une question, puis la méthode, puis la commande.' : 'la méthode, puis la commande.')); }
  /* Une erreur connue : dans son exercice ciblé, elle compte contre lui ; ailleurs, elle est notée, sauf si ce refus était l'objectif (js/app/39a-erreurs-qui-reviennent.js). Rien pendant un examen. */
  function erreur(tip, sortie, raw) { const f = lab.pme && lab.pme.seul ? null : Cibles.famille('linux', tip, sortie), c = lab.cible; if (!f || c && c.dit) return; if (c && c.k === f.k) c.fois = (c.fois || 0) + 1; else ERREURS.vu('linux:' + f.k, f.n, lab.pme ? 'pme:' : 'linux:' + lab.id, raw, sansAide() || !lab.pme && EST_PANNE('linux', lab.id)); }
  function budAfter(raw, tip, n0, n1, dv) {
    if (lab.cible && lab.cible.dit && n1 === lab.tasks.length && n0 < n1) { budN = n1; budOops = false; say(lab.cible.dit, 'happy', 'Exercice terminé'); return; }
    if (sansAide()) { const T = lab.tasks.length; budN = n1; budTip = ''; if (n1 === T && n0 < n1) say(`${obj(n1)} sur ${T}, sans aide : niveau Autonome. Le bilan est sous les objectifs.`, 'happy', 'Variante réussie'); else if (n1 > n0) say(`${n1} sur ${T}.`, 'happy'); else if (n1 < n0) say(`Cette commande a défait un objectif déjà validé. ${n1} sur ${T}.`, 'oops', 'Objectif perdu'); else if (tip) say('Lis la réponse du terminal : elle dit ce qui ne va pas.', 'oops'); return; }
    if (dv && !tip) { budTip = dv; note(raw, dv); }
    budN = n1; const T = lab.tasks, f = curIdx(), voulu = tip ? `Ce refus était voulu : ${tip}\n` : '';
    if (T.length && n1 === T.length && n0 < n1) { budOops = false; const h = ST.labs[lab.id].h; say(`${voulu}${obj(n1)} sur ${T.length}. ${h ? 'Réussi avec de l\'aide : niveau Guidé.' : h === 0 ? 'Réussi sans aide : niveau Autonome.' : ''}${lab.vals ? ' Le bilan est sous les objectifs.' : ''}`, 'happy', 'Lab réussi'); return; }
    if (n1 > n0) { budOops = false; const c = T.map((t, i) => t[5] && FAIT[i] && !FAIT0[i] ? t[5] : '').filter(Boolean).join(' '); say(`${voulu}${c ? c + '\n' : ''}${dv ? `Mais : ${dv}` : `${n1} sur ${T.length}.${f >= 0 ? ` Suite : ${T[f][0]}` : ''}`}`, 'happy', n1 - n0 > 1 ? `${n1 - n0} objectifs validés` : 'Objectif validé'); return; }
    if (tip) { budTip = tip; budOops = true; say(tip, 'oops'); note(raw, tip); return; }
    if (n1 < n0) { say(`${dv || 'Cette commande a défait un objectif déjà validé.'} ${n1} sur ${T.length}.`, 'oops', 'Objectif perdu'); return; }
    if (dv) { budOops = true; say(dv, 'oops', 'À vérifier'); return; }
    if (budOops && raw.trim()) { budOops = false; say(f >= 0 ? `En cours : ${T[f][0]}` : 'Aucune erreur sur la dernière commande.', 'neutral', 'Commande acceptée'); }
  }
  /* Une erreur va dans le carnet d'erreurs */
  const note = (raw, tip) => { if (lab.cible) return; const f = curIdx(), T = lab.tasks; try { window.TSSRErr && window.TSSRErr({ k: 'linux', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && T[f] ? T[f][0] : '' }); } catch (e) { } };
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (sansAide() && a !== 'astuce') { if (lab.pme) { say('L\'examen se fait sans aide.', 'neutral', 'Examen'); return; } say('Cette variante se fait sans aide. Si tu es bloqué, « Voir toutes les solutions » est sous les consignes : la variante comptera alors comme aidée.', 'neutral', 'Variante sans aide'); return; }
    if (a === 'bloque') { if (!T.length) { say(lab.pme ? 'Les indices du ticket sont dans les consignes, à côté de chaque étape.' : 'Aucune consigne ici. Commence par pwd et ls, puis help pour la liste des commandes.', 'think'); return; } if (f < 0) { say('Tous les objectifs sont validés. « Recommencer ce lab » le remet à zéro.'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } const A = aides(T[f]); budH = Math.min(A.length, budH + 1); aide(budH, A.length); if (budH === A.length) bloque(f); const x = A[budH - 1];
      say(x[1] + (budH < A.length ? `\nClique encore sur « Indice » pour ${A[budH][2].replace('Voir', 'voir')}.` : ''), 'think', `Objectif ${f + 1} : ${x[0].toLowerCase()}`); return; }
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
  q('#lxClr').onclick = efface; NANO = (() => { const N = Nano.monte(inp.closest('.termw'), repond), V = Vim.monte(inp.closest('.termw'), repond), qui = () => V.ouvert ? V : N; return { get ouvert() { return N.ouvert || V.ouvert; }, modifie: () => qui().modifie(), ferme: () => qui().ferme(), focus: () => qui().focus(), ouvre: e => (e.vim ? V : N).ouvre(e) }; })();
  RET = Retour.monte(q('#lxView'), { bar: q('#lxOu').parentElement, hors: Retour.linux, remet, dit: t => say('Le système est revenu à cet état. Un vrai Linux n\'a pas de bouton « Annuler » : un fichier supprimé avec rm est perdu, sauf sauvegarde.', 'neutral', t) });
  Terminal.monte(inp, { out: () => out, hist: () => st.hist, sys: () => 'linux', secret: () => !!st.pend, run, stop, efface, retour: RET });
  q('#lxVarB').onclick = e => { const n = lab.vals.length - 1; change(e.currentTarget, (+ST.labs[lab.id].kv || 0) % n + 1); }; q('#lxGuide').onclick = e => change(e.currentTarget, 0);
  let armSol = false;
  q('#lxSol').onclick = () => { if (sansAide() && !armSol) { armSol = true; q('#lxSol').textContent = 'Confirmer : la variante comptera comme aidée'; return; } armSol = false; showAll = !showAll; if (showAll) { aide(2, 2); bloque(qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'))); } qa('#lxTasks .hint').forEach((p, i) => { p.hidden = !showAll; p.classList.remove('texte'); p.textContent = 'Commande expliquée\n' + LL.solExplain(lab.tasks[i]); }); qa('#lxTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#lxSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#lxReset').onclick = () => { if (!armReset) { armReset = true; q('#lxReset').textContent = 'Confirmer : tout effacer'; return; } load(lab.id, true); };
  COL = Colonnes.monte(q('#lxView'), { cle: 'lx', G: 27, D: 45, quand: n => { if (n === 'cli' && COL && COL.ouvert && st) { paint(); if (matchMedia('(pointer:fine)').matches) curseur(); } } });
  window.LinuxUI = { cols: COL, openPme, cible(l) { CIB = l; load(l.id, true); openLab(); } };
  load(ST.cur || LABS[0].id);
})();


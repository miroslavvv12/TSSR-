/* =====================================================================
   Prêter les écrans des labs à une page : l'entreprise (5-page.js) et l'examen pratique (sujets/4-page.js).

   Ecrans(o) déplace la vue d'un simulateur dans la section o.sec, lui donne l'entreprise (openPme), et la rend quand on la quitte.
     o = { sec, pick : la section et son accueil, nom : le bouton de retour, P() : l'entreprise, sous(k) : la ligne sous le nom d'une machine,
           brief(B) : remplir la colonne, fait(machine, commande), note() : quelque chose a changé, revient() : retour à l'accueil, seul() : 1 si aucune aide n'est permise }
   Un simulateur ne reçoit que H : { P, note, fait, brief, machine, navigateur, retour, seul }.
   ===================================================================== */
const Ecrans = o => {
const el = id => document.getElementById(id), esc = LabUI.esc, tx = s => typo(esc(s)), { sec, pick } = o;
let vue = null, muet = false;
const VUES = {
  net: { v: 'nlView', p: 'nlPick', b: '#nlBack', ic: 'net', n: 'Plan du réseau', ouvre: x => NetLab.openPme(H, x) },
  srv: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'server', n: 'SRV-DC1', ouvre: x => WinSrv.openPme(H, x || 'gui') },
  cli: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'pc', n: 'CLI-W11', ouvre: () => WinSrv.openPme(H, 'cli') },
  lin: { v: 'lxView', p: 'lxPick', b: '#lxBack', ic: 'linux', n: 'SRV-WEB', ouvre: () => LinuxUI.openPme(H) }
};

/* Une seule entreprise à la fois est branchée aux simulateurs : celle de la page où l'on agit */
const lie = () => { const p = o.P(); if (p && Pont.P !== p) Pont.lie(p); }; for (const t of ['pointerdown', 'keydown', 'focusin']) sec.addEventListener(t, lie, true);

/* ---------- Prêter un écran ---------- */
function porte(n, w) { if (w.moveBefore && n.isConnected) try { w.moveBefore(n, null); return; } catch (e) {} w.appendChild(n); }
const etiq = (V, t) => { const b = V.querySelector('.labnav .btn'); if (t) { b.dataset.t = b.innerHTML; b.innerHTML = svgI('left') + t; } else if (b.dataset.t) { b.innerHTML = b.dataset.t; delete b.dataset.t; } };
function rends() { if (!vue) return; const x = VUES[vue], V = el(x.v), L = el(x.p); vue = null; V.hidden = true; etiq(V); porte(V, L.parentNode); L.hidden = false; Volet.labo(); }
const H = { get P() { return o.P(); }, get seul() { return !!(o.seul && o.seul()); }, note: () => o.note(), fait: (m, c) => o.fait(m, c), brief: B => o.brief(B), navigateur, machine, retour() { rends(); if (!muet) o.revient(); } };
function quitte() { if (!vue) return; muet = true; try { document.querySelector(VUES[vue].b).click(); } finally { muet = false; } if (vue) rends(); }
function va(k, x) {
  lie(); const y = VUES[k], id = k !== 'net' && y.n;
  if (id && o.P().N.devs[id].off) { toast(`${id} est éteint. Ouvre le plan du réseau pour le rallumer.`); return; }
  /* SRV-DC1 et CLI-W11 partagent le même écran : seul l'onglet change */
  if (vue && el(VUES[vue].v) === el(y.v) && k !== 'net') { vue = k; y.ouvre(x); vise(); return; } if (vue === 'net' && k === 'net') { if (x) NetLab.act(x); return; }
  quitte(); const V = el(y.v); if (!V.hidden) document.querySelector(y.b).click();
  porte(V, sec); etiq(V, o.nom); vue = k; pick.hidden = true; y.ouvre(x); el(y.p).hidden = false; Volet.labo(); vise();
}
/* Au clavier, on reste où on était : le bouton de la machine ouverte, si rien d'autre n'a pris la main */
function vise() { const f = document.activeElement; if (f && f !== document.body && f.getClientRects().length) return; const b = [...sec.querySelectorAll(`.labview [data-va="${vue}"]`)].find(x => x.getClientRects().length); if (b) b.focus({ preventScroll: true }); }

/* ---------- Les boutons des machines : en court dans la colonne, en grand à l'accueil ---------- */
const allers = () => vue ? `<nav class="pm-va" aria-label="Machines">${Object.entries(VUES).map(([k, y]) => `<button class="chip" data-va="${k}" aria-pressed="${k === vue}">${svgI(y.ic)}${k === 'net' ? 'Plan' : y.n}</button>`).join('')}</nav>` : '';
const cartes = () => `<h3>Les machines</h3><div class="pm-mc">${Object.entries(VUES).map(([k, y]) => { const d = k !== 'net' && o.P().N.devs[y.n]; return `<button data-va="${k}">${svgI(y.ic)}<span><b>${esc(y.n)}</b><small>${tx(o.sous(k))}${d && d.off ? ' · éteint' : ''}</small></span>${svgI('right')}</button>`; }).join('')}</div>`;

/* ---------- Un appareil du plan qui est une vraie machine ---------- */
function machine(Z, d, courant) {
  const k = { srv: 'srv', cli: 'cli', lin: 'lin' }[d.hote], y = VUES[k], a = CiscoSim.n2ip;
  Z.innerHTML = `<div class="pm-mac"><h3>${svgI(y.ic)}${esc(d.id)}</h3><p>${tx(o.sous(k))}</p><dl><dt>Adresse</dt><dd>${d.ip == null ? 'aucune' : esc(a(d.ip))}</dd><dt>Câble</dt><dd>${d.off ? 'machine éteinte' : Pont.lien(d.hote) ? 'branché, voyant allumé' : 'pas de liaison, voyant éteint'}</dd></dl><div class="actions"><button class="btn primary" data-o${d.off ? ' disabled' : ''}>Ouvrir la machine</button><button class="btn" data-c>${d.off ? 'Allumer' : 'Éteindre'}</button></div><p class="empty">Ses réglages se font chez elle, pas sur le plan.</p></div>`;
  Z.querySelector('[data-o]').onclick = () => va(k); Z.querySelector('[data-c]').onclick = courant;
}

/* ---------- Un navigateur, sur un poste ---------- */
const adr = {}, PERMIS = /^(H[1-6]|P|UL|OL|LI|B|I|EM|STRONG|BR|HR|PRE|CODE|DIV|SPAN|CENTER|TABLE|TR|TD|TH|TBODY|THEAD)$/;
/* La page vient de fichiers que l'élève peut modifier : on ne garde que du texte et des balises simples, sans attribut */
function sain(h) { const f = n => n.nodeType === 3 ? esc(n.data) : n.nodeType !== 1 || /^(SCRIPT|STYLE|TITLE|HEAD)$/.test(n.tagName) ? '' : (x => PERMIS.test(n.tagName) ? `<${n.tagName}>${x}${/^(BR|HR)$/.test(n.tagName) ? '' : `</${n.tagName}>`}` : x)([...n.childNodes].map(f).join('')); return f(new DOMParser().parseFromString(h, 'text/html').body); }
function navigateur(B, h) {
  const u = adr[h] || 'http://intranet.tssr.lan'; B.innerHTML = `<form class="pm-nav"><input type="text" value="${esc(u)}" aria-label="Adresse de la page" spellcheck="false" autocomplete="off"><button class="btn mini">Ouvrir</button></form><div class="pm-web" role="status"><p class="empty">Ouvre une page pour voir ce que voit l'utilisateur.</p></div>`;
  B.querySelector('form').onsubmit = e => { e.preventDefault(); const v = B.querySelector('input').value.trim(); adr[h] = v; const r = Pont.web(h, v), Z = B.querySelector('.pm-web'); o.fait(PME.HOTES[h] ? h : Object.keys(PME.HOTES).find(k => PME.HOTES[k] === h) || h, 'navigateur ' + v);
    if (r.k === 'page') Z.innerHTML = `<div class="pm-page">${sain(r.b)}</div>`; else { const [a, c] = Tickets.vu(r); Z.innerHTML = `<div class="pm-ko">${svgI('alert')}<b>Cette page ne s'ouvre pas</b><p>${tx(a)}</p>${c ? `<code>${c}</code>` : ''}</div>`; } };
}
/* La machine ouverte à l'écran montre ce qui a changé ailleurs */
const maj = () => { if (vue === 'net') NetLab.maj(); else if (vue === 'cli' || vue === 'srv') WinSrv.maj(); };
return { va, quitte, allers, cartes, maj, get vue() { return vue; } };
};

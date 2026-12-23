/* L'écran de vim dans le terminal Linux. Tout le comportement est dans 1i-linux-vim.js : ici, on dessine et on transmet les touches.
   Vim.monte(boîte du terminal, repond) : même contrat que Nano.monte (3-linux-nano.js).
   Les lettres passent par un champ invisible : les accents et les touches mortes (^, ¨) du clavier français marchent comme ailleurs.
   Ctrl+W ferme l'onglet du navigateur et ne se rattrape pas : vim ne le reçoit pas. */
window.Vim = (() => {
  const M = LinuxSim.vim, NOMS = { Escape: 'Esc', Enter: 'CR', Backspace: 'BS', Delete: 'Del', Tab: 'Tab', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Insert: 'Insert' };
  const AIDE = { n: [['i', 'écrire'], ['dd', 'couper la ligne'], ['u', 'annuler'], ['/mot', 'chercher'], [':wq', 'enregistrer et quitter'], [':q!', 'quitter sans enregistrer']], i: [['Échap', 'revenir au mode normal, pour enregistrer ou quitter']], v: [['d', 'couper'], ['y', 'copier'], ['Échap', 'revenir au mode normal']], ':': [['Entrée', 'lancer la commande'], ['Échap', 'abandonner']], '/': [['Entrée', 'chercher'], ['n', 'ensuite, le suivant']],
    E37: [[':wq', 'enregistrer et quitter'], [':q!', 'quitter en perdant les modifications']], E45: [[':q!', 'quitter, puis rouvrir avec sudo vim : ce fichier ne t\'appartient pas']], E212: [[':q!', 'quitter : tu n\'as pas le droit d\'écrire ici, ou le dossier n\'existe pas']], E32: [[':w nom', 'donner un nom au fichier']], E492: [['Échap', 'vérifie la commande : :w enregistre, :q quitte']] };
  const MODE = { i: '-- INSERTION --', R: '-- REMPLACEMENT --', v: '-- VISUEL --', V: '-- VISUEL LIGNE --' };
  function monte(boite, repond) {
    const z = document.createElement('div'); z.className = 'vim'; z.hidden = true; z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Éditeur vim');
    z.innerHTML = '<div class="vim-t"></div><div class="vim-s"><span role="status"></span><b></b><i></i></div><p class="vim-a"></p><textarea class="vim-k" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Touches envoyées à vim. Échap puis :q! pour quitter"></textarea>'; boite.append(z);
    const [t, s, a, k] = z.children, [dit, touches, regle] = s.children; let v = null, haut = 0, compose = false;
    const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const dessine = () => {
      const L = v.L, cmd = ':/?'.includes(v.m), H = Math.max(3, Math.floor(t.clientHeight / haut0()) || 24), marge = Math.min(5, Math.floor((H - 1) / 2)); v.H = H; if (v.y < haut + marge) haut = Math.max(0, v.y - marge); if (v.y > haut + H - 1 - marge) haut = Math.max(0, Math.min(v.y - H + 1 + marge, L.length - H)); const vis = /[vV]/.test(v.m); let A = { y: v.vy, x: v.vx }, B = { y: v.y, x: v.x }; if (B.y < A.y || B.y === A.y && B.x < A.x) [A, B] = [B, A];
      const D = []; for (let y = haut; y < Math.min(L.length, haut + H); y++) { const d = el('div'), l = L[y]; d.dataset.y = y; if (v.no) d.append(el('i', '', String(y + 1).padStart(3) + ' ')); const cl = x => (y === v.y && x === v.x ? 'vim-c' : vis && y >= A.y && y <= B.y && (v.m === 'V' || (y > A.y || x >= A.x) && (y < B.y || x <= B.x)) ? 'vim-v' : ''); let x = 0; while (x < l.length || x === l.length && (cl(x) || !x)) { const c = cl(x); let e = x + 1; if (c !== 'vim-c') while (e < l.length && cl(e) === c) e++; const T = x >= l.length ? ' ' : c === 'vim-c' && l[x] === '\t' ? ' \t' : l.slice(x, e); d.append(c ? el('span', c, T) : T); x = e; } D.push(d); }
      for (let i = D.length; i < H; i++) D.push(el('div', 'vim-n', '~')); t.replaceChildren(...D); z.classList.toggle('ins', v.m === 'i' || v.m === 'R');
      dit.className = v.er ? 'er' : ''; if (cmd) { dit.replaceChildren(v.m + v.ligne.slice(0, v.pl), el('span', 'vim-c', v.ligne[v.pl] || ' '), v.ligne.slice(v.pl + 1)); } else dit.textContent = MODE[v.m] || v.msg; touches.textContent = cmd ? '' : v.at; const p = L.length <= H ? 'Tout' : !haut ? 'Haut' : haut + H >= L.length ? 'Bas' : Math.floor(haut * 100 / (L.length - H)) + '%'; regle.textContent = cmd ? '' : `${v.y + 1},${L[v.y].length ? v.x + 1 : '0-1'}   ${p}`;
      const Q = AIDE[v.er] || AIDE[v.m === 'V' ? 'v' : v.m === 'R' ? 'i' : v.m === '?' ? '/' : v.m]; a.replaceChildren('Aide de l\'appli : ', ...Q.flatMap(([c, x], i) => [i ? ' · ' : '', el('kbd', '', c), ' ' + x]));
    };
    let hl = 0; const haut0 = () => hl || (hl = parseFloat(getComputedStyle(t).lineHeight) || 20);
    const verrou = o => { try { const c = navigator.keyboard; if (o) c && c.lock && c.lock(['Escape']).catch(() => {}); else c && c.unlock && c.unlock(); } catch (e) { } };   /* en plein écran, Échap va à vim au lieu de quitter le plein écran */
    const ferme = () => { v = null; z.hidden = true; boite.classList.remove('en-vim'); t.replaceChildren(); k.value = ''; verrou(false); };
    const envoie = c => { if (!v) return; const w = v; M.touche(w, c); if (w !== v) return; if (w.fini) { repond({ quitte: true }); return; } dessine(); };
    z.addEventListener('keydown', e => {
      if (!v || e.isComposing || compose) return; const ctrl = e.ctrlKey && !e.altKey && !e.metaKey, c = e.key; if (c === 'F1') return; e.stopPropagation(); if (NOMS[c] && !ctrl && !e.altKey) { e.preventDefault(); envoie(`<${NOMS[c]}>`); return; }
      if (ctrl && c === '[') { e.preventDefault(); envoie('<Esc>'); return; } if (ctrl && /^[a-z]$/.test(c) && !e.shiftKey && c !== 'v') { e.preventDefault(); if (c !== 'w') envoie(`<C-${c}>`); }
    });
    const vide = () => { const x = k.value; k.value = ''; for (const c of x) { if (!v) return; envoie(c === '\n' ? '<CR>' : c); } };
    k.addEventListener('compositionstart', () => { compose = true; }); k.addEventListener('compositionend', () => { compose = false; vide(); }); k.addEventListener('input', e => { if (!e.isComposing && !compose) vide(); });
    /* Un texte collé s'écrit tel quel, sans être pris pour des commandes, comme dans un vrai terminal */
    z.addEventListener('paste', e => { e.stopPropagation(); e.preventDefault(); if (!v) return; const x = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'); if (!x) return; const n = v.m === 'n'; if (n) M.touche(v, 'i'); if (v.m !== 'v' && v.m !== 'V') for (const c of x) M.touche(v, c === '\n' ? '<CR>' : c === '\t' ? '<Tab>' : c); if (n) M.touche(v, '<Esc>'); dessine(); });
    z.addEventListener('contextmenu', e => e.stopPropagation());
    z.addEventListener('mousedown', e => { if (!v) return; e.preventDefault(); k.focus(); const l = e.target.closest('[data-y]'); if (!l || !/[niR]/.test(v.m) || e.button) return; const d = t.ownerDocument, r = d.caretRangeFromPoint && d.caretRangeFromPoint(e.clientX, e.clientY); let x = 0; if (r && l.contains(r.startContainer)) { const w = d.createTreeWalker(l, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { if (n.parentNode.localName === 'i') continue; if (n === r.startContainer) { x += r.startOffset; break; } x += n.length; } } v.y = +l.dataset.y; v.x = Math.max(0, Math.min(x, v.L[v.y].length - (v.m === 'n' ? 1 : 0))); v.w = v.x; dessine(); });
    k.addEventListener('focus', () => v && dessine()); addEventListener('resize', () => { hl = 0; if (v && !z.hidden) dessine(); }); addEventListener('beforeunload', e => { if (v && M.modifie(v)) e.preventDefault(); });
    const enregistre = (ecrit, vers, force) => { const r = repond({ ecrit, vers, force }); return r ? { er: r.er, neuf: r.neuf } : { er: '' }; };
    return { get ouvert() { return !!v; }, modifie: () => !!v && M.modifie(v), ferme, focus: () => k.focus(), ouvre(e) { v = M.neuf(Object.assign({ nom: e.nom, d: e.d }, e.vim), enregistre); haut = 0; hl = 0; z.hidden = false; boite.classList.add('en-vim'); verrou(true); dessine(); k.focus(); } };
  }
  return { monte };
})();

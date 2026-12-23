/* L'écran de nano dans le terminal Linux : mêmes touches que le vrai (nano 7.2). Le moteur fournit le texte et enregistre (1d-linux-comptes.js, « nano »).
   Nano.monte(boîte du terminal, repond) : repond({ ecrit, vers }) enregistre et rend le nouvel état ; repond({ quitte: true }) rend la main au shell.
   Ctrl+W ferme l'onglet du navigateur et ne se rattrape pas : la recherche est aussi sur F6, comme dans le vrai nano, et quitter la page avec un texte modifié demande confirmation. */
window.Nano = (() => {
  const TOUCHES = [['o', 'Ctrl+O', 'Enregistrer'], ['x', 'Ctrl+X', 'Quitter'], ['w', 'F6', 'Chercher'], ['k', 'Ctrl+K', 'Couper la ligne'], ['u', 'Ctrl+U', 'Coller'], ['c', 'Ctrl+C', 'Position']];
  const CHOIX = { on: [['oui', 'O', 'Oui'], ['non', 'N', 'Non'], ['annule', 'Ctrl+C', 'Annuler']], nom: [['ok', 'Entrée', 'Enregistrer'], ['annule', 'Ctrl+C', 'Annuler']], cherche: [['ok', 'Entrée', 'Chercher'], ['annule', 'Ctrl+C', 'Annuler']] };
  function monte(boite, repond) {
    const z = document.createElement('div'); z.className = 'nano'; z.hidden = true; z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Éditeur nano');
    z.innerHTML = '<div class="nano-h"><span>GNU nano 7.2</span><b></b><i></i></div><textarea class="nano-t" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Texte du fichier. Ctrl+X pour quitter"></textarea><div class="nano-s"><span role="status"></span><input type="text" hidden autocomplete="off" spellcheck="false"></div><div class="nano-k"></div>';
    boite.append(z); const [h, t, s, k] = z.children, nom = h.children[1], etat = h.children[2], dit = s.children[0], q = s.children[1];
    let E = null, base = '', mode = null, suite = false, tampon = '', enchaine = false, motif = '';
    const modifie = () => !!E && t.value !== base, titre = () => { nom.textContent = E.nom || 'Nouveau fichier'; etat.textContent = modifie() ? 'Modifié' : ''; }, msg = x => { dit.textContent = x ? `[ ${x} ]` : ''; };
    const boutons = L => k.replaceChildren(...L.map(([a, c, x]) => { const b = document.createElement('button'), d = document.createElement('kbd'); b.type = 'button'; d.textContent = c; b.append(d, ' ' + x); b.onmousedown = e => e.preventDefault(); b.onclick = () => fait(a); return b; }));
    const demande = (m, x, v) => { mode = m; msg(''); dit.textContent = x; q.hidden = false; q.value = v || ''; q.setAttribute('aria-label', x); q.classList.toggle('nano-1', m === 'on'); boutons(CHOIX[m]); q.focus(); q.select(); }, rend = () => { mode = null; suite = false; q.hidden = true; boutons(TOUCHES); t.focus(); };
    const ferme = () => { E = null; mode = null; z.hidden = true; boite.classList.remove('en-nano'); t.value = base = ''; };
    const ecrit = vers => { const fin = suite, r = repond({ ecrit: t.value, vers }); rend(); if (!r) return; E = r; if (r.ok) base = t.value; titre(); msg(r.msg); if (fin && r.ok) repond({ quitte: true }); };
    const ligne = () => { const v = t.value, p = t.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1, b = v.indexOf('\n', p); return [a, b < 0 ? v.length : b + 1]; };
    /* insertText garde l'annulation (Ctrl+Z) du champ */
    const remplace = (a, b, x) => { t.focus(); t.setSelectionRange(a, b); const d = t.ownerDocument; if (!(x ? d.execCommand('insertText', false, x) : a === b || d.execCommand('delete'))) t.setRangeText(x, a, b, 'end'); titre(); };
    const montre = (a, b) => { t.focus(); t.setSelectionRange(a, b); const n = t.value.slice(0, a).split('\n').length, H = parseFloat(getComputedStyle(t).lineHeight) || 20; if ((n - 1) * H < t.scrollTop || n * H > t.scrollTop + t.clientHeight) t.scrollTop = (n - 4) * H; };
    function fait(a) {
      if (!E) return; if (a !== 'k') enchaine = false;
      if (a === 'o') demande('nom', 'Nom du fichier à écrire : ', E.nom);
      else if (a === 's') E.nom ? ecrit(E.nom) : fait('o');
      else if (a === 'x') { if (modifie()) { suite = true; demande('on', "Enregistrer l'espace modifié ? ", ''); } else repond({ quitte: true }); }
      else if (a === 'w') demande('cherche', 'Recherche : ', motif);
      else if (a === 'k') { const [x, y] = ligne(); if (x === y) return msg('Rien à couper'); tampon = (enchaine ? tampon : '') + t.value.slice(x, y); enchaine = true; remplace(x, y, ''); msg(''); }
      else if (a === 'u') { if (!tampon) return msg('Rien à coller : coupe d\'abord une ligne avec Ctrl+K'); const p = t.selectionStart; remplace(p, t.selectionEnd, tampon); msg(''); }
      else if (a === 'c') { const L = t.value.slice(0, t.selectionStart).split('\n'), n = t.value.split('\n').length; msg(`ligne ${L.length} sur ${n}, colonne ${L[L.length - 1].length + 1}`); t.focus(); }
      else if (a === 'annule') { rend(); msg('Annulé'); }
      else if (a === 'oui') { const f = suite; demande('nom', 'Nom du fichier à écrire : ', E.nom); suite = f; }
      else if (a === 'non') repond({ quitte: true });
      else if (a === 'ok' && mode === 'nom') { if (!q.value.trim()) return; ecrit(q.value.trim()); }
      else if (a === 'ok') { motif = q.value || motif; rend(); if (!motif) return; const v = t.value.toLowerCase(), m = motif.toLowerCase(); let i = v.indexOf(m, t.selectionEnd), tour = false; if (i < 0) { i = v.indexOf(m); tour = true; } if (i < 0) msg(`« ${motif} » non trouvé`); else { montre(i, i + m.length); msg(tour ? 'La recherche est repartie du début' : ''); } }
    }
    z.addEventListener('keydown', e => {
      if (e.isComposing) return; const c = e.key.toLowerCase(), ctrl = e.ctrlKey && !e.altKey && !e.metaKey, F = { f2: 'x', f3: 'o', f6: 'w', f9: 'k', f10: 'u' }[c], va = a => { e.preventDefault(); e.stopPropagation(); if (a) fait(a); };
      if (mode) { if (c === 'escape' || ctrl && c === 'c') return va('annule'); if (mode === 'on') { if (c === 'tab') return; return va(c === 'o' || c === 'y' ? 'oui' : c === 'n' ? 'non' : ''); } if (c === 'enter' && e.target === q) return va('ok'); e.stopPropagation(); return; }
      if (F) return va(F); if (e.altKey && c === 'u') { va(); t.ownerDocument.execCommand('undo'); return; }
      if (ctrl && !e.shiftKey && 'osxwku'.includes(c) && c.length === 1) return va(c); if (ctrl && c === 'c' && t.selectionStart === t.selectionEnd) return va('c'); if (ctrl && (c === 'r' || c === 'd' || c === 'l')) return va();
      if (c === 'tab' && !e.shiftKey && e.target === t) { va(); remplace(t.selectionStart, t.selectionEnd, '\t'); return; }
      if (c !== 'f1') e.stopPropagation(); if (!ctrl && c.length === 1 || /^arrow/.test(c)) enchaine = false; });
    t.addEventListener('input', () => { titre(); msg(''); });
    z.addEventListener('contextmenu', e => e.stopPropagation()); z.addEventListener('paste', e => e.stopPropagation());
    addEventListener('beforeunload', e => { if (modifie()) e.preventDefault(); });
    return { get ouvert() { return !!E; }, modifie, ferme, focus: () => (mode ? q : t).focus(),
      ouvre(e) { E = e; base = t.value = e.d; z.hidden = false; boite.classList.add('en-nano'); titre(); rend(); msg(e.msg); const L = e.d.split('\n'), p = e.l ? L.slice(0, e.l - 1).join('\n').length + (e.l > 1 ? 1 : 0) : 0; montre(Math.min(p, e.d.length), Math.min(p, e.d.length)); } };
  }
  return { monte };
})();

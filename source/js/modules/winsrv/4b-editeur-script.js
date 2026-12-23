/* ---------- Éditeur de script, au-dessus de la console (une version simple de l'ISE) ----------
   EdPs.monte(boite, { lit(chemin), ecrit(chemin, texte), lance(chemin), change(brouillon), sortie() }).
   Enregistre en UTF-8 avec BOM, comme l'ISE : sans cette marque, PowerShell 5.1 abîme les accents d'un script. */
const EdPs = (() => {
  function monte(boite, X) {
    const d = boite.ownerDocument.createElement('div'); d.className = 'ws-ed'; d.hidden = true; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Éditeur de script');
    d.innerHTML = '<div class="ws-eh"><b></b><span></span><button type="button" class="tb" data-a="s" title="Enregistrer (Ctrl+S)">Enregistrer</button><button type="button" class="tb" data-a="r" title="Enregistrer et exécuter (F5)">Exécuter</button><button type="button" class="tb" data-a="x" title="Fermer l\'éditeur">Fermer</button></div><div class="ws-ez"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea></div><div class="ws-es"><span></span><span>Ctrl+S enregistre, F5 exécute, Échap revient à la console</span></div>';
    boite.prepend(d);
    const z = d.querySelector('textarea'), num = d.querySelector('pre'), nom = d.querySelector('b'), etat = d.querySelector('.ws-eh span'), pos = d.querySelector('.ws-es span'), but = a => d.querySelector(`[data-a=${a}]`); let chemin = '', garde = '', nl = 0, arme = false;
    z.placeholder = 'Écris ton script ici.\nPour ouvrir un autre fichier, tape dans la console : notepad C:\\Scripts\\nom.ps1';
    const modif = () => z.value !== garde;
    function maj() { const n = z.value.split('\n').length; if (n !== nl) { nl = n; num.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); } etat.textContent = modif() ? 'modifié' : 'enregistré'; d.classList.toggle('modif', modif()); if (arme) { arme = false; but('x').textContent = 'Fermer'; } place(); }
    function place() { const t = z.value.slice(0, z.selectionStart), l = t.split('\n'); pos.textContent = `Ligne ${l.length}, colonne ${l[l.length - 1].length + 1}`; }
    const insere = t => { if (!z.ownerDocument.execCommand('insertText', false, t)) { z.setRangeText(t, z.selectionStart, z.selectionEnd, 'end'); z.dispatchEvent(new Event('input')); } };
    const ed = { get ouvert() { return !d.hidden; }, get chemin() { return chemin; }, modif, focus: () => z.focus({ preventScroll: true }),
      ouvre(p, t, brouillon) { chemin = p; garde = t; z.value = brouillon == null ? t : brouillon; nom.textContent = p.split('\\').pop(); nom.title = p; z.setAttribute('aria-label', 'Texte de ' + p); but('r').hidden = !/\.ps1$/i.test(p); d.hidden = false; z.scrollTop = 0; z.selectionStart = z.selectionEnd = 0; maj(); },
      /* le fichier a changé ailleurs (console, « Annuler ») : on le relit, sauf si un texte est en cours */
      relit() { if (d.hidden) return; const t = X.lit(chemin); if (t === garde) return; const m = modif(); garde = t == null ? '' : t; if (!m) z.value = garde; maj(); },
      ferme() { d.hidden = true; X.change(null); } };
    function enregistre() { if (X.ecrit(chemin, z.value) === false) return false; garde = z.value; X.change(null); maj(); return true; }
    const quitte = () => { if (modif() && !arme) { arme = true; but('x').textContent = 'Fermer sans enregistrer'; return; } arme = false; but('x').textContent = 'Fermer'; ed.ferme(); X.sortie(); };
    but('s').onclick = () => { enregistre(); ed.focus(); }; but('r').onclick = () => { if (enregistre()) X.lance(chemin); }; but('x').onclick = quitte;
    z.oninput = () => { maj(); X.change(modif() ? { p: chemin, t: z.value } : null); }; z.onscroll = () => { num.scrollTop = z.scrollTop; }; z.onkeyup = z.onclick = place;
    d.onkeydown = e => { const k = e.key;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && k.toLowerCase() === 's') { e.preventDefault(); enregistre(); } else if (k === 'F5') { e.preventDefault(); if (!but('r').hidden && enregistre()) X.lance(chemin); } else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); X.sortie(); } else if (e.target !== z) return;
      else if (k === 'Tab') { e.preventDefault(); const a = z.selectionStart, b = z.selectionEnd, v = z.value, l = v.lastIndexOf('\n', a - 1) + 1;
        if (!e.shiftKey && a === b) return insere('    '); const bloc = v.slice(l, b), n = e.shiftKey ? bloc.replace(/^ {1,4}/gm, '') : bloc.replace(/^/gm, '    '); if (n === bloc) return; z.selectionStart = l; z.selectionEnd = b; insere(n); if (a !== b) { z.selectionStart = l; z.selectionEnd = l + n.length; } place(); }
      else if (k === 'Enter' && !e.ctrlKey && !e.isComposing) { const a = z.selectionStart, v = z.value, l = v.lastIndexOf('\n', a - 1) + 1, i = /^ */.exec(v.slice(l, a))[0], o = /[{(]\s*$/.test(v.slice(l, a)); if (i || o) { e.preventDefault(); insere('\n' + i + (o ? '    ' : '')); } }
      else if (k === '}') { const a = z.selectionStart, v = z.value, l = v.lastIndexOf('\n', a - 1) + 1; if (a === z.selectionEnd && /^ {4,}$/.test(v.slice(l, a))) { e.preventDefault(); z.selectionStart = a - 4; insere('}'); } } };
    return ed;
  }
  return { monte };
})();

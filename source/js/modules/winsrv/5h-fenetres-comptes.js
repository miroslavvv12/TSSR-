/* =====================================================================
   Fenêtres : l'assistant Délégation de contrôle, l'onglet Sécurité d'une OU, et « Utilisateurs et ordinateurs Active Directory » ouvert depuis le poste, avec les droits de la personne connectée.
   Les fenêtres sont redessinées. Tout passe par WsDel et WsAD.op, comme PowerShell.
   ===================================================================== */
const WsFco = (() => {
const D = WsAD, W = WsDel, R = WsDr, { AdErr } = D;
function monte(p) {
  const { q, qa, esc, F, Cb, Pw, val } = p, A = p.A, S = { ou: 0, sel: 0 };
  const dn = o => `"${D.dn(A(), o)}"`, nomQ = i => R.nomP(A(), i), cond = { pw: 'CA;Reset Password;user', must: 'RPWP;pwdLastSet;user', user: 'GA;;user', grp: 'RPWP;member;group' };

  /* ---------- Assistant : à qui, puis quoi ---------- */
  function delegue(o, choisir) { if (p.ro()) return; let L = [], T = new Set();
    const liste = () => `<div class="ws-mem">${L.map(x => `<label><span>${esc(x.n)}</span><small>${esc(nomQ(x.i))}</small></label>`).join('') || '<p class="empty">Aucun.</p>'}</div>`;
    const qui = () => p.dlg({ t: 'Assistant Délégation de contrôle', big: 1, btn: [['Suivant >', 'ok', 1], ['Annuler', 'no']], html: () => `<p class="ws-in0">Délégation sur : ${esc(D.canon(A(), o))}</p><p><b>Utilisateurs ou groupes</b></p><p>À qui veux-tu donner des droits sur cette unité d'organisation ?</p>${liste()}<div class="ws-ma"><button type="button" class="btn" data-x="aj">Ajouter…</button><button type="button" class="btn" data-x="ot"${L.length ? '' : ' disabled'}>Supprimer</button></div>`,
      wire(f) { q('[data-x=aj]', f).onclick = () => choisir('Sélectionnez des utilisateurs ou des groupes', ['group', 'user'], N => { for (const x of N) if (!L.includes(x)) L.push(x); p.vue(); }); q('[data-x=ot]', f).onclick = () => { L.pop(); p.vue(); }; },
      ok() { if (!L.length) throw new AdErr('Aucun groupe n\'est choisi', 'Clique sur Ajouter. De préférence un groupe, pas une personne.'); p.pop(); quoi(); } });
    const quoi = () => p.dlg({ t: 'Assistant Délégation de contrôle', big: 1, btn: [['< Précédent', 'prev'], ['Suivant >', 'ok', 1], ['Annuler', 'no']], html: () => `<p><b>Tâches à déléguer</b></p><p>Déléguer les tâches courantes suivantes :</p>${W.TACHES.map(t => Cb(t.n, t.id, T.has(t.id))).join('')}<p class="ws-in0">Un vrai assistant en propose d'autres, et permet de créer une tâche personnalisée.</p>`,
      prev() { p.pop(); qui(); }, ok(f) { T = new Set(W.TACHES.filter(t => val(f, t.id)).map(t => t.id)); if (!T.size) throw new AdErr('Aucune tâche n\'est cochée', 'Coche seulement ce dont ce groupe a besoin.'); p.pop(); fin(); } });
    const fin = () => p.dlg({ t: 'Assistant Délégation de contrôle', big: 1, btn: [['< Précédent', 'prev'], ['Terminer', 'ok', 1], ['Annuler', 'no']], html: () => `<p>Droits qui vont être posés sur ${esc(D.canon(A(), o))} :</p><pre class="ws-sum">${esc(L.map(x => nomQ(x.i)).join('\n'))}\n\n${esc(W.TACHES.filter(t => T.has(t.id)).map(t => '- ' + t.n).join('\n'))}</pre><p class="ws-in0">Pour les relire ou les retirer plus tard : Affichage → Fonctionnalités avancées, puis Propriétés de l'OU → Sécurité.</p>`,
      prev() { p.pop(); quoi(); }, ok() { const K = W.TACHES.filter(t => T.has(t.id)).flatMap(t => t.k); for (const x of L) W.op.donne(A(), o, x.i, K); p.vide(); p.did(`dsacls ${dn(o)} /I:S /G ${L.flatMap(x => K.map(k => `"${nomQ(x.i)}:${cond[k]}"`)).join(' ')}`); } });
    qui(); }

  /* ---------- Onglet Sécurité ---------- */
  const securite = o => { const L = W.lignes(A(), o); return `<p>Droits délégués qui s'appliquent ici :</p><div class="ws-tw"><table class="ws-gr ws-ace"><thead><tr><th>Principal</th><th>Accès</th><th>Posé sur</th><th></th></tr></thead><tbody>${L.map(x => `<tr><td>${esc(nomQ(x.q))}</td><td>${esc(W.NOMS[x.k])}</td><td>${esc(x.c.c === 'dom' ? D.DOM : x.c.n)}</td><td>${x.c === o ? `<button type="button" class="btn" data-dl="${x.q}:${x.k}" aria-label="Supprimer : ${esc(nomQ(x.q))}, ${esc(W.NOMS[x.k])}">Supprimer</button>` : 'hérité'}</td></tr>`).join('') || '<tr><td colspan="4">Aucune délégation.</td></tr>'}</tbody></table></div><p class="ws-in0">Un vrai serveur liste aussi les droits d'origine, dont ceux des administrateurs.</p>`; };
  const cableSec = (f, o) => qa('[data-dl]', f).forEach(b => { b.onclick = () => { const [i, k] = b.dataset.dl.split(':'); W.op.retire(A(), o, +i, k); p.did(''); }; });

  /* ---------- Sur le poste, avec les droits de la personne connectée ---------- */
  const zones = () => { const a = A(), L = []; (function go(o, d) { for (const x of D.kids(a, o.i).filter(D.isBox).sort((m, n) => m.n.localeCompare(n.n, 'fr'))) if (x.c === 'ou' || x.i === 5) { L.push([x, d]); go(x, d + 1); } })(a.o[1], 0); return L; };
  function adu() { const a = A(), Z = zones(); if (!Z.some(([x]) => x.i === S.ou)) S.ou = (Z[0] || [{ i: 0 }])[0].i; const U = D.kids(a, S.ou).filter(o => o.c === 'user').sort((x, y) => x.n.localeCompare(y.n, 'fr'));
    return `<div class="ws-desk"><p>Utilisateurs et ordinateurs Active Directory, lancé par cette personne : tout le monde peut lire l'annuaire, pas le modifier.</p><label class="ws-f"><span>Unité d'organisation :</span><select id="fcOu">${Z.map(([x, d]) => `<option value="${x.i}"${x.i === S.ou ? ' selected' : ''}>${'\u00a0\u00a0'.repeat(d)}${esc(x.n)}</option>`).join('')}</select></label><div class="ws-tw"><table class="ws-gr ws-ace"><thead><tr><th>Nom</th><th>Compte</th><th>État</th><th></th></tr></thead><tbody>${U.map(o => `<tr><td>${esc(o.n)}</td><td>${esc(o.sam)}</td><td>${o.lock ? 'Verrouillé' : o.en ? 'Actif' : 'Désactivé'}</td><td><button class="btn" data-mp="${o.i}" aria-label="Réinitialiser le mot de passe de ${esc(o.n)}">Réinitialiser le mot de passe…</button></td></tr>`).join('') || '<tr><td colspan="4">Aucun utilisateur ici.</td></tr>'}</tbody></table></div>${p.say() ? `<p class="ws-dit" role="status">${p.say()}</p>` : ''}</div>`; }
  function cableAdu(c) { const s = q('#fcOu', c); if (!s) return; s.onchange = () => { S.ou = +s.value; p.vue(); };
    qa('[data-mp]', c).forEach(b => { b.onclick = () => { const o = A().o[b.dataset.mp]; p.dlg({ t: 'Réinitialiser le mot de passe', html: () => `<p>${esc(o.n)}</p>` + Pw('Nouveau mot de passe :', 'p') + Pw('Confirmer le mot de passe :', 'p2') + Cb('L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session', 'must', !o.never, o.never ? 'disabled' : ''),
      ok(f) { const x = f.elements.p.value, Z = R.session(A()); if (x !== f.elements.p2.value) throw new AdErr('Les mots de passe ne correspondent pas', 'Tape deux fois le même mot de passe.'); D.op.pw(Z, o, x); const m = val(f, 'must'); if (!!m !== !!o.must) D.op.must(Z, o, m); p.vide(); p.did(`Set-ADAccountPassword ${o.sam} -Reset -NewPassword (Read-Host -AsSecureString "Mot de passe")${m ? `; Set-ADUser ${o.sam} -ChangePasswordAtLogon $true` : ''}`); p.box(`Le mot de passe de ${o.n} a été modifié.`, '', null, null, 'Services de domaine Active Directory'); } }); }; }); }

  return { delegue, securite, cableSec, adu, cableAdu };
}
return { monte };
})();

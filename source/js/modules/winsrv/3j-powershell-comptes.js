/* =====================================================================
   PowerShell simulé : les outils d'annuaire lancés depuis le poste (RSAT), et dsacls (droits posés sur une OU).
   Syntaxe de dsacls : learn.microsoft.com, « Dsacls », et KB 296999 pour les droits « Reset Password » et pwdLastSet (lues le 28/12/2026).
   Un serveur en français peut attendre le nom français du droit : non vérifié, les deux noms sont donc acceptés.
   ===================================================================== */
(() => {
const D = WsAD, { lc, AdErr } = D, N = WsNet, R = WsDr, W = WsDel, { def, HELP, C } = WsSh, { str } = WsVal;
const nat = (n, f, x) => { def(n, '', f, Object.assign({ nat: 1 }, x)); def(n + '.exe', '', f, Object.assign({ nat: 1 }, x)); }, sortie = (c, k) => c.sh.g.v.set('lastexitcode', { n: 'LASTEXITCODE', v: k });

/* ---------- Sur le poste ---------- */
const abs0 = WsSh.absente; WsSh.absente = (c, A) => N.surPoste(A) && N.net(A).cli.rsat && (c.ad || c.dsa) ? '' : abs0(c, A);
/* ce qu'une personne non administratrice peut tenter ; le reste est refusé d'emblée. WsAD.op vérifie ensuite chaque droit. */
const TENTE = /^(set-adaccountpassword|unlock-adaccount|enable-adaccount|disable-adaccount|new-aduser|remove-aduser|set-aduser|add-adgroupmember|remove-adgroupmember)$/i, SEUL = ['Identity', 'ChangePasswordAtLogon', 'PassThru', 'Server', 'Credential', 'AuthType'];
for (const c0 of Object.values(C)) { if (!c0.ad) continue; const run = c0.run, lit = /^(Get|Search)-/.test(c0.n);
  c0.run = function (a, c) { const A = c.A; if (!N.surPoste(A)) return run.call(this, a, c); const q = W.acteur(A);
    if (q == null) throw new AdErr('Impossible de trouver un serveur par défaut avec les services Web Active Directory en cours d’exécution', `Cette console est celle du compte local ${N.net(A).cli.nom}\\admin, que le domaine ne connaît pas. Ouvre une session du domaine sur l'écran du poste, puis utilise l'onglet à son nom.`);
    if (lit) return run.call(this, a, c); const J = W.groupes(A);
    if (!W.maitre(J)) { const o = lc(c0.n) === 'set-aduser' ? D.bySam(A, str(a.Identity), 'user') : null; if (!TENTE.test(c0.n) || o && c0.P.some(x => a[x.n] != null && !SEUL.includes(x.n)) && !W.peut(A, J, 'user', o)) throw new AdErr(W.INS, `${N.vrai(A).o[q].sam} n'est pas administrateur du domaine, et aucune délégation ne lui donne ce droit ici.`); return run.call(this, a, c); }
    /* un administrateur du domaine : il agit sur l'annuaire lui-même, et le journal garde son nom */
    const c2 = Object.create(c, { A: { value: N.vrai(A) } }), ctx = WsEx.ctx, av = ctx.q, r0 = (ctx.q = q, (() => { try { return run.call(this, a, c2); } finally { ctx.q = av; } })());
    return r0 && typeof r0.next === 'function' ? (function* () { let v, x; for (;;) { ctx.q = q; try { x = r0.next(v); } finally { ctx.q = av; } if (x.done) return x.value; v = yield x.value; } })() : r0; }; }

/* ---------- dsacls ---------- */
const PLAT = t => D.noAcc(String(t)).replace(/[’']/g, '\''), DROITS = { 'reset password': 'pw', 'reinitialiser le mot de passe': 'pw' }, PROPS = { pwdlastset: 'must', lockouttime: 'unlock', member: 'grp' };
/* TSSR\groupe:droits;objet ou propriété;type d'objet */
function ligne(A, t) { const m = /^(.+?):([^:]*)$/.exec(t); if (!m) return { non: `« ${t} » n'est pas une autorisation : écris TSSR\\groupe:droits;propriété;type.` }; const q = R.cherche(A, m[1]); if (q == null) return { nom: m[1] };
  const [p, x = '', ty = ''] = m[2].split(';').map(s => s.trim()), P = p.toUpperCase().match(/../g) || [], k = PLAT(x);
  if (ty && !/^(user|group|utilisateur|groupe)$/i.test(ty)) return { non: `Le type d'objet « ${ty} » n'est pas simulé : user ou group.` };
  if (P.includes('CA') && DROITS[k]) return { q, K: ['pw'] }; if (P.includes('CA') && !x) return { non: '« CA » sans nom de droit donnerait tous les droits étendus : précise « Reset Password ».' }; if (P.includes('WP') && PROPS[k]) return { q, K: [PROPS[k]] }; if (P.includes('GA') && !x) return { q, K: /^group/i.test(ty) ? ['grp'] : ['user', ...(ty ? [] : ['grp'])] };
  if (P.includes('RP') && PROPS[k]) return { non: `RP ne fait que lire ${x}. Pour la modifier, il faut aussi WP.` }; return { non: 'Le simulateur connaît « CA;Reset Password », « RPWP;pwdLastSet », « RPWP;lockoutTime », « RPWP;member » et « GA ».' }; }
nat('dsacls', (a, c) => { const A = c.A, dn = str(a[0] || ''), faute = (t, tip) => { sortie(c, 1); if (tip) c.sh.tip(tip); return [t, 'La commande ne s’est pas exécutée correctement.']; };
  if (N.surPoste(A) && (W.acteur(A) == null || a.length > 1 && !W.maitre(W.groupes(A)))) return faute('Accès refusé.', 'Changer les droits d\'une OU demande un administrateur du domaine.');
  if (!dn || dn === '/?') { c.sh.tip('Exemple : dsacls "OU=Compta,DC=tssr,DC=lan" /I:S /G "TSSR\\GG_Support:CA;Reset Password;user"'); return; }
  const o = D.byDn(A, dn); if (!o) return faute('L’objet spécifié est introuvable.', `« ${dn} » n'est pas dans l'annuaire. Entre guillemets : "OU=Compta,DC=tssr,DC=lan"`); if (!W.delegable(o)) return faute('Paramètre incorrect.', 'Ce simulateur pose des délégations sur le domaine et sur les OU seulement.');
  const G = [], X = []; let mode = ''; for (const y of a.slice(1).map(str)) { const u = y.toUpperCase().replace(/^-/, '/'); if (/^\/(G|R|D)$/.test(u)) { mode = u[1]; continue; } if (/^\/I:[TSP]$/.test(u) || u === '/A') continue; if (y[0] === '/') return faute(`${y} : paramètre non valide.`, 'Les options simulées : /I, /G pour donner, /R pour retirer.'); if (mode === 'D') return faute('Paramètre incorrect.', 'Refuser (/D) n\'est pas simulé : ne pas donner un droit suffit.'); if (mode === 'G') G.push(y); else if (mode === 'R') X.push(y); else return faute(`${y} : paramètre non valide.`, 'Les points-virgules se mettent entre guillemets : "TSSR\\groupe:CA;Reset Password;user"'); }
  const L = G.map(t => [t, ligne(A, t)]), inc = t => faute(`Aucun compte trouvé pour ${t}.`, R.aideNom(t)); for (const [, x] of L) { if (x.nom) return inc(x.nom); if (x.non) return faute('Paramètre incorrect.', x.non); }
  const Q = X.map(t => [t, R.cherche(A, t)]); for (const [t, q] of Q) if (q == null) return inc(t);
  for (const [, x] of L) W.op.donne(A, o, x.q, x.K); for (const [, q] of Q) W.op.retire(A, o, q); sortie(c, 0); if (!G.length && !X.length) c.sh.tip('Affichage raccourci : un vrai dsacls montre aussi les dizaines de droits d\'origine.');
  return ['Liste d’accès (délégations) :', ...((o.dl || []).length ? o.dl.map(x => `Autoriser  ${R.nomP(A, x.q).padEnd(30)} ${W.NOMS[x.k]}`) : ['Aucune délégation sur cet objet.']), 'La commande s’est terminée correctement.']; }, { dsa: 1, srv: 1 });
HELP.dsacls = ['Montre ou change les droits posés sur une OU de l\'annuaire.', 'dsacls "OU=Compta,DC=tssr,DC=lan" /I:S /G "TSSR\\GG_Support:CA;Reset Password;user" "TSSR\\GG_Support:RPWP;pwdLastSet;user"\ndsacls "OU=Compta,DC=tssr,DC=lan" /R "TSSR\\GG_Support"'];
})();

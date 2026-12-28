/* =====================================================================
   WINDOWS SERVER SIMULÉ : qui a le droit de modifier l'annuaire.
   WsDel : la délégation de contrôle sur une OU, et le contrôle des droits quand une personne agit depuis le poste avec les outils d'administration (cli.rsat = 1).
   État : sur le domaine ou une OU, dl = [{ q: qui, k: 'pw' | 'must' | 'unlock' | 'user' | 'grp' }] ; sur un compte, pwq = la personne qui a réinitialisé son mot de passe depuis le poste.
   Règles : learn.microsoft.com, « Delegation of control in AD DS », « Appendix C: Protected Accounts and Groups », KB 296999 (lues le 28/12/2026).
   ===================================================================== */
const WsDel = (() => {
const D = WsAD, N = WsNet, R = WsDr, V = N.vrai, { AdErr } = D;
/* les tâches de l'assistant que le simulateur sait appliquer, avec les droits qu'elles posent */
const TACHES = [
  { id: 'user', n: 'Créer, supprimer et gérer les comptes d\'utilisateurs', k: ['user'] },
  { id: 'mdp', n: 'Réinitialiser les mots de passe utilisateur et forcer le changement de mot de passe à la prochaine ouverture de session', k: ['pw', 'must'] },
  { id: 'grp', n: 'Modifier l\'appartenance à un groupe', k: ['grp'] }];
const NOMS = { pw: 'Réinitialiser le mot de passe', must: 'Lire et écrire pwdLastSet (forcer le changement)', unlock: 'Lire et écrire lockoutTime (déverrouiller)', user: 'Contrôle total sur les comptes d\'utilisateurs', grp: 'Lire et écrire les membres des groupes' };
const ADM = [512, 519, 544], PROT = [...ADM, 516, 551], INS = 'Droits d’accès insuffisants pour effectuer cette opération';

/* la personne qui agit : null pour l'administrateur du serveur. Ses groupes sont ceux reçus à l'ouverture de sa session. */
const acteur = A => N.surPoste(A) && typeof A.qui === 'number' ? A.qui : null;
const groupes = A => { const j = R.ses(A); return j && j.i === acteur(A) ? j.g : R.groupes(A, acteur(A)); };
const maitre = J => J.some(i => ADM.includes(i));
/* un compte administrateur ne reçoit pas les droits posés sur son OU : Windows les retire toutes les heures (AdminSDHolder) */
const protege = (A, o) => !!o && (o.i === 500 || PROT.includes(o.i) || R.groupes(A, o.i).some(i => PROT.includes(i)));
const delegable = o => !!o && (o.c === 'ou' || o.c === 'dom');
/* les lignes de délégation qui arrivent sur un objet, avec l'endroit où elles sont posées */
function lignes(A, o) { const v = V(A), L = []; for (let p = delegable(o) ? o : v.o[o.p]; p; p = v.o[p.p]) for (const x of p.dl || []) L.push(Object.assign({ c: p }, x)); return L; }
/* J : le jeton (la personne et ses groupes). k : le droit voulu sur l'objet o */
function peut(A, J, k, o) { if (maitre(J)) return true; if (k !== 'cree' && protege(A, o)) return false; const L = lignes(A, o).filter(x => J.includes(x.q)).map(x => x.k); return k === 'grp' ? L.includes('grp') : L.includes('user') || L.includes(k); }

const op = {
  /* ajoute les droits K à q sur le conteneur o */
  donne(A, o, q, K) { if (!delegable(o)) throw new AdErr('La délégation de contrôle se pose sur le domaine ou sur une unité d\'organisation', ''); o.dl = o.dl || []; for (const k of K) if (!o.dl.some(x => x.q === q && x.k === k)) o.dl.push({ q, k }); },
  retire(A, o, q, k) { o.dl = (o.dl || []).filter(x => x.q !== q || k && x.k !== k); if (!o.dl.length) delete o.dl; } };

/* Tout geste sur l'annuaire passe par WsAD.op : un geste fait depuis le poste y est contrôlé */
const DROIT = { pw: ['pw', a => a[0]], must: ['must', a => a[0]], unlock: ['unlock', a => a[0]], never: ['user', a => a[0]], enable: ['user', a => a[0]], disable: ['user', a => a[0]], suppr: ['user', a => a[0]], rename: ['user', a => a[0]], join: ['grp', a => a[0]], leave: ['grp', a => a[0]], user: ['cree', (a, A) => V(A).o[a[0].p || 5]] };
const refus = (A, k, o) => { const q = V(A).o[acteur(A)]; return new AdErr(k === 'pw' ? D.M.refus : INS, protege(A, o) && k !== 'cree' ? `« ${o.n} » a des droits d'administration : Windows le protège, et une délégation posée sur son OU ne vaut pas pour lui.` : `${q.sam} n'est pas administrateur du domaine, et aucune délégation ne lui donne ce droit ici.${lignes(A, o).some(x => R.groupes(A, q.i).includes(x.q)) && !lignes(A, o).some(x => groupes(A).includes(x.q)) ? ' Il vient d\'entrer dans le bon groupe : sa session doit être fermée puis rouverte.' : ''}`); };
for (const k of Object.keys(D.op)) { const f = D.op[k]; D.op[k] = (A, ...a) => { if (acteur(A) == null) return f(A, ...a);
  const [d, quoi] = DROIT[k] || [], o = quoi && quoi(a, A); if (!maitre(groupes(A)) && (!d || !o || !(d === 'grp' ? o.c === 'group' : d === 'cree' || o.c === 'user') || !peut(A, groupes(A), d, o))) throw refus(A, d, o || V(A).o[1]);
  const r = f(A, ...a); if (k === 'pw') a[0].pwq = acteur(A); return r; }; }

return { TACHES, NOMS, INS, ADM, acteur, groupes, maitre, protege, delegable, lignes, peut, op };
})();

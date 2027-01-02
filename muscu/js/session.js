// Ce qui est ouvert en ce moment : les documents déchiffrés, et le moment où il faut reverrouiller.
import { doitVerrouiller } from './securite/politique-verrou.js';

export const session = { docs: null, seance: false, occupe: false };
let quitteA = null, minuterie = null, recharge = false;
const masque = oui => { document.getElementById('masque').hidden = !oui; };
const reglages = () => session.docs?.lis('reglages') || {};

// Recharger la page efface d'un coup les clés et les données de la mémoire.
export function verrouille() {
  if (!session.docs) return;
  masque(true);
  session.docs = null;
  recharge = true;
  location.reload();
}

function controle() {
  if (session.docs && doitVerrouiller({ quitteA, maintenant: Date.now(), delai: session.occupe ? Math.max(1, reglages().verrou) : reglages().verrou, seance: session.seance })) verrouille();
}
function part() {
  masque(true);
  if (quitteA === null) quitteA = Date.now();
  clearTimeout(minuterie);
  controle();
  // Si l'iPhone laisse tourner l'appli derrière, elle se verrouille sans attendre le retour.
  if (session.docs) minuterie = setTimeout(controle, (session.seance ? 30 : reglages().verrou || 1) * 60000 + 200);
}
function revient() {
  clearTimeout(minuterie);
  controle();
  if (recharge) return;   // la page se recharge : le masque reste jusqu'au bout
  quitteA = null;
  masque(false);
}

const demasque = () => { if (!recharge && document.visibilityState !== 'hidden' && quitteA === null) masque(false); };

export function surveille() {
  // Un écran encore en train de s'afficher au moment du verrouillage ne trouve plus ses données : la page se recharge, ce n'est pas une panne.
  for (const n of ['error', 'unhandledrejection']) addEventListener(n, e => { if (recharge) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' ? part() : revient());
  addEventListener('pagehide', part);
  addEventListener('pageshow', () => { if (document.visibilityState !== 'hidden') revient(); });
  // Le sélecteur d'applis prend parfois une image avant « visibilitychange » : on masque dès la perte du premier plan.
  addEventListener('blur', () => { if (session.docs) masque(true); });
  addEventListener('focus', demasque);
  document.getElementById('masque').addEventListener('pointerdown', demasque);
}

// Pendant un partage ou le choix d'un fichier, l'iPhone passe par une autre fenêtre : pas de verrouillage immédiat.
export async function sansVerrouImmediat(f) { session.occupe = true; try { return await f(); } finally { session.occupe = false; } }

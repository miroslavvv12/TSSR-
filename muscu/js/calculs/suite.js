// Muscles des prochaines séances. proposeSuite() et placeSolidite() viennent de donnees.js et ne sont pas modifiées.
// Ce fichier rattrape ce qu'elles laissent passer : reprise à moins de 48 h quand le haut du corps est en pause,
// espacement non tenu quand il ne reste qu'un jour, jours verrouillés, bloc solidité pendant une pause.
// Sans ces cas, le résultat est exactement celui de proposeSuite().
import { proposeSuite, placeSolidite, DU_HAUT, AIDE, SOLIDITE } from '../donnees/donnees.js';

const PROCHE = 2;   // 48 h
const proche = (a, b) => Math.abs(a - b) < PROCHE;
const haut = s => s.muscles.some(m => DU_HAUT.includes(m));
const fatigues = s => s.muscles.flatMap(m => AIDE[m]);

// faites : séances faites ; verrouilles : jours à venir remplis par l'utilisateur ; libres : jours à remplir.
export function planifie(faites, libres, { verrouilles = [], debut = 1, espacer = false, pause = false } = {}) {
  let plan = proposeSuite([...faites, ...verrouilles], libres, { debut, espacer, pause });
  if (verrouilles.length && plan.length > 1) plan = evitePreFatigue(plan, faites, verrouilles);
  for (const s of plan) {
    const autres = [...faites, ...verrouilles, ...plan.filter(x => x !== s)];
    const genes = m => m !== 'cardio' && autres.some(a => proche(a.jour, s.jour) && a.muscles.includes(m));
    const tropHaut = espacer && haut(s) && autres.some(a => haut(a) && proche(a.jour, s.jour));
    s.muscles = s.muscles.filter(m => !genes(m) && !(tropHaut && DU_HAUT.includes(m)) && !(pause && DU_HAUT.includes(m)));
    if (!s.muscles.length) s.muscles = ['cardio'];
  }
  return plan;
}

// Un jour verrouillé plus tard (« pecs jeudi ») ne doit pas trouver des triceps fatigués la veille :
// on échange les jours libres entre eux si un autre ordre arrange les choses.
function evitePreFatigue(plan, faites, verrouilles) {
  const fixes = [...faites, ...verrouilles];
  const gene = p => p.reduce((t, s) => t + fixes.concat(p).reduce((u, a) => {
    if (a === s || !proche(a.jour, s.jour)) return u;
    const memes = s.muscles.filter(m => m !== 'cardio' && a.muscles.includes(m)).length * 100;
    const veille = a.jour > s.jour ? fatigues(a).filter(m => s.muscles.includes(m)).length * 4 : 0;
    const lendemain = a.jour <= s.jour ? fatigues(a).filter(m => s.muscles.includes(m)).length * 10 : 0;
    return u + memes + veille + lendemain;
  }, 0), 0);
  let mieux = plan, cout = gene(plan);
  if (!cout || plan.length > 6) return plan;
  const jours = plan.map(s => s.jour);
  (function ordres(reste, fait) {
    if (!reste.length) { const p = fait.map((s, i) => ({ ...s, jour: jours[i] })), c = gene(p); if (c < cout) { mieux = p; cout = c; } return; }
    reste.forEach((s, i) => ordres([...reste.slice(0, i), ...reste.slice(i + 1)], [...fait, s]));
  })(plan, []);
  return mieux;
}

// Ajoute le bloc solidité. Les blocs déjà faits comptent pour ce qu'ils sont, et rien n'est ajouté pendant une pause.
// passees : séances faites, avec solidite: true si le bloc a été fait. Renvoie les séances à venir, complétées.
export function avecSolidite(passees, aVenir, { debut = 1, pause = false, actif = true } = {}) {
  if (!actif || pause) return aVenir.map(s => ({ ...s, solidite: false }));
  const comptent = s => s.muscles.includes('epaules') || s.solidite;
  // Une séance passée avec le bloc compte comme une séance « épaules » : même règle que dans placeSolidite().
  const avant = passees.filter(comptent).map(s => ({ jour: s.jour, muscles: ['epaules'] }));
  const semaine = avant.filter(s => s.jour >= debut), veille = avant.filter(s => s.jour < debut);
  const r = placeSolidite([...semaine, ...aVenir.map((s, i) => ({ ...s, i }))]).filter(s => s.i !== undefined);
  return r.map(({ i, ...s }) => ({ ...s, solidite: s.solidite && !veille.some(v => proche(v.jour, s.jour)) })).sort((a, b) => a.jour - b.jour);
}
export const MAX_SOLIDITE = SOLIDITE.max;

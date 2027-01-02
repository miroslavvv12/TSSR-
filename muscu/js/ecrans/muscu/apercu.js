// Aperçu avant de démarrer : chaque exercice, ses séries, sa charge. Tout se change d'un toucher.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { noms, jourCourt } from '../../calculs/semaine.js';
import { remplacants, melangeSeance, chargeEpaule, sansEpaule, deuxParDeux, reposDe } from '../../calculs/tirage.js';
import { h, icone, montre, page, bouton, feuille, champ, annonce, liste, bascule } from '../dom.js';
import { vignette } from '../../trois/vue.js';
import { terme } from '../glossaire.js';
import { reglette, disquesDe } from './reglette.js';
import { maj, minutes, prevu, pluriel, secondes } from '../formats.js';
import { prepare, secondesDuPlan, ligneDe, infosExo, exoRegle, chauffePour, MUSCLES as M } from './conseil.js';
import { contexte, rangeSeance } from '../contexte.js';
import { seanceFaite } from '../../calculs/seance-apres.js';
import { jourDe } from '../../calculs/dates.js';
import { demandeMinutes } from './accueil.js';
import { detailsDe } from './modeles.js';

// passee : { debut } quand la séance a été faite sans l'appli ; on l'enregistre au lieu de la démarrer.
// plan : fourni quand la séance vient d'un modèle ; sinon elle est tirée d'après les muscles et la durée.
export function ecran({ retour, muscles, minutes: duree = null, lieu, solidite = false, creneau = null, plan = null, nom = null, modele: origine = null, passee = null }) {
  let ctx, avis = [], cardio = !passee, modele = !!plan, chauffe = session.docs.lis('reglages').echauffement;
  const prepareTout = () => { const r = prepare({ muscles, minutes: duree, lieu, solidite, cardio }); plan = r.plan; avis = r.avis; ctx = r.ctx; };
  if (plan) ctx = { ...contexte(), lieu }; else prepareTout();
  const e = id => exoRegle(id, ctx), dessine = () => { const y = scrollY; affiche(); scrollTo(0, y); };
  // avec : l'exercice qui suit, quand les deux s'enchaînent. Le lien tombe si l'ordre change.
  const lie = i => !!plan[i]?.avec && plan[i].avec === plan[i + 1]?.id, seriee = p => p && p.bloc === 'exo' && ['kg', 'reps'].includes(e(p.id).m);
  const change = p => { plan = p.map((x, i) => x.avec && x.avec !== p[i + 1]?.id ? { ...x, avec: null } : x); modele = true; dessine(); };

  async function ouvre(i) {
    const p = plan[i], x = e(p.id), { conseil } = infosExo(p.id, ctx), sec = x.u === 's' || x.secondes, pose = cle => v => { p[cle] = v; modele = true; };
    const d = x.barre ? h('p', { class: 's-disques nb', role: 'status' }, disquesDe(p.kg ?? conseil.kg, x)) : null, avecKg = v => { pose('kg')(v); d?.replaceChildren(disquesDe(v, x)); }, duo = lie(i) || lie(i - 1), peut = !duo && seriee(p) && seriee(plan[i + 1]) && !lie(i + 1);
    const r = await feuille({ titre: x.n, texte: [h('p', { class: 'doux' }, conseil.raison),
      ['kg', 'reps'].includes(x.m) && h('div', { class: 's-champs' }, x.m === 'kg' && reglette(x.lest ? 'Lest' : 'Charge', p.kg ?? conseil.kg, { pas: x.p, min: 0, max: 600, unite: 'kg', change: avecKg }), d, sec ? reglette('Durée', p.s ?? conseil.s, { pas: 5, min: 5, max: 600, unite: 's', change: pose('s') }) : reglette(x.cote ? 'Répétitions ' + x.cote : 'Répétitions', p.r ?? conseil.r, { pas: 1, min: 1, max: 200, change: pose('r') })), x.m !== 'iso' && h('div', { class: 'liste' },
      ['kg', 'reps'].includes(x.m) && h('div', { class: 'ligne' }, h('span', { class: 'corps' }, 'Séries'), ...compteur('Séries', p, 'series', 1, 10)), ['kg', 'reps'].includes(x.m) && h('div', { class: 'ligne' }, h('span', { class: 'corps' }, 'Repos'), ...compteur('Repos', p, 'repos', 0, 600, 15, secondes, reposDe(ctx))), x.m === 'temps' && h('div', { class: 'ligne' }, h('span', { class: 'corps' }, 'Minutes'), ...compteur('Minutes', p, 'minutes', 1, 180))), h('div', { class: 'liste' },
      ...[conseil.suite && ['suite', `Passer à « ${e(conseil.suite).n} »`, 'haut'], ['fiche', 'Voir le geste', 'lecture'], ['change', 'Changer d\'exercice', 'melange'], i > 0 && ['monte', 'Faire plus tôt', 'haut'], i < plan.length - 1 && ['descend', 'Faire plus tard', 'bas'], peut && ['lie', 'Enchaîner avec le suivant, sans repos', 'lien'], duo && ['delie', 'Ne plus enchaîner deux par deux', 'lien'], ['retire', 'Retirer de la séance', 'croix']].filter(Boolean).map(([v, t, ic]) => h('button', { type: 'button', class: 'ligne', onclick: ev => ev.target.closest('dialog').ferme(v) }, icone(ic), h('span', { class: 'corps' }, t))))].filter(Boolean), boutons: [['C\'est bon', null]] });
    if (r === 'fiche') return (await import('./fiche.js')).ecran(p.id, { retour: dessine });
    if (r === 'suite') return remplace(i, conseil.suite);
    if (r === 'retire') return change(plan.filter((_, j) => j !== i));
    if (r === 'monte' || r === 'descend') { const q = [...plan], j = i + (r === 'monte' ? -1 : 1); [q[i], q[j]] = [q[j], q[i]]; return change(q); }
    if (r === 'change') return changeExo(i);
    if (r === 'lie') return change(plan.map((q, j) => j === i ? { ...q, avec: plan[i + 1].id } : q));
    if (r === 'delie') { const k = lie(i) ? i : i - 1; return change(plan.map((q, j) => j === k ? { ...q, avec: null } : q)); }
    dessine();
  }
  const compteur = (nom, p, cle, min, max, pas = 1, dit = String, defaut = null) => { const v = h('b', { class: 'nb compte' }, dit(p[cle] ?? defaut)), f = d => () => { p[cle] = Math.min(max, Math.max(min, (p[cle] ?? defaut) + d * pas)); v.textContent = dit(p[cle]); modele = true; }; return [h('button', { type: 'button', class: 'rond-plein', 'aria-label': nom + ' : moins', onclick: f(-1) }, icone('moins')), v, h('button', { type: 'button', class: 'rond-plein', 'aria-label': nom + ' : plus', onclick: f(1) }, icone('plus'))]; };
  async function changeExo(i) {
    const p = plan[i], l = remplacants(p.id, plan.map(x => x.id), ctx).slice(0, 12);
    const id = await feuille({ titre: 'Remplacer', texte: [l.length ? h('div', { class: 'liste' }, ...l.map(x => h('button', { type: 'button', class: 'ligne', onclick: ev => ev.target.closest('dialog').ferme(x) }, vignette(x, e(x)), h('span', { class: 'corps' }, e(x).n, h('small', {}, M[e(x).g[0]]))))) : h('p', {}, 'Aucun autre exercice pour ce muscle ici.')], boutons: [['Chercher dans le catalogue', 'catalogue'], ['Annuler', null]] });
    if (id === 'catalogue') return (await import('./catalogue.js')).ecran({ retour: dessine, choisit: x => { remplace(i, x); }, deja: plan.map(x => x.id) });
    if (id) remplace(i, id);
  }
  const remplace = (i, id) => { const p = plan[i], q = [...plan]; q[i] = { ...ligneDe(id, ctx, M[p.muscle] && e(id).g.includes(p.muscle) ? p.muscle : e(id).g[0]), bloc: p.bloc, ...(lie(i) && seriee({ id, bloc: p.bloc }) ? { avec: p.avec } : {}), ...(p.bloc === 'solidite' ? { series: p.series, repos: p.repos } : {}) }; if (lie(i - 1) && seriee(q[i])) q[i - 1] = { ...q[i - 1], avec: id }; change(q); };
  const ajoute = async () => (await import('./catalogue.js')).ecran({ retour: dessine, deja: plan.map(x => x.id), choisit: id => { const i = plan.findIndex(p => p.bloc !== 'exo'), q = [...plan]; q.splice(i < 0 ? q.length : i, 0, ligneDe(id, ctx)); change(q); } });
  const demarre = async () => (await import('./seance.js')).demarre({ plan, muscles: musclesDuPlan(), lieu, duree, nom, creneau, chauffe, ctx });
  const musclesDuPlan = () => muscles || [...new Set(plan.map(p => e(p.id).g[0]))];
  async function range() {
    const s = seanceFaite({ id: identifiant('s'), plan, debut: passee.debut, minutes: duree, muscles: musclesDuPlan(), lieu, nom, infos: id => infosExo(id, ctx) }, ctx);
    await rangeSeance(s); (await import('../progres/seance-passee.js')).ecran(s.id, { retour }); annonce('Séance ajoutée. Touche une série pour la corriger.');
  }
  async function enregistre() {
    const c = champ({ nom: 'Nom', valeur: nom || '', max: 60 }), r = await feuille({ titre: 'Enregistrer cette séance', texte: ['Exercices, séries, repos et charges choisies par toi sont gardés. Une charge que tu n\'as pas touchée continue de progresser toute seule.', c.noeud], boutons: origine ? [[`Mettre à jour « ${nom} »`, 'remplace'], ['Enregistrer comme nouvelle', 'neuve'], ['Annuler', null]] : [['Enregistrer', 'neuve'], ['Annuler', null]] }); if (!r) return;
    const t = c.valeur.trim() || 'Ma séance'; const neuf = { nom: t, lieu, ...detailsDe(plan) };
    if (r === 'remplace') { await session.docs.change('modeles', l => l.map(x => x.id === origine ? { ...x, ...neuf } : x)); nom = t; dessine(); return annonce('Séance mise à jour.'); }
    if (session.docs.lis('modeles').length >= 100) return annonce('Tu as déjà 100 séances enregistrées. Supprimes-en une d\'abord.');
    await session.docs.change('modeles', l => { l.push({ id: identifiant('m'), ...neuf }); }); annonce('Séance enregistrée, dans « Séances toutes prêtes ».');
  }
  // Les exercices qui chargent l'épaule : l'utilisateur garde ceux qu'il veut, les autres sont remplacés par un exercice qui ne la charge pas.
  const lourds = () => plan.filter(p => p.bloc === 'exo' && chargeEpaule(e(p.id)));
  async function decideEpaule() {
    const garde = new Set(lourds().map(p => p.id)), avant = garde.size;
    if (!await feuille({ titre: 'C\'est toi qui décides', texte: ['Ces exercices chargent l\'épaule. Garde ceux que tu veux faire. Les autres seront remplacés par un exercice qui ne la charge pas, quand il y en a un.', h('div', { class: 'liste' }, ...lourds().map(p => bascule({ nom: e(p.id).n, detail: prevu(p, e(p.id), infosExo(p.id, ctx).conseil), valeur: true, change: v => { garde[v ? 'add' : 'delete'](p.id); } })))], boutons: [['Valider', true], ['Annuler', null]] }) || garde.size === avant) return;
    const q = []; for (const p of plan) { if (p.bloc !== 'exo' || !chargeEpaule(e(p.id)) || garde.has(p.id)) { q.push(p); continue; } const id = sansEpaule(p.id, [...plan, ...q].map(x => x.id), ctx); if (id) q.push(ligneDe(id, ctx, e(id).g.includes(p.muscle) ? p.muscle : undefined)); }
    change(q); annonce(q.length < plan.length ? 'Séance changée. Certains n\'avaient pas de remplaçant.' : 'Séance changée.');
  }
  function textesAvis() {
    return avis.map(a => a.genre === 'manque' ? `${MUSCLES[a.muscle]} : ${a.n ? `seulement ${pluriel(a.n, 'exercice')}` : 'aucun exercice'} possible${a.n > 1 ? 's' : ''} ${lieu === 'maison' ? 'à la maison' : 'avec tes réglages'}.` : `Trop court pour ${a.muscles} muscles : garde-en ${a.possible} pour tenir dans le temps.`);
  }
  function affiche() {
    const s = secondesDuPlan(plan, ctx), blocs = [['exo', null], ['solidite', 'solidite'], ['cardio', 'cardio']], doux = plan.length ? chauffePour(plan, ctx) : null, deuxPossible = deuxParDeux(plan, ctx), enDeux = plan.some((p, i) => lie(i));
    const carte = (p, i) => { const x = e(p.id), c = infosExo(p.id, ctx).conseil; return h('button', { type: 'button', class: 'exo', onclick: () => ouvre(i), 'aria-label': `${x.n}, ${prevu(p, x, c)}. Modifier` }, vignette(p.id, x), h('span', { class: 'corps' }, h('b', {}, x.n), h('span', { class: 'nb' }, prevu(p, x, c)), h('small', {}, [M[p.muscle] || M[x.g[0]], ['kg', 'reps'].includes(x.m) && p.repos != null && p.bloc === 'exo' && `repos ${secondes(p.repos)}`].filter(Boolean).join(' · ')), lie(i) ? h('small', { class: 'lie' }, icone('lien'), 'Enchaîné avec le suivant') : null), icone('suite')); };
    const change5 = async () => { const m = await demandeMinutes('Combien de temps ?', duree ? String(duree) : ''); if (m === null) return; if (modele && muscles && !await feuille({ titre: 'Refaire la séance pour cette durée ?', texte: 'Les exercices sont choisis à nouveau. Tes changements d\'exercices, de charges et de séries seront perdus.', boutons: [['Refaire la séance', true], ['Garder ma séance', null]] })) return; duree = m; modele = false; if (muscles) prepareTout(); dessine(); };
    montre(page({ titre: passee ? maj(jourCourt(jourDe(new Date(passee.debut)))) : nom || 'Ta séance', retour, actions: [passee ? bouton('Ajouter à mon historique', range) : bouton(`Démarrer · ${minutes(s / 60)}`, demarre)].map(b => { b.prepend(icone(passee ? 'ok' : 'lecture')); b.disabled = !plan.length; return b; }) },
      h('div', { class: 'resume-seance' }, h('p', { class: 'fort' }, nom ? pluriel(plan.length, 'exercice') : noms(musclesDuPlan())), h('p', { class: 'doux' }, [`${pluriel(plan.length, 'exercice')}, ${passee ? minutes(duree) : 'environ ' + minutes(s / 60)}`, lieu === 'salle' ? 'Salle' : 'Maison'].join(' · '))),
      passee && h('p', { class: 'encadre' }, 'Mets ce que tu as vraiment fait : touche un exercice pour changer sa charge, ses répétitions, ses séries, ou le remplacer.'),
      muscles && !passee && h('div', { class: 'groupe' }, h('button', { type: 'button', class: 'puce', onclick: change5 }, icone('chrono'), duree ? minutes(duree) : 'Durée libre'), h('button', { type: 'button', class: 'puce', onclick: () => change(melangeSeance(plan)) }, icone('melange'), 'Mélanger'), deuxPossible && h('button', { type: 'button', class: 'puce', 'aria-pressed': String(enDeux), onclick: () => change(enDeux ? plan.map(p => ({ ...p, avec: null })) : deuxPossible) }, icone('lien'), 'Deux par deux')),
      enDeux && h('p', { class: 'aide' }, 'Les exercices reliés se font ', terme('duo'), ' : une série de chaque, puis le repos.'),
      ...(passee ? [] : textesAvis()).map(t => h('p', { class: 'encadre' }, t)),
      ctx.fragile && !passee && lourds().length ? liste(h('button', { type: 'button', class: 'ligne', onclick: decideEpaule }, icone('epaule'), h('span', { class: 'corps' }, `${pluriel(lourds().length, 'exercice')} ${lourds().length > 1 ? 'chargent' : 'charge'} l'épaule`, h('small', {}, 'Garde ou remplace, c\'est toi qui décides')), icone('suite'))) : null,
      doux && !passee && liste(bascule({ nom: 'Échauffement', detail: `${doux.id ? '5 minutes tranquilles, en plus, puis une' : 'Une'} série légère au premier exercice de chaque muscle`, valeur: chauffe, change: v => { chauffe = v; } })),
      ...blocs.flatMap(([b, t]) => { const l = plan.map((p, i) => [p, i]).filter(([p]) => p.bloc === b); if (!l.length) return []; return [t && h('div', { class: 'entre titre-bloc' }, h('h2', {}, t === 'solidite' ? terme('solidite', 'Bloc solidité') : 'Cardio pour finir'), h('button', { type: 'button', class: 'lien', onclick: () => { if (t === 'solidite') solidite = false; else cardio = false; if (modele) change(plan.filter(p => p.bloc !== b)); else { prepareTout(); dessine(); } } }, 'Retirer')), h('div', { class: 'liste' }, ...l.map(([p, i]) => carte(p, i)))]; }),
      !plan.length && h('p', { class: 'encadre' }, 'Aucun exercice dans cette séance.'),
      h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: ajoute }, icone('plus'), 'Ajouter'), h('button', { type: 'button', class: 'bouton discret', onclick: enregistre }, icone('etoile'), 'Enregistrer')),
      lieu === 'maison' && !passee && h('p', { class: 'aide' }, 'Avant de commencer, bouge 5 minutes sans forcer, en marchant sur place par exemple.')));
  }
  affiche();
}

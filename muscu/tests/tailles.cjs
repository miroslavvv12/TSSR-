// La séance tient sur un seul écran, encoche et barre du bas comprises, dans les pires cas : node muscu/tests/tailles.cjs [moteur] [partie du nom]
const O = require('./outils.cjs'), path = require('node:path');
// Largeur, hauteur, encoche, barre du bas.
const IPHONES = { 'SE': [375, 667, 20, 0], '12 et 13 mini': [375, 812, 50, 34], '13 et 14': [390, 844, 47, 34], '15 et 16': [393, 852, 59, 34], '16 Pro et 17': [402, 874, 62, 34], 'Pro Max': [430, 932, 59, 34] };
(async () => {
  const moteur = process.argv[2] || 'webkit', s = await O.serveur(), a = await O.ouvre({ base: s.base, moteur, reducedMotion: 'reduce' }), p = a.page; p.setDefaultTimeout(8000); let ko = 0;
  try {
    await O.premierLancement(p); await O.remplis(p);
    for (const [nom, [width, height, haut, bas]] of Object.entries(IPHONES)) {
      if (!nom.includes(process.argv[3] || '')) continue;
      await p.setViewportSize({ width, height }); await p.evaluate(([x, y]) => { const r = document.documentElement.style; r.setProperty('--haut', x + 'px'); r.setProperty('--bas', y + 'px'); }, [haut, bas]); const mesures = [];
      const regarde = async etat => {
        await p.waitForTimeout(120); const m = await p.evaluate(() => { const c = document.querySelector('.seance .scene').getBoundingClientRect(); return { trop: Math.round(document.documentElement.scrollHeight - innerHeight), scene: Math.round(c.height), etroit: c.width < innerWidth - 60 || [...document.querySelectorAll('.s-bas, .s-exo')].some(x => x.getBoundingClientRect().width < innerWidth - 60) }; });
        mesures.push(`${etat} ${m.scene}`); if (m.etroit) { ko++; console.log(`ECHEC iPhone ${nom}, ${etat} : la mise en page est rétrécie`); } if (m.trop > 1 || m.scene < 120) { ko++; console.log(`ECHEC iPhone ${nom}, ${etat} : ${m.trop > 1 ? `dépasse de ${m.trop} px` : `le corps n'a que ${m.scene} px`}`); }
        if (process.env.CAPTURES) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(process.env.CAPTURES, `${nom.replace(/\W+/g, '-')}-${etat.replace(/\W+/g, '-')}.png`) }); }
      };
      // Le pire cas : un nom long, un réglage de machine noté, un historique, une répétition par bras.
      await p.evaluate(async () => {
        const u = f => import('/TSSR-/muscu/js/' + f), { vive, oublie } = await u('seance-vive.js'), { session } = await u('session.js'), { contexte } = await u('ecrans/contexte.js'), { ligneDe } = await u('ecrans/muscu/conseil.js'); if (vive.s) await oublie();
        await session.docs.change('choixExos', c => { for (const i of ['devassis', 'rotelast']) c.machines[i] = { note: 'Siège 4, dossier 2', k: null, p: null }; }); const ctx = contexte();
        await (await u('ecrans/muscu/seance.js')).demarre({ plan: ['devassis', 'isoext', 'presse'].map(i => ligneDe(i, ctx)), muscles: ['pecs'], lieu: 'salle', duree: 60, ctx });
      });
      await regarde('échauffement'); await O.touche(p, 'Démarrer les 5 minutes'); await regarde('échauffement lancé'); await O.touche(p, 'Je suis prêt, commencer'); await regarde('série légère'); await O.touche(p, 'C\'est fait'); await regarde('première série');
      await p.getByRole('button', { name: /^Valider la série 1/ }).click(); await regarde('repos'); await O.touche(p, 'Passer le repos'); await regarde('deuxième série'); await p.getByRole('button', { name: /^Valider la série 2/ }).click(); await regarde('avis');
      await p.getByRole('button', { name: /^Bien/ }).click(); await regarde('repos avant la suite'); await O.touche(p, 'Passer le repos'); await regarde('isométrique'); await O.touche(p, 'Démarrer le guide'); await regarde('guide');
      // Le pire cas d'un confirmé : une barre, des disques, un nom long relié à un autre, un réglage noté, trois séries légères.
      await p.evaluate(async () => {
        const u = f => import('/TSSR-/muscu/js/' + f), { oublie } = await u('seance-vive.js'), { session } = await u('session.js'), { contexte } = await u('ecrans/contexte.js'), { ligneDe } = await u('ecrans/muscu/conseil.js'); await oublie();
        await session.docs.change('choixExos', c => { c.machines.dcouche = { note: 'Cran 4, banc avancé', k: null, p: null, barre: null }; c.machines.dhalt = { note: 'Dossier cran 2', k: null, p: null, barre: null }; }); const ctx = contexte();
        await (await u('ecrans/muscu/seance.js')).demarre({ plan: [{ ...ligneDe('dcouche', ctx), kg: 142.5, series: 5, avec: 'dhalt' }, { ...ligneDe('dhalt', ctx), series: 5 }], muscles: ['pecs', 'epaules'], lieu: 'salle', duree: 60, ctx, chauffe: false });
      });
      for (let i = 0; i < 4 && await p.getByRole('button', { name: 'C\'est fait', exact: true }).count(); i++) { if (!i) await regarde('barre, légère'); await O.touche(p, 'C\'est fait'); } await regarde('barre, série'); await p.getByRole('button', { name: /^Valider la série 1/ }).click();
      for (let i = 0; i < 4 && await p.getByRole('button', { name: 'C\'est fait', exact: true }).count(); i++) { if (!i) await regarde('second, légère'); await O.touche(p, 'C\'est fait'); } await regarde('second, série'); await p.getByRole('button', { name: /^Valider la série 1/ }).click(); await regarde('barre, repos');
      for (let i = 2; i < 5; i++) { if (await p.getByRole('button', { name: 'Passer le repos', exact: true }).count()) await O.touche(p, 'Passer le repos'); await p.getByRole('button', { name: new RegExp('^Valider la série ' + i) }).click(); await p.getByRole('button', { name: new RegExp('^Valider la série ' + i) }).click(); } await O.touche(p, 'Passer le repos'); await regarde('barre, 4 séries faites');
      console.log(`iPhone ${nom} : hauteur du corps en pixels, ${mesures.join(', ')}`);
    }
  } catch (e) { ko++; console.log('ECHEC ' + e.message.slice(0, 500)); }
  const mal = a.erreurs.filter(x => !O.SANS_GRAVITE.test(x)); if (mal.length) { ko++; console.log('ECHEC ' + mal.slice(0, 3).join(' | ')); }
  await a.ferme(); s.ferme(); console.log(ko ? ko + ' échec(s)' : 'la séance tient sur tous les iPhone'); process.exit(ko ? 1 : 0);
})();

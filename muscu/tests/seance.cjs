// Séance en cours, dans un vrai navigateur : node muscu/tests/seance.cjs [chromium]
const O = require('./outils.cjs'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict');
const moteur = process.argv[2] || 'webkit', H = 3600000;
const essais = [], essai = (n, f) => essais.push([n, f]);
const bouton = (p, n) => p.getByRole('button', { name: n }).first();
const docs = (p, n) => p.evaluate(async n => { const { session } = await import('/TSSR-/muscu/js/session.js'); return session.docs?.lis(n) ?? null; }, n);
const seances = p => p.evaluate(async () => { const { toutesSeances } = await import('/TSSR-/muscu/js/ecrans/contexte.js'); return toutesSeances(); });
async function lanceSeance(p, muscles, { lieu = 'Salle', duree = 'Libre', chauffe = false } = {}) { await O.radio(p, lieu); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 500)); for (const m of muscles) await p.locator('.choix-muscles .muscle', { hasText: m }).click(); await O.radio(p, duree); await bouton(p, /Voir ma séance/).click(); if (!chauffe) await p.getByRole('switch', { name: /^Échauffement/ }).click(); await bouton(p, /^Démarrer/).click(); await p.locator('.seance').waitFor(); }

essai('une série, le repos, l\'avis, la suite', async p => {
  await lanceSeance(p, ['Cuisses']); await p.getByRole('button', { name: 'Charge : plus' }).click(); await bouton(p, 'Valider la série 1 sur 2').click();
  const s1 = await p.locator('.s-geant').textContent(); assert.match(s1, /^1:(30|29)$/); await p.clock.runFor(60000); assert.match(await p.locator('.s-geant').textContent(), /^0:(31|30|29|28)$/);
  await O.touche(p, '+ 15 s'); assert.match(await p.locator('.s-geant').textContent(), /^0:4\d$/); await p.clock.runFor(46000); await bouton(p, 'Valider la série 2 sur 2').click();
  const nom = await p.locator('.s-exo h1').textContent(); await p.getByRole('button', { name: /^Bien/ }).click(); assert.notEqual(await p.locator('.s-exo h1').textContent(), nom); assert.match(await p.locator('.s-etat').textContent(), /Repos/);
  await O.touche(p, 'Passer le repos'); await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Terminer la séance'); await O.touche(p, 'Terminer'); await p.getByRole('heading', { name: 'Séance enregistrée' }).waitFor();
  const s = (await seances(p))[0]; assert.equal(s.exos.length, 1); assert.equal(s.exos[0].series.length, 2); assert.equal(s.exos[0].avis, 'bien'); assert.ok(s.exos[0].series[0].kg > 0); assert.ok((s.fin - s.debut) > 100000);
  assert.ok((await p.locator('.exo-fait .suite').textContent()).includes('Prochaine fois')); assert.ok((await p.evaluate(() => window.notes)).length >= 6, 'sons de fin de repos'); await O.touche(p, 'Terminé'); assert.equal(await docs(p, 'encours'), null);
});
essai('corriger et supprimer une série, changer, ajouter, revenir en arrière', async p => {
  await lanceSeance(p, ['Cuisses']); await bouton(p, 'Valider la série 1 sur 2').click(); await p.getByRole('button', { name: /^Série 1 : .*Corriger/ }).click(); await p.locator('dialog').getByRole('button', { name: 'Répétitions : moins' }).click(); await O.touche(p, 'Corriger');
  assert.match(await p.locator('.s-series button').first().textContent(), /× 14$/); await p.getByRole('button', { name: /^Série 1/ }).click(); await O.touche(p, 'Supprimer la série'); assert.equal(await p.locator('.s-series button').count(), 0);
  await O.touche(p, 'Passer le repos'); const nom = await p.locator('.s-exo h1').textContent(); await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Changer'); await p.locator('.exo-ligne').nth(5).click(); await O.touche(p, 'Ajouter à ma séance'); assert.notEqual(await p.locator('.s-exo h1').textContent(), nom);
  await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Passer'); await bouton(p, 'Tous les exercices, terminer').click(); await p.locator('dialog .ligne').first().click(); assert.match(await p.locator('.seance').textContent(), /Exercice passé/); await O.touche(p, 'Le faire quand même'); await bouton(p, /^Valider la série 1/).waitFor();
});
essai('épaule : une sortie finit l\'exercice, deux sorties finissent le haut du corps', async p => {
  await lanceSeance(p, ['Pectoraux', 'Cuisses']); const nom = await p.locator('.s-exo h1').textContent(); await O.touche(p, 'Mon épaule est sortie'); await p.getByText('1 sortie aujourd\'hui').waitFor(); await O.touche(p, 'Oui, tout va bien'); await p.getByText('une plaque de moins').waitFor(); await O.touche(p, 'Continuer la séance');
  assert.notEqual(await p.locator('.s-exo h1').textContent(), nom); await O.touche(p, 'Mon épaule est sortie'); await O.touche(p, 'Oui, tout va bien'); await p.getByText('Haut du corps fini pour aujourd\'hui').waitFor(); await O.touche(p, 'Ajouter les abdos'); await O.attends(async () => (await docs(p, 'encours')).s.exos.some(x => x.muscle === 'abdos'), 'abdos ajoutés');
  const e = await docs(p, 'encours'); assert.ok(e.s.hautFini); const { HAUT } = await p.evaluate(async () => { const { CATALOGUE } = await import('/TSSR-/muscu/js/donnees/corrections.js'); return { HAUT: Object.entries(CATALOGUE).filter(([, x]) => x.haut || x.bras || x.risque).map(([i]) => i) }; });
  for (const x of e.s.exos) if (HAUT.includes(x.id)) assert.ok(x.passe, x.id); assert.equal((await docs(p, 'sorties')).length, 2);
});
essai('épaule pas rentrée : urgences en grand, et touche par erreur sans effet', async p => {
  await O.touche(p, 'Mon épaule est sortie'); await O.touche(p, 'Touché par erreur'); await O.attends(async () => !(await docs(p, 'sorties')).length, 'sortie retirée');
  await O.touche(p, 'Mon épaule est sortie'); await O.touche(p, 'Non'); await p.getByText('Urgences ou 15').waitFor(); await p.getByText('Ne force pas, ne laisse personne tirer dessus.').waitFor(); assert.equal((await docs(p, 'sorties'))[0].rentree, false);
});
essai('guide isométrique : 76 secondes par bloc, enchaînés', async p => {
  await O.touche(p, 'Plus tard'); await p.evaluate(async () => { const { demarre } = await import('/TSSR-/muscu/js/ecrans/muscu/seance.js'), { contexte } = await import('/TSSR-/muscu/js/ecrans/contexte.js'), { ligneDe } = await import('/TSSR-/muscu/js/ecrans/muscu/conseil.js'), ctx = contexte(); await demarre({ plan: [ligneDe('isoext', ctx)], muscles: ['epaules'], lieu: 'maison', duree: null, ctx }); });
  await O.touche(p, 'Démarrer le guide'); assert.equal(await p.locator('.s-etat').textContent(), 'Prépare-toi'); await p.clock.runFor(8000); assert.equal(await p.locator('.s-etat').textContent(), 'Pousse'); await p.clock.runFor(10000); assert.equal(await p.locator('.s-etat').textContent(), 'Relâche'); await p.clock.runFor(60000);
  assert.match(await p.locator('.s-bloc').textContent(), /Bloc 2 sur 2/); await p.clock.runFor(77000); await p.getByText('C\'était comment ?').waitFor();
});
essai('séance oubliée plus de 2 heures : terminer à l\'heure de la dernière action', async p => {
  await lanceSeance(p, ['Cuisses']); await bouton(p, 'Valider la série 1 sur 2').click(); await p.evaluate(async h => { const { vive } = await import('/TSSR-/muscu/js/seance-vive.js'); vive.s.debut -= h; vive.s.action -= h; vive.s.exos[0].series[0].fin -= h; }, 3 * H); await O.touche(p, 'Revenir à l\'accueil, la séance continue'); await bouton(p, 'Reprendre la séance en cours').click(); await p.getByText('Séance restée ouverte').waitFor(); await bouton(p, /^Terminer à/).click(); await p.getByRole('heading', { name: 'Séance enregistrée' }).waitFor();
  const s = (await seances(p))[0]; assert.ok(s.fin - s.debut < 10 * 60000, String(s.fin - s.debut));
});
essai('échauffement : 5 minutes, puis une série légère par muscle, rien ne compte', async p => {
  await lanceSeance(p, ['Cuisses'], { chauffe: true, duree: '30 min' }); assert.equal(await p.locator('.s-exo h1').textContent(), 'Échauffement'); await O.touche(p, 'Démarrer les 5 minutes'); await p.clock.runFor(60000); assert.match(await p.locator('.s-geant').textContent(), /^(4:0[01]|3:59)$/);
  const n = (await p.evaluate(() => window.notes)).length; await p.clock.runFor(241000); await p.locator('.seance.a-toi').waitFor(); assert.ok((await p.evaluate(() => window.notes)).length >= n + 6, 'décompte et son de fin'); assert.match(await p.locator('.s-temps').textContent(), /^0:0\d.*reste 30/);
  await p.getByText('D\'abord, une série légère').waitFor(); const l = await p.locator('.s-legere').textContent(), but = await p.locator('.s-but').textContent(); assert.ok(parseFloat(l.replace(',', '.')) < parseFloat(/avec ([\d,]+)/.exec(but)[1].replace(',', '.')), l + ' / ' + but);
  await O.touche(p, 'C\'est fait'); await bouton(p, 'Valider la série 1 sur 2').click(); await O.touche(p, 'Passer le repos'); await bouton(p, 'Valider la série 2 sur 2').click(); await p.getByRole('button', { name: /^Bien/ }).click(); await O.touche(p, 'Passer le repos'); await bouton(p, 'Valider la série 1 sur 2').waitFor();
  await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Terminer la séance'); await O.touche(p, 'Terminer'); await p.getByRole('heading', { name: 'Séance enregistrée' }).waitFor(); const s = (await seances(p))[0]; assert.equal(s.exos.length, 1); assert.equal(s.exos[0].series.length, 2); assert.ok(s.fin - s.debut < 60000, 'l\'échauffement n\'allonge pas la séance');
});
essai('échauffement : le passer, l\'épaule qui sort avant de commencer, le réglage', async p => {
  await lanceSeance(p, ['Pectoraux', 'Cuisses'], { chauffe: true }); await O.touche(p, 'Mon épaule est sortie'); await O.touche(p, 'Oui, tout va bien'); await p.getByText('Sortie notée').waitFor(); await O.touche(p, 'Continuer'); assert.equal(await p.locator('.s-exo h1').textContent(), 'Échauffement');
  const e = (await docs(p, 'encours')).s; assert.equal(e.sorties, 1); assert.ok(!e.exos.some(x => x.sorti || x.passe)); assert.equal((await docs(p, 'sorties'))[0].exo, null); await O.touche(p, 'Passer l\'échauffement'); await O.touche(p, 'Passer cette série légère'); await bouton(p, /^Valider la série 1/).waitFor();
  await O.touche(p, 'Revenir à l\'accueil, la séance continue'); await O.onglet(p, 'Réglages'); await p.getByRole('switch', { name: /^Échauffement/ }).click(); await O.attends(async () => (await docs(p, 'reglages')).echauffement === false, 'réglage gardé');
});
essai('machine prise : la suivante d\'abord, un autre exercice, ou absente de la salle', async p => {
  await lanceSeance(p, ['Cuisses']); const nom = () => p.locator('.s-exo h1').textContent(), ids = async () => (await docs(p, 'encours')).s.exos.map(x => x.id), un = await nom(), avant = await ids();
  await O.touche(p, 'Machine prise'); await p.locator('dialog .ligne', { hasText: 'Faire la suivante d\'abord' }).click(); const deux = await nom(); assert.notEqual(deux, un); await O.attends(async () => (await ids())[1] === avant[0], 'échangés');
  await O.touche(p, /Machine prise|Changer/.test(await p.locator('.s-outils').textContent()) && await p.getByRole('button', { name: 'Machine prise' }).count() ? 'Machine prise' : 'Changer'); const choix = (await p.locator('dialog .ligne .corps').nth(1).textContent()).replace(/Cuisses$/, ''); await p.locator('dialog .ligne').nth(1).click(); await O.attends(async () => await nom() === choix, 'remplacé par ' + choix); assert.equal((await ids()).length, avant.length); assert.ok(!(await ids()).includes(avant[1]));
  await p.evaluate(async id => { const { vive } = await import('/TSSR-/muscu/js/seance-vive.js'), i = vive.s.exos.findIndex(x => x.id === id); vive.s.index = i; (await import('/TSSR-/muscu/js/ecrans/muscu/seance.js')).ecran(); }, avant[0]); await O.touche(p, 'Machine prise'); await p.locator('dialog .ligne', { hasText: 'Ma salle ne l\'a pas' }).click(); await p.getByText('Quoi faire à la place ?').waitFor(); await p.locator('dialog .ligne').first().click();
  await O.attends(async () => !(await ids()).includes(avant[0]), 'retirée de la séance'); assert.deepEqual((await docs(p, 'choixExos')).absents, [avant[0]]);
  await O.touche(p, 'Comment faire'); await p.locator('dialog .consigne').waitFor(); await O.touche(p, 'Noter mes réglages'); await p.getByLabel('Mes réglages').fill('Siège 5'); await O.touche(p, 'Enregistrer'); await p.locator('.s-note', { hasText: 'Siège 5' }).waitFor();
});
essai('sans code : échauffement repris, consigne et machine prise, mais aucun réglage ouvert', async p => {
  await lanceSeance(p, ['Cuisses'], { chauffe: true }); await O.touche(p, 'Démarrer les 5 minutes'); await p.clock.runFor(30000); await O.touche(p, 'Mettre en pause'); await p.clock.runFor(60000); await p.locator('.bouton.gros', { hasText: 'Reprendre' }).click(); await p.clock.runFor(1000); assert.match(await p.locator('.s-geant').textContent(), /^4:(2[89]|3[01])$/);
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(300); await p.reload(); await p.locator('.s-geant').waitFor(); assert.equal(await p.locator('.s-exo h1').textContent(), 'Échauffement'); await O.touche(p, 'Je suis prêt, commencer'); await O.touche(p, 'C\'est fait');
  const un = await p.locator('.s-exo h1').textContent(); await O.touche(p, 'Comment faire'); await p.locator('dialog .consigne').waitFor(); assert.equal(await p.getByRole('button', { name: 'Noter mes réglages' }).count(), 0, 'pas de réglage sans code'); await O.touche(p, 'J\'ai compris');
  await O.touche(p, 'Machine prise'); assert.ok(!await p.getByText('Ma salle ne l\'a pas').count(), 'pas de réglage sans code'); await p.locator('dialog .ligne', { hasText: 'Faire la suivante d\'abord' }).click(); await O.attends(async () => await p.locator('.s-exo h1').textContent() !== un, 'la suivante passe devant');
  await O.touche(p, 'Revenir à l\'accueil, la séance continue'); await p.getByRole('heading', { name: 'Ton code', exact: true }).waitFor();
});
essai('chrono de cardio', async p => { await p.getByRole('button', { name: 'Marche' }).click(); await O.touche(p, 'Lancer le chrono'); await O.touche(p, 'Démarrer le chrono'); await p.clock.runFor(185000); await O.touche(p, 'Mettre en pause'); await p.clock.runFor(60000); await bouton(p, 'Reprendre').click(); await p.clock.runFor(1000); await O.touche(p, 'Terminer'); await O.attends(async () => (await docs(p, 'encours')).s.exos[0].series.length, 'minutes enregistrées'); const e = await docs(p, 'encours'); assert.ok(Math.abs(e.s.exos[0].series[0].s - 186) <= 3, e.s.exos[0].series[0].s); });

// Fermeture brutale : le navigateur est tué, puis rouvert sur la même base.
async function fermeture(base) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'muscu-')); let a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }), p = a.page; await O.premierLancement(p); await lanceSeance(p, ['Cuisses']); await bouton(p, 'Valider la série 1 sur 2').click(); await p.waitForTimeout(900); const nom = await p.locator('.s-exo h1').textContent(); await a.ferme();
  a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }); p = a.page; await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-exo h1').textContent(), nom); assert.equal(await p.locator('.s-series button').count(), 1); assert.equal(await docs(p, 'profil'), null, 'les autres données restent fermées');
  await O.touche(p, 'Passer le repos'); await bouton(p, 'Valider la série 2 sur 2').click(); await O.touche(p, 'Revenir à l\'accueil, la séance continue'); await p.getByText('Ton code').waitFor(); await O.code(p, '493817'); await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-series button').count(), 2, 'ce qui a été fait sans code est gardé'); assert.equal((await docs(p, 'encours')).s.exos[0].series.length, 2);
  // 31 minutes plus tard : le code est demandé, et la séance est toujours là.
  await p.evaluate(async () => { const { lit, ecrit } = await import('/TSSR-/muscu/js/stockage/base.js'), e = await lit('entete', 'encours'); await ecrit(['entete'], m => { m.put({ ...e, vu: Date.now() - 31 * 60000 }, 'encours'); }); }); await a.contexte.close();
  a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }); p = a.page; await p.getByText('Ton code').waitFor(); assert.equal(await p.locator('.seance').count(), 0); await O.code(p, '493817'); await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-series button').count(), 2); await a.ferme(); fs.rmSync(d, { recursive: true, force: true });
}
(async () => {
  const seul = process.argv[3] || ''; let ko = seul === 'fermeture' ? 0 : await O.joue(essais, { moteur, seul });
  if (!seul || seul === 'fermeture') { const s = await O.serveur(); try { await fermeture(s.base); console.log('ok    fermeture brutale, reprise sans code pendant 30 minutes'); } catch (e) { ko++; console.log('ECHEC fermeture brutale\n      ' + e.message.slice(0, 600)); } s.ferme(); }
  process.exit(ko ? 1 : 0);
})();

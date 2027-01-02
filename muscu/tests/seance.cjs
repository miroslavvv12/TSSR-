// Séance en cours, dans un vrai navigateur : node muscu/tests/seance.cjs [chromium]
const O = require('./outils.cjs'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict');
const moteur = process.argv[2] || 'webkit', H = 3600000;
const essais = [], essai = (n, f) => essais.push([n, f]);
const bouton = (p, n) => p.getByRole('button', { name: n }).first();
const docs = (p, n) => p.evaluate(async n => { const { session } = await import('/TSSR-/muscu/js/session.js'); return session.docs?.lis(n) ?? null; }, n);
const seances = p => p.evaluate(async () => { const { toutesSeances } = await import('/TSSR-/muscu/js/ecrans/contexte.js'); return toutesSeances(); });
async function lanceSeance(p, muscles, { lieu = 'Salle', duree = 'Libre' } = {}) { await O.radio(p, lieu); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 500)); for (const m of muscles) await p.locator('.choix-muscles .muscle', { hasText: m }).click(); await O.radio(p, duree); await bouton(p, /Voir ma séance/).click(); await bouton(p, /^Démarrer/).click(); await p.locator('.seance').waitFor(); }

essai('une série, le repos, l\'avis, la suite', async p => {
  await lanceSeance(p, ['Cuisses']); await p.getByRole('button', { name: 'Charge : plus' }).click(); await bouton(p, 'Valider la série 1 sur 2').click();
  const s1 = await p.locator('.s-geant').textContent(); assert.match(s1, /^1:(30|29)$/); await p.clock.runFor(60000); assert.match(await p.locator('.s-geant').textContent(), /^0:(31|30|29|28)$/);
  await O.touche(p, '+ 15 s'); assert.match(await p.locator('.s-geant').textContent(), /^0:4\d$/); await p.clock.runFor(46000); await bouton(p, 'Valider la série 2 sur 2').click();
  const nom = await p.locator('.s-exo h1').textContent(); await p.getByRole('button', { name: /^Bien/ }).click(); assert.notEqual(await p.locator('.s-exo h1').textContent(), nom); assert.match(await p.locator('.s-etat').textContent(), /Repos/);
  await O.touche(p, 'Passer'); await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Terminer la séance'); await O.touche(p, 'Terminer'); await p.getByRole('heading', { name: 'Séance enregistrée' }).waitFor();
  const s = (await seances(p))[0]; assert.equal(s.exos.length, 1); assert.equal(s.exos[0].series.length, 2); assert.equal(s.exos[0].avis, 'bien'); assert.ok(s.exos[0].series[0].kg > 0); assert.ok((s.fin - s.debut) > 100000);
  assert.ok((await p.locator('.exo-fait .suite').textContent()).includes('Prochaine fois')); assert.ok((await p.evaluate(() => window.notes)).length >= 6, 'sons de fin de repos'); await O.touche(p, 'Terminé'); assert.equal(await docs(p, 'encours'), null);
});
essai('corriger et supprimer une série, changer, ajouter, revenir en arrière', async p => {
  await lanceSeance(p, ['Cuisses']); await bouton(p, 'Valider la série 1 sur 2').click(); await p.getByRole('button', { name: /^Série 1 : .*Corriger/ }).click(); await p.locator('dialog').getByRole('button', { name: 'Répétitions : moins' }).click(); await O.touche(p, 'Corriger');
  assert.match(await p.locator('.s-series button').first().textContent(), /× 14$/); await p.getByRole('button', { name: /^Série 1/ }).click(); await O.touche(p, 'Supprimer la série'); assert.equal(await p.locator('.s-series button').count(), 0);
  await O.touche(p, 'Passer'); const nom = await p.locator('.s-exo h1').textContent(); await bouton(p, 'Tous les exercices, terminer').click(); await O.touche(p, 'Changer'); await p.locator('.exo-ligne').nth(5).click(); await O.touche(p, 'Ajouter à ma séance'); assert.notEqual(await p.locator('.s-exo h1').textContent(), nom);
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
essai('chrono de cardio', async p => { await p.getByRole('button', { name: 'Marche' }).click(); await O.touche(p, 'Lancer le chrono'); await O.touche(p, 'Démarrer le chrono'); await p.clock.runFor(185000); await O.touche(p, 'Mettre en pause'); await p.clock.runFor(60000); await bouton(p, 'Reprendre').click(); await p.clock.runFor(1000); await O.touche(p, 'Terminer'); await O.attends(async () => (await docs(p, 'encours')).s.exos[0].series.length, 'minutes enregistrées'); const e = await docs(p, 'encours'); assert.ok(Math.abs(e.s.exos[0].series[0].s - 186) <= 3, e.s.exos[0].series[0].s); });

// Fermeture brutale : le navigateur est tué, puis rouvert sur la même base.
async function fermeture(base) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'muscu-')); let a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }), p = a.page; await O.premierLancement(p); await lanceSeance(p, ['Cuisses']); await bouton(p, 'Valider la série 1 sur 2').click(); await p.waitForTimeout(900); const nom = await p.locator('.s-exo h1').textContent(); await a.ferme();
  a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }); p = a.page; await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-exo h1').textContent(), nom); assert.equal(await p.locator('.s-series button').count(), 1); assert.equal(await docs(p, 'profil'), null, 'les autres données restent fermées');
  await O.touche(p, 'Passer'); await bouton(p, 'Valider la série 2 sur 2').click(); await O.touche(p, 'Revenir à l\'accueil, la séance continue'); await p.getByText('Ton code').waitFor(); await O.code(p, '493817'); await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-series button').count(), 2, 'ce qui a été fait sans code est gardé'); assert.equal((await docs(p, 'encours')).s.exos[0].series.length, 2);
  // 31 minutes plus tard : le code est demandé, et la séance est toujours là.
  await p.evaluate(async () => { const { lit, ecrit } = await import('/TSSR-/muscu/js/stockage/base.js'), e = await lit('entete', 'encours'); await ecrit(['entete'], m => { m.put({ ...e, vu: Date.now() - 31 * 60000 }, 'encours'); }); }); await a.contexte.close();
  a = await O.ouvre({ base, moteur, dossier: d, reducedMotion: 'reduce' }); p = a.page; await p.getByText('Ton code').waitFor(); assert.equal(await p.locator('.seance').count(), 0); await O.code(p, '493817'); await p.locator('.seance').waitFor(); assert.equal(await p.locator('.s-series button').count(), 2); await a.ferme(); fs.rmSync(d, { recursive: true, force: true });
}
(async () => {
  const s = await O.serveur(); let ko = 0; const seul = process.argv[3];
  const choisis = essais.filter(([n]) => !seul || n.includes(seul)), un = async ([n, f]) => { const a = await O.ouvre({ base: 'about:blank', moteur, reducedMotion: 'reduce' }); a.page.setDefaultTimeout(8000); try { await a.page.clock.install(); await a.page.goto(s.base); await O.premierLancement(a.page); await f(a.page); const e = a.erreurs.filter(x => !/Refused to apply a stylesheet/.test(x)); if (e.length) throw new Error(e.join(' | ')); console.log('ok    ' + n); } catch (e) { ko++; console.log('ECHEC ' + n + '\n      ' + e.message.slice(0, 500)); } finally { await a.ferme().catch(() => {}); } };
  for (let i = 0; i < choisis.length; i += 3) await Promise.all(choisis.slice(i, i + 3).map(un));
  if (!seul || seul === 'fermeture') try { await fermeture(s.base); console.log('ok    fermeture brutale, reprise sans code pendant 30 minutes'); } catch (e) { ko++; console.log('ECHEC fermeture brutale\n      ' + e.message.slice(0, 600)); }
  s.ferme(); console.log(ko ? ko + ' échec(s)' : 'tout est bon'); process.exit(ko ? 1 : 0);
})();

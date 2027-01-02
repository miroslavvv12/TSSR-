/* Muscu hors ligne. Portée : ce dossier seulement.
   Les fichiers sont rangés dans une base à part (« muscu-fichiers »), pas dans la réserve commune du navigateur :
   d'autres applis à la même adresse vident cette réserve quand elles se mettent à jour.
   Chaque fichier est comparé à son empreinte avant d'être accepté. Une nouvelle version ne remplace l'ancienne
   que sur demande, et l'ancienne reste là pour pouvoir y revenir.
   La liste ci-dessous est écrite par outils/empreintes.mjs. */
const V = /*LISTE*/{"version":"1.0.0","empreinte":"cb877baaa603","fichiers":{"css/0-jetons.css":"37c55061c75cb3d4adcacdc5c3bcc8ff6de48be00a830a3dbd3636240ff7a171","css/1-base.css":"508dd1867e4df5c7a1a01b41986240c27023ed8c7ebbaac833aa74d9162c8906","css/2-ecrans.css":"b68cbdab4f84384b821df32da8e5812da173a9a4425540dcf797555d6be25a6b","icones/icone-180.png":"f51d6953d4fc89dd4643e001168a5ba3a294cbaad873ec832d0bc5a1f5493592","icones/icone-192.png":"28d18a3a0364da14490291769266a6de6402ca461d6292d6d85d285ca309189a","icones/icone-512.png":"5d1586e1ef4d7ea0195066053f28fea6a0e44948fd3ba7a8e0933529f846b163","index.html":"5563576a47f14480b5fdf92077b95a9eb0737a867e59522e1eea95e15f2672de","js/amorce.js":"f93ecf74538ff143601a6f3499af7dc762e6c8cc9caf132868c5bc3d895823c8","js/appli.js":"c7a247be7d9b446cb54c762b45e5795844349c32869c218cdd671aec4210c72e","js/calculs/charge.js":"a65a6b45fed25affc8696f22a631ce0e1311a372fef58b0b1c903b779c543276","js/calculs/comprendre.js":"c28cea485f0c0a607ea7d52a671560fe2505d1dfa4ec789cf5e538ce65f8364e","js/calculs/dates.js":"c1dbb2749558e39124dfa04cd8d40be7bdb7e2581961942d7de04d8b237f8a39","js/calculs/epaule.js":"dccd8e3f5784505ff20ba3eb421c14bf5cb97e7b922358b876a0f7394057c507","js/calculs/hasard.js":"2489ab65bfb7572a486a4285e19d8d16399acfbd3507b017997985b11f1d58e8","js/calculs/ics.js":"d83fd97a5a119b61f21180684379eae8ce179e9820de7250c7cc51f3a162f790","js/calculs/nutrition.js":"2daf433100ff306e89cad8f1124c5858c01081d715d88eef280c1988eb5485a9","js/calculs/seance-en-cours.js":"fe9715c99000e189dcc82f3fb2f7b76102047c44fd7d7f3bd43f2904011e37b8","js/calculs/seances.js":"ca1f83a1aa455d25c61c44eb8e8a0714b852c2e944f81d06934c7d8ccca60578","js/calculs/semaine.js":"699150244ae8b08b420f9b9f7854def6979ba3b046d7fc9c0eabd321516f4c5b","js/calculs/suite.js":"b1e1144309fdeb9221111b6a57160d198655bb9ea6c8ab5b4dfe2edf8b1c9e1c","js/calculs/tirage.js":"77d05563f871b9ab149f2aa78e9690f642dea56a2d69e91105480ce6bf135416","js/donnees/ciqual.json":"1cf28fca392bb69b378e4c1072b0f355685fd410d510b39ec2a593b615009ba6","js/donnees/corrections.js":"35962c88df6fc033db18da461bca4e1cad811c36658ba4cbc3da8d8cd0dfb281","js/donnees/donnees.js":"0398c9bbd380ba5828277c61f4cef03134437e6672f1cac82307d1145b9ccbe1","js/ecrans/calories/journal.js":"fdb985166c34a83a45040f2dc2f2c4079c9fb5b26013e043bc0a1b586852d0d9","js/ecrans/code.js":"dfbb78e70aa6c136facb1b9485e8ed1139a27bbc10034d08732e67eb1d0240a3","js/ecrans/contexte.js":"c4907a471fe489ac5a09f382f2b98fe77c5acf7e02f4da7bbfcb5b1c07efbd00","js/ecrans/dom.js":"0672ef4e4882f4a014a78aea366979c53d5c2c3bdb23ec1f9bc68f080d6d2494","js/ecrans/glossaire.js":"1991f35b04fcb1d8953b3a9683625a339b65d9e9217f48496a302d1c26552462","js/ecrans/installation.js":"b0956c6dc4f21ce1be4252da53ba577ce030281bb233c44f3086130e968d17e6","js/ecrans/muscu/accueil.js":"05819b69eb50fad1b011c86b1d2e4d55b7a273a0ccb16020fd0fd60fa2b6bd95","js/ecrans/nouveau-code.js":"8c2dc32b950b6c0b1c6ec370b04468cbfc7192b372be12fc406e77142bc21254","js/ecrans/onglets.js":"50420bd78877046bdc9d2c4fa55657900ff69f819b11cb9611004e1b89b00516","js/ecrans/ouverture.js":"b1cfb6867000a45e8dd6d40530f5425e4c655f323ff50ad89299a9685742a5d6","js/ecrans/premier-lancement.js":"03cab1aad971ada0f5000355fb49d4e11c3f6e45fa873c296c135269b5fee20d","js/ecrans/progres/accueil.js":"52309d68baf7c736d851f9937647b82a4894c57b9f9e4ebab737887e9e3c4987","js/ecrans/reglages/accueil.js":"ef2c17293b14485486b7b1a678cc236cd7b09635585a6dc1dbdd21a368f056d1","js/ecrans/reglages/appli.js":"7bc7a5c0d04941456f3b8d70631a7e6fe13214229c8428ed48ba0f1b8f3f4c16","js/ecrans/reglages/exercices.js":"60f02063564f4375e6b7f51e5421a7590d20b07c34f76956dbc558e4b935879a","js/ecrans/reglages/profil.js":"7659b87a19bb4e647cf5985ee187f2830fca2fa04949fe5fc696e83f7299235e","js/ecrans/reglages/securite.js":"9e6013da721b4b6db84ce9f9458fbf3c6a7013f00ccd63b2f7ccc9a7f762d678","js/ecrans/sauvegardes.js":"0035a5d125c776203b3388e06ccc589ac9effc4761b001e8bfb4f30dd97a9014","js/ecrans/theme.js":"aa1733369959dcb56eb3f72a60ca97571558d8eab8eb619f20d032026d16daf9","js/hors-ligne.js":"141f8cda6e8df30be95c23f18292b6a47d5f6e2954f700d464cd0acfa7c82de2","js/securite/chiffrement.js":"58712900b09512e4f38559f804dacf1e145c651aab95c7e724f97e7d178d1e69","js/securite/codes.js":"e56404840e11819d1701e8436085115de83f610e8af957737ecd065fa8e7897b","js/securite/coffre.js":"fea24d7b33e982ebda3af7b508c7f7b6681fa5aaa5834c5880561a801b05eed1","js/securite/faceid.js":"4ebcb6f8539f4ebd0ba033c3f792bd121b3d776bd9c9ef4ebc1c2ffe224078f1","js/securite/octets.js":"fd1ad8c4ad64dee504ebc5e4e4f6533d0c60a3c780133721213fe55f45b2796b","js/securite/politique-verrou.js":"e1547068650a25a27bb3586557a1517b1d77ce7f70ab68c13252646083bd343b","js/session.js":"aa081e40a9f7de09f7fa797eb6daec089bcad2fa386aab055a6c8bd381f6c7c6","js/stockage/base.js":"4a35ffb73f9abf5e37aafd24d54107b0f7f8f96e2b94d044bbe9a03f8eb3ac3c","js/stockage/documents.js":"21ad5ef0510683009589aa484a5f468195638b99dcabb2cdc900eb07e575fb0d","js/stockage/migrations.js":"1fd14b15037905bffe5da5f239d5be9982b229594f1d06b26cec0789909b0820","js/stockage/sauvegarde.js":"145583d819936438926d31af97ca4545d01976df945faa693321a3a50443b2b1","js/stockage/schema.js":"ffda40a3b4d63e15e36413267d0b0170daa3949b8a5ec41e80839f2beec4af73","js/version.js":"473a1a496f5e9a31105db8bd7a09d6792f31b31a8834204727c5b65a1e9441c7","manifest.webmanifest":"ec95bf1f67a9d46728f75c9c2e176607725440bdd3c30c89e6db35dff2976102"}}/*FIN*/;

const BASE = new URL('./', self.location).href;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', bin: 'application/octet-stream' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' https://world.openfoodfacts.org; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types muscu; frame-ancestors 'none'";

/* ---- Base des fichiers ---- */
let ouverte = null;
const attend = r => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
function base() {
  if (!ouverte) {
    const r = indexedDB.open('muscu-fichiers', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fichiers'); r.result.createObjectStore('note'); };
    ouverte = attend(r).then(b => { b.onclose = b.onversionchange = () => { b.close(); ouverte = null; }; return b; });
    ouverte.catch(() => { ouverte = null; });
  }
  return ouverte;
}
const lit = async (m, cle) => attend((await base()).transaction(m).objectStore(m).get(cle));
async function ecrit(m, f) {
  const t = (await base()).transaction(m, 'readwrite');
  return new Promise((ok, non) => { t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error); f(t.objectStore(m)); });
}
const note = async () => (await lit('note', 'versions')) || {};
const poseNote = n => ecrit('note', m => m.put(n, 'versions'));

/* ---- Téléchargement vérifié ---- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async b => hex(await crypto.subtle.digest('SHA-256', b));
async function telecharge(chemin, attendu) {
  const r = await fetch(BASE + chemin, { cache: 'no-cache', credentials: 'omit', redirect: 'error' });
  if (!r.ok) throw new Error(chemin + ' : erreur ' + r.status);
  const b = await r.arrayBuffer();
  if (await sha(b) !== attendu) throw new Error(chemin + ' : contenu inattendu');
  return b;
}
async function range(chemin, attendu, autres) {
  const cle = V.empreinte + '|' + chemin, deja = await lit('fichiers', cle);
  if (deja && deja.sha === attendu) return;
  for (const e of autres) {
    const f = await lit('fichiers', e + '|' + chemin);
    if (f && f.sha === attendu) return ecrit('fichiers', m => m.put(f, cle));
  }
  const octets = await telecharge(chemin, attendu);
  await ecrit('fichiers', m => m.put({ sha: attendu, octets }, cle));
}
async function installe() {
  const n = await note(), autres = [n.courante, n.precedente].filter(e => e && e !== V.empreinte);
  const F = Object.entries(V.fichiers);
  for (let i = 0; i < F.length; i += 6) await Promise.all(F.slice(i, i + 6).map(([c, h]) => range(c, h, autres)));
  await ecrit('fichiers', m => m.put(V, V.empreinte + '|'));
  const d = await note();
  if (!d.courante) await poseNote({ courante: V.empreinte });
}
async function menage() {
  const n = await note(), garde = [V.empreinte, n.courante, n.precedente];
  const cles = await attend((await base()).transaction('fichiers').objectStore('fichiers').getAllKeys());
  await ecrit('fichiers', m => { for (const c of cles) if (!garde.includes(c.split('|')[0])) m.delete(c); });
}

/* ---- Réponses ---- */
function reponse(chemin, octets) {
  return new Response(octets, { headers: {
    'content-type': TYPES[chemin.split('.').pop()] || 'application/octet-stream', 'content-security-policy': CSP,
    'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin',
    'cross-origin-resource-policy': 'same-origin', 'permissions-policy': 'geolocation=(), microphone=(), camera=(self), payment=(), usb=()' } });
}
async function sert(chemin, page) {
  const n = await note().catch(() => ({})), e = n.courante || V.empreinte;
  const f = await lit('fichiers', e + '|' + chemin).catch(() => null);
  if (f) return reponse(chemin, f.octets);
  /* Un fichier a disparu du téléphone : on le reprend en ligne, seulement s'il est exactement celui attendu. */
  const liste = e === V.empreinte ? V : await lit('fichiers', e + '|').catch(() => null), h = liste && liste.fichiers[chemin];
  if (h) {
    try { const octets = await telecharge(chemin, h); await ecrit('fichiers', m => m.put({ sha: h, octets }, e + '|' + chemin)); return reponse(chemin, octets); }
    catch { return new Response('Fichier indisponible sans réseau.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
  }
  return page && chemin !== 'index.html' ? Response.redirect(BASE, 302) : new Response('', { status: 404 });
}

/* ---- Questions posées par la page ---- */
async function etat() {
  const n = await note(), liste = (await lit('fichiers', (n.courante || V.empreinte) + '|')) || V, manque = [];
  for (const c of Object.keys(liste.fichiers)) if (!(await lit('fichiers', liste.empreinte + '|' + c))) manque.push(c);
  const avant = n.precedente && await lit('fichiers', n.precedente + '|');
  return { version: liste.version, pret: !manque.length, nouvelle: n.courante !== V.empreinte && n.refusee !== V.empreinte ? V.version : null, precedente: avant ? avant.version : null };
}
async function applique() { const n = await note(); if (n.courante !== V.empreinte) await poseNote({ courante: V.empreinte, precedente: n.courante }); await self.skipWaiting(); return {}; }
async function revient() {
  const n = await note();
  if (!n.precedente || !(await lit('fichiers', n.precedente + '|'))) return { impossible: true };
  await poseNote({ courante: n.precedente, precedente: n.courante, refusee: n.courante });
  return {};
}

self.addEventListener('install', e => e.waitUntil(installe()));
self.addEventListener('activate', e => e.waitUntil(menage().then(() => self.clients.claim())));
self.addEventListener('message', e => {
  const f = { etat, applique, revient }[e.data], port = e.ports[0];
  if (f && port) e.waitUntil(f().then(r => port.postMessage(r), x => port.postMessage({ erreur: String(x && x.message) })));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  /* Aucun échange avec un autre site, ni avec le reste de cette adresse. */
  if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return e.respondWith(Response.error());
  const chemin = decodeURIComponent((u.origin + u.pathname).slice(BASE.length)) || 'index.html';
  e.respondWith(sert(chemin, e.request.mode === 'navigate'));
});

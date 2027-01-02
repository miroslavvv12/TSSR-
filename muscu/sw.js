/* Muscu hors ligne. Portée : ce dossier seulement.
   Les fichiers sont rangés dans une base à part (« muscu-fichiers »), pas dans la réserve commune du navigateur :
   d'autres applis à la même adresse vident cette réserve quand elles se mettent à jour.
   Chaque fichier est comparé à son empreinte avant d'être accepté. Une nouvelle version ne remplace l'ancienne
   que sur demande, et l'ancienne reste là pour pouvoir y revenir.
   La liste ci-dessous est écrite par outils/empreintes.mjs. */
const V = /*LISTE*/{"version":"1.0.1","empreinte":"c79adb6bb841","fichiers":{"css/0-jetons.css":"22999f6846e92bda5bb537ef620b1b85a11b2577dc1efd635ca7fa26317e56e5","css/1-base.css":"0fc7ddc390ab7b4d545dcf880dab448f6682cf1ed75b05330e372aabcd00213b","css/2-ecrans.css":"e96c036f3123a1b70df58582ae96c3e45a48d4eb124bc73949cba3135fcb8e9f","css/3-muscu.css":"a3915190bcbceb417af0b3e6535e9236c74b9a53a4d98cba17522b679e2ed3fd","css/4-calories.css":"829b024e5d19e4012deb43cb1055fa7e05afe2eacdc161227a379804b31c1f29","css/5-progres.css":"a9d7c32db7bc2f256d1f0ccf4911bce070029c52931c12227361c588b26d7a8d","icones/icone-180.png":"f51d6953d4fc89dd4643e001168a5ba3a294cbaad873ec832d0bc5a1f5493592","icones/icone-192.png":"28d18a3a0364da14490291769266a6de6402ca461d6292d6d85d285ca309189a","icones/icone-512.png":"5d1586e1ef4d7ea0195066053f28fea6a0e44948fd3ba7a8e0933529f846b163","index.html":"57e0368c12a9230d32bd2377ce176ec036d81f4b4204bf1504eb1e5b8432175a","js/amorce.js":"f93ecf74538ff143601a6f3499af7dc762e6c8cc9caf132868c5bc3d895823c8","js/appli.js":"23ed00a8c224e21440cd6186715c3bbddbfedf2c6966092b812bf7409d9e9b64","js/calculs/charge.js":"a65a6b45fed25affc8696f22a631ce0e1311a372fef58b0b1c903b779c543276","js/calculs/comprendre.js":"c28cea485f0c0a607ea7d52a671560fe2505d1dfa4ec789cf5e538ce65f8364e","js/calculs/courses.js":"9180f5c0e5e83392964259f65f05c2507985f2b4111d3bfa8d8689f7dce9b87e","js/calculs/dates.js":"c1dbb2749558e39124dfa04cd8d40be7bdb7e2581961942d7de04d8b237f8a39","js/calculs/depense.js":"5d6e2786033eebac2ee4e09b737c52ef4d254a96b151275b5d8b6d950604b152","js/calculs/ean.js":"a709a586b239fd5f2dc730fea622a7e73046639c9b2d5178187deb20791f6228","js/calculs/epaule.js":"dccd8e3f5784505ff20ba3eb421c14bf5cb97e7b922358b876a0f7394057c507","js/calculs/hasard.js":"2489ab65bfb7572a486a4285e19d8d16399acfbd3507b017997985b11f1d58e8","js/calculs/ics.js":"d83fd97a5a119b61f21180684379eae8ce179e9820de7250c7cc51f3a162f790","js/calculs/menus.js":"034ea1e25af030ee0d9b0381fb793dee04b769771545ac07654db52d7c0c22e2","js/calculs/nutrition.js":"2daf433100ff306e89cad8f1124c5858c01081d715d88eef280c1988eb5485a9","js/calculs/pdf.js":"825147cf9f207c02e3c3a907c3f505ed967469417e3c8b0f354d26960ef13c9e","js/calculs/resume.js":"316b2a0353c7a23afdf1341ef48e586909508ae7bb0f32d9de064933e0f64572","js/calculs/seance-en-cours.js":"6fbfc34b10a8110d30e1c2abc2c668b63d300eb2a5e8e2bffee241cfe1785148","js/calculs/seances.js":"6f831ef47db0b70572bb348fae178fb4dfe947ccdedd136407e02c5cc3676a71","js/calculs/semaine.js":"699150244ae8b08b420f9b9f7854def6979ba3b046d7fc9c0eabd321516f4c5b","js/calculs/suite.js":"b1e1144309fdeb9221111b6a57160d198655bb9ea6c8ab5b4dfe2edf8b1c9e1c","js/calculs/tirage.js":"32b55394d812ea7e76536d3f740334e999931370ba2fdf814dcfce8e3f9fa04f","js/donnees/SOURCES.md":"9dc4169ca7eb2c6648968f97f98f6a865dadae033a0039a74b92dc2dce0538a9","js/donnees/ciqual.json":"1cf28fca392bb69b378e4c1072b0f355685fd410d510b39ec2a593b615009ba6","js/donnees/corps.bin":"de2c007318d80b8795903e5f2c16f649c986cdac1fa75c23135d1537ed55395b","js/donnees/corrections.js":"35962c88df6fc033db18da461bca4e1cad811c36658ba4cbc3da8d8cd0dfb281","js/donnees/donnees.js":"0398c9bbd380ba5828277c61f4cef03134437e6672f1cac82307d1145b9ccbe1","js/ecrans/calories/aliment-perso.js":"952825c9087b38869b192e6068aec3dbb63c20fb32db90ae2fcddce1a04f55aa","js/ecrans/calories/analyse.js":"5e627a2633b867088ced149a2fe7fac67283710a5402974b48cdefb4b4c3a1a6","js/ecrans/calories/code-barres.js":"9515b7183b3194374d4efd670bf69991bb0f1f7e5a31f42d746ced19654b7a2a","js/ecrans/calories/commun.js":"2e813f3caf05e142bd306a7e72d01c1160e922b1f44db17b07358eb43ae2c869","js/ecrans/calories/courses.js":"75bb511861b02fc738c46d77f099cc66aa44a53dbd9063a74158c7c4683b115f","js/ecrans/calories/journal.js":"9073617836a971674d3d933741984c3ba1039dcefd6e09ba18a8209883570800","js/ecrans/calories/menus.js":"6890565f09c0eb2bde8a7014749beaa4dbb744f46577b19d7232a7946357e653","js/ecrans/calories/mon-calcul.js":"4879f5c2d965646123dee7255ebbb14dc1c87b874f1748b7bdae7453c562c3fc","js/ecrans/calories/quantite.js":"fd5336c2930837e9bb0bf4c8c1fade92d733472a5041ec7cce0139680c8ef437","js/ecrans/calories/recettes.js":"eff54c5ed77bd775715809bf35cc65615b7644ce90aaa8b72e915c30621a82f3","js/ecrans/calories/recherche.js":"63fb57db5a66ae73ed7c4e7a245bbe3dc3e5c86cfb48e9108a63e48fcfd85c1f","js/ecrans/code.js":"dfbb78e70aa6c136facb1b9485e8ed1139a27bbc10034d08732e67eb1d0240a3","js/ecrans/contexte.js":"ede5ce40fd5465437d653cdff5b7beb229fea0a09263342ff94d7645a25943e4","js/ecrans/dom.js":"d691d3cf8e13dc4e9dd379b7d1a9b1612e9d6f0c09fa16d08e57b2235a9a7069","js/ecrans/epaule.js":"6b493119120580d0c20db3556cb5da1880b8499a90b5c22f71f57cb3367ac449","js/ecrans/formats.js":"55a9c97d3f01bafc8ec28e9af68c1744ed18bdda8aa5871b34f46736bd491bcb","js/ecrans/glossaire.js":"53e1c80accf259dce490a0b5994cacfe414a55c2b321f53cc4caf590c958c658","js/ecrans/installation.js":"b0956c6dc4f21ce1be4252da53ba577ce030281bb233c44f3086130e968d17e6","js/ecrans/muscu/accueil.js":"3c22456c3f6d91f64fbf7319c9fbde524623eeb7e179f2cd5e24f6ee8db56a7f","js/ecrans/muscu/apercu.js":"70ff06d69a193bdbe1ed1f07ad2c1038b9bbf95adf197ff266c59d864b14ccc7","js/ecrans/muscu/bilan.js":"f95839ad70b6acb25296da60e3eacc307b164abe764538b93a42f1cd4142cf88","js/ecrans/muscu/catalogue.js":"0f561c42ad998feea49205499fbaf91c7a4b3e47af0458162f8bd365ac0b9667","js/ecrans/muscu/conseil.js":"0f85189b2d081a194cc3e3dd3a8c08a1237a3c20b2d91ec757a99d0f6d50a09f","js/ecrans/muscu/corps.js":"309fb2441bd5c92d290329ee0114053e65f410e8987f94cc0d16a2d05ceff850","js/ecrans/muscu/exo-perso.js":"cd25c7491542fae93b57b16501d1bf68c5d7fe6463dc909e9845f09fa396d09e","js/ecrans/muscu/fiche.js":"5609d6c6d722c90660156eeaf2db8b5d01b240d20c3304f76fc65dee44f18608","js/ecrans/muscu/modeles.js":"02705f9aa7584fb1f958d507950d75d071cf46f941b25f9f7fa6a0a154af71ef","js/ecrans/muscu/seance.js":"3e79da74bbffe40ed8e985df0d3e458d5d7b35af71c418a7947227ba306e8ce0","js/ecrans/muscu/semaine.js":"4548524ccae46ca9b5669c3d37de56c976c5963cc5473aee9cf97bd5696f0fb7","js/ecrans/nouveau-code.js":"8c2dc32b950b6c0b1c6ec370b04468cbfc7192b372be12fc406e77142bc21254","js/ecrans/onglets.js":"50420bd78877046bdc9d2c4fa55657900ff69f819b11cb9611004e1b89b00516","js/ecrans/ouverture.js":"b1cfb6867000a45e8dd6d40530f5425e4c655f323ff50ad89299a9685742a5d6","js/ecrans/premier-lancement.js":"03cab1aad971ada0f5000355fb49d4e11c3f6e45fa873c296c135269b5fee20d","js/ecrans/progres/accueil.js":"9e32b89ec39b135b9aeaa3b26b08ff9fbc2c887cf43a13ffbf8ca4d3aa9d2f0d","js/ecrans/progres/courbes.js":"a3ba5375166d03cf1284b49660f7915e66ebf4512fbc6577fa1ab8bf3633c03c","js/ecrans/progres/resume.js":"a3f43b6dca76dad98a4ed29d3f4c7e4e47f6dee1ee37188174fbcd783baa727a","js/ecrans/progres/seance-passee.js":"88bc9e7155ea4f4857c79fbfc58997a0cf38d1ee57ffaafec4e1a133b4462606","js/ecrans/rappels.js":"f918713f97175ec62db5c48c41f82ca7f9d5a01d0adbec2e8087bc365c873569","js/ecrans/reglages/accueil.js":"be19f869ce269ac11cf0c03e0371306b9c0a74dfd8d616aed249e110d7c9e35e","js/ecrans/reglages/appli.js":"448e9ce98ad239b6eeb61fd5634fb60fd52367e8d7342952ac84cd9c70103148","js/ecrans/reglages/exercices.js":"60f02063564f4375e6b7f51e5421a7590d20b07c34f76956dbc558e4b935879a","js/ecrans/reglages/profil.js":"7659b87a19bb4e647cf5985ee187f2830fca2fa04949fe5fc696e83f7299235e","js/ecrans/reglages/repas.js":"de91c272b8f6eca7a331e05c510b3803a4310c1416dc3de625b48b9e4eeca014","js/ecrans/reglages/salle.js":"131fa923e9e14b995275a689869a9e7b81f424cb744f417d30e9071d6f2d04dc","js/ecrans/reglages/securite.js":"9e6013da721b4b6db84ce9f9458fbf3c6a7013f00ccd63b2f7ccc9a7f762d678","js/ecrans/sauvegardes.js":"0035a5d125c776203b3388e06ccc589ac9effc4761b001e8bfb4f30dd97a9014","js/ecrans/theme.js":"aa1733369959dcb56eb3f72a60ca97571558d8eab8eb619f20d032026d16daf9","js/hors-ligne.js":"141f8cda6e8df30be95c23f18292b6a47d5f6e2954f700d464cd0acfa7c82de2","js/produits.js":"2a60c935a8d4541393b37e5b1aecb4f95785218feae70823e40b2bddacbcfe46","js/seance-vive.js":"f5d6cf173c16832e22688ac8528dfa0d30d6c3515863889a6e44086e354e6e65","js/securite/chiffrement.js":"58712900b09512e4f38559f804dacf1e145c651aab95c7e724f97e7d178d1e69","js/securite/codes.js":"e56404840e11819d1701e8436085115de83f610e8af957737ecd065fa8e7897b","js/securite/coffre.js":"fea24d7b33e982ebda3af7b508c7f7b6681fa5aaa5834c5880561a801b05eed1","js/securite/faceid.js":"4ebcb6f8539f4ebd0ba033c3f792bd121b3d776bd9c9ef4ebc1c2ffe224078f1","js/securite/octets.js":"fd1ad8c4ad64dee504ebc5e4e4f6533d0c60a3c780133721213fe55f45b2796b","js/securite/politique-verrou.js":"e1547068650a25a27bb3586557a1517b1d77ce7f70ab68c13252646083bd343b","js/session.js":"aa081e40a9f7de09f7fa797eb6daec089bcad2fa386aab055a6c8bd381f6c7c6","js/sons.js":"9dc544c18a12a8279864b57a80402a9ed1087f1d5432be93314a6eb0ea0aafaa","js/stockage/base.js":"4a35ffb73f9abf5e37aafd24d54107b0f7f8f96e2b94d044bbe9a03f8eb3ac3c","js/stockage/documents.js":"21ad5ef0510683009589aa484a5f468195638b99dcabb2cdc900eb07e575fb0d","js/stockage/migrations.js":"1fd14b15037905bffe5da5f239d5be9982b229594f1d06b26cec0789909b0820","js/stockage/sauvegarde.js":"145583d819936438926d31af97ca4545d01976df945faa693321a3a50443b2b1","js/stockage/schema.js":"ec0356cf385d514f700f225c062abc5b8dcf56c07a87555a730890f06c1ed920","js/trois/cadre.js":"daf6f13f92101810cbf03aad397f2e1fbed2ca9f67ef6b9c4cc9a10356111bd6","js/trois/gestes.js":"1fbf1e0bd032b573df1742c0adae0d1d6004d234e3c3f82caff136316d5df900","js/trois/materiel.js":"bddec05c4d84c2819a5fa56e4c6e1cf8687d223962b05bcb86fd4d60db5e354d","js/trois/maths.js":"87ea98fbb83b947da886c2490046f5059955a6cc10e128f2799c570f9918ab07","js/trois/plat.js":"0a8b2a72acdf896bcdd514341d453b7ef8b96f99b62150dd1d9e1033c6eaed0b","js/trois/poses-bas.js":"8540cf2412dadd9b6028df034b4586aac4dafcfa6ce9ac66798b25256f0ca847","js/trois/poses-haut.js":"cd7695bc138f59ed3595d8b51c19a98de5147225bff5097516c91e14150383f3","js/trois/poses-libres.js":"01a90c61050a6a51571873053d274ac409f17060fd7b17eff846aae3a7a6def0","js/trois/rendu.js":"5fd622a20351a5c60a235db2cd47c61eea5fa63cdce62cc6c7cfed6789d1dcb8","js/trois/squelette.js":"9802c92fc67084f0f41f30dcf7f9b5b769cc957705ad4a14b6892eb179f7f46d","js/trois/toucher.js":"1f08a530e3d9590db1d2ed9b5025452682ae58f6194e6d4718a071a1eebc5969","js/trois/vue.js":"1c169a22e718654b83578b7d5ed07b91b3fa850e22aede030f0ef120fc3ccbb4","js/version.js":"cec36f4f95e7195daea4bdd68d1a40935447850f11111549ad6c0c4ccd402c1f","manifest.webmanifest":"ec95bf1f67a9d46728f75c9c2e176607725440bdd3c30c89e6db35dff2976102"}}/*FIN*/;

const BASE = new URL('./', self.location).href;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', bin: 'application/octet-stream' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' https://world.openfoodfacts.org; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types muscu; frame-ancestors 'none'";
const PRODUIT = /^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/\d{8,14}\.json\?fields=[a-z_,]+$/;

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
  /* Un seul échange permis avec un autre site : la fiche d'un produit, à partir du numéro de son code-barres. */
  if (e.request.method === 'GET' && PRODUIT.test(u.href)) return;
  /* Rien d'autre ne sort, ni vers un autre site, ni vers le reste de cette adresse. */
  if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return e.respondWith(Response.error());
  const chemin = decodeURIComponent((u.origin + u.pathname).slice(BASE.length)) || 'index.html';
  e.respondWith(sert(chemin, e.request.mode === 'navigate'));
});

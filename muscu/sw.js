/* Muscu hors ligne. Portée : ce dossier seulement.
   Les fichiers sont rangés dans une base à part (« muscu-fichiers »), pas dans la réserve commune du navigateur :
   d'autres applis à la même adresse vident cette réserve quand elles se mettent à jour.
   Chaque fichier est comparé à son empreinte avant d'être accepté. Une nouvelle version ne remplace l'ancienne
   que sur demande, et l'ancienne reste là pour pouvoir y revenir.
   La liste ci-dessous est écrite par outils/empreintes.mjs. */
const V = /*LISTE*/{"version":"1.3.0","empreinte":"d90d48b72ad3","fichiers":{"css/0-jetons.css":"22999f6846e92bda5bb537ef620b1b85a11b2577dc1efd635ca7fa26317e56e5","css/1-base.css":"80a316cb307b6529bc688b341fe533275199cfd01b6fbe58b7713fdba5816cd7","css/2-ecrans.css":"e96c036f3123a1b70df58582ae96c3e45a48d4eb124bc73949cba3135fcb8e9f","css/3-muscu.css":"d9d9e532705543c34993a95f69aaf6f8b9e74ed5b3fe5bfa4929a1f0e12d19ab","css/4-calories.css":"4681a47c8817900fa959a3ebd29b401a14cc59a170755c6f9a62cabfd37e09f5","css/5-progres.css":"269fcfe834a7a2087cc39dab7e13969e04de05148281e0a19a5be26784fd3b95","icones/icone-180.png":"f51d6953d4fc89dd4643e001168a5ba3a294cbaad873ec832d0bc5a1f5493592","icones/icone-192.png":"28d18a3a0364da14490291769266a6de6402ca461d6292d6d85d285ca309189a","icones/icone-512.png":"5d1586e1ef4d7ea0195066053f28fea6a0e44948fd3ba7a8e0933529f846b163","index.html":"57e0368c12a9230d32bd2377ce176ec036d81f4b4204bf1504eb1e5b8432175a","js/amorce.js":"f93ecf74538ff143601a6f3499af7dc762e6c8cc9caf132868c5bc3d895823c8","js/appli.js":"23ed00a8c224e21440cd6186715c3bbddbfedf2c6966092b812bf7409d9e9b64","js/calculs/bilan-semaine.js":"f96f2b3985f72fbec349e2732b19e8a423e919f30019fb18ef94d2d4e83a0309","js/calculs/charge.js":"1577f450165cd29205307e583e10cba1f5699b46aa74a7116b8a821e99b5173d","js/calculs/comprendre.js":"4e4f79d26d74bc5764c26f6f4c5d38611ea3bd30cef15596b0c72ca73138962f","js/calculs/courses.js":"9180f5c0e5e83392964259f65f05c2507985f2b4111d3bfa8d8689f7dce9b87e","js/calculs/dates.js":"c1dbb2749558e39124dfa04cd8d40be7bdb7e2581961942d7de04d8b237f8a39","js/calculs/depense.js":"5d6e2786033eebac2ee4e09b737c52ef4d254a96b151275b5d8b6d950604b152","js/calculs/ean.js":"a709a586b239fd5f2dc730fea622a7e73046639c9b2d5178187deb20791f6228","js/calculs/epaule.js":"dccd8e3f5784505ff20ba3eb421c14bf5cb97e7b922358b876a0f7394057c507","js/calculs/force.js":"e845275e94934f11f95f823dd05d23a2b070f549bc7242c498d98c89a2dded6f","js/calculs/hasard.js":"2489ab65bfb7572a486a4285e19d8d16399acfbd3507b017997985b11f1d58e8","js/calculs/ics.js":"d83fd97a5a119b61f21180684379eae8ce179e9820de7250c7cc51f3a162f790","js/calculs/menus.js":"034ea1e25af030ee0d9b0381fb793dee04b769771545ac07654db52d7c0c22e2","js/calculs/nutrition.js":"bb0647e4ea13868b3b7600bf135ebe26b83181c13ab5b670e9d6ebaaff60775b","js/calculs/objectif.js":"887b31f01b0266c13c15ceb7c5e26c14d88b9e3eabc5ffd482fb944abd883fb5","js/calculs/pdf.js":"825147cf9f207c02e3c3a907c3f505ed967469417e3c8b0f354d26960ef13c9e","js/calculs/repartition.js":"dda631e86742d2115ad302f89b57c4b7ec939e4642583a69f2021655776c791b","js/calculs/resume.js":"316b2a0353c7a23afdf1341ef48e586909508ae7bb0f32d9de064933e0f64572","js/calculs/seance-en-cours.js":"5f2d1e93f19f38e6101d9d5977154e06853c51065f6434d75a714dda3f8f71ea","js/calculs/seances.js":"0d00536dd8d2fac126ed71e67e7f1ceee4fad8b598a0b226e31abaa2487a2f92","js/calculs/semaine.js":"80c2852aff0b5967a2ec271de456de91fc8e3b655507257b7db035d62d3d33dc","js/calculs/suite.js":"b1e1144309fdeb9221111b6a57160d198655bb9ea6c8ab5b4dfe2edf8b1c9e1c","js/calculs/tableur.js":"ed76f5d7f16a01fe72e4a580a0f590f7d9e2a70db82393a1e719e8a74231027a","js/calculs/tirage.js":"5a293ea9ffc79ee55b8063fc7dc16c3ef3bf0c155b3282ee3ea25766adcf53ff","js/donnees/SOURCES.md":"f255de0ebe2c496af21f0aecd3c187160f31184322a355bd48890bf9369f98e4","js/donnees/ciqual.json":"1cf28fca392bb69b378e4c1072b0f355685fd410d510b39ec2a593b615009ba6","js/donnees/corps.bin":"de2c007318d80b8795903e5f2c16f649c986cdac1fa75c23135d1537ed55395b","js/donnees/corrections.js":"a0c66d0a1052271b205299d10cdbcc9a697e29ce3ceab41fb022bd2258d0b33a","js/donnees/donnees.js":"0398c9bbd380ba5828277c61f4cef03134437e6672f1cac82307d1145b9ccbe1","js/donnees/plats.js":"6bb22bb13574806cba95db67985f6607f798b0f1d2f4b283041d60ede0b7040e","js/donnees/preferences.js":"4fb58c3a658142eb1420c3749ff067f973340e944e78b5e4f6abb1298cb7b1ff","js/ecrans/calories/aliment-perso.js":"952825c9087b38869b192e6068aec3dbb63c20fb32db90ae2fcddce1a04f55aa","js/ecrans/calories/analyse.js":"1fbd55ffc2115d4c62ff3ae72edafefb254426fc51bf5f30014981f5d25c77e4","js/ecrans/calories/code-barres.js":"9515b7183b3194374d4efd670bf69991bb0f1f7e5a31f42d746ced19654b7a2a","js/ecrans/calories/commun.js":"3c047956b46aeb3ab9acd6ad3c943890820a0f6a7e04d5cfbe6b603f3b88ade4","js/ecrans/calories/courses.js":"75bb511861b02fc738c46d77f099cc66aa44a53dbd9063a74158c7c4683b115f","js/ecrans/calories/journal.js":"d41670225c762c0ddf27bb5c0f9b157fc53a8546e3887b2855d0ae7d0b81ced9","js/ecrans/calories/menus.js":"6890565f09c0eb2bde8a7014749beaa4dbb744f46577b19d7232a7946357e653","js/ecrans/calories/mon-calcul.js":"568f7ecbf58d41c5a7a2f06a5dfc6334d3dba1e359347662ff0da39314dddc32","js/ecrans/calories/quantite.js":"fd5336c2930837e9bb0bf4c8c1fade92d733472a5041ec7cce0139680c8ef437","js/ecrans/calories/recettes.js":"eff54c5ed77bd775715809bf35cc65615b7644ce90aaa8b72e915c30621a82f3","js/ecrans/calories/recherche.js":"63fb57db5a66ae73ed7c4e7a245bbe3dc3e5c86cfb48e9108a63e48fcfd85c1f","js/ecrans/code.js":"dfbb78e70aa6c136facb1b9485e8ed1139a27bbc10034d08732e67eb1d0240a3","js/ecrans/contexte.js":"833bf1be0460337cbabece386175adda8b78d98ec988c201f8c20dfe7eef1700","js/ecrans/dom.js":"a0d967b5f58318bdf60b2f44685f6f39bfe989fdc629f403b0d4f6de61bc8456","js/ecrans/epaule.js":"6b493119120580d0c20db3556cb5da1880b8499a90b5c22f71f57cb3367ac449","js/ecrans/formats.js":"4697f69ae431a65b6e204fcb18db2162a79d94dfea16f09f55e53b391d351498","js/ecrans/glossaire.js":"659ced3dac9a83f181e4c3755b2d9d26a51b4f8820f9479b9a44b153823209f2","js/ecrans/installation.js":"b0956c6dc4f21ce1be4252da53ba577ce030281bb233c44f3086130e968d17e6","js/ecrans/muscu/accueil.js":"08f0ea7e221f3917116262303c6640bbeb38050db50855d6d1a9c8d55b55781b","js/ecrans/muscu/apercu.js":"6ff594ce47577a2d4b53504449a54a0403e6e2bb1c5f5640133d48407ccfb654","js/ecrans/muscu/bilan.js":"1c28913465cc4fc80016c578b2a14af332bb65a6d6c54b5df418f2e3e047c421","js/ecrans/muscu/catalogue.js":"5fb4b05d27479cf26c9e5cc3cd2d494b5d0aa28dc56d2e1d244146d30f0d9645","js/ecrans/muscu/conseil.js":"fe2695a661c13d504aff1d0b2d90e0e651ff9c3eedbd16211d9670e26db815af","js/ecrans/muscu/corps.js":"309fb2441bd5c92d290329ee0114053e65f410e8987f94cc0d16a2d05ceff850","js/ecrans/muscu/exo-perso.js":"b19f7a63803b0825e15574503f872b5c96d52b8165aa2315551dd09ebccbcb0d","js/ecrans/muscu/fiche.js":"cbc3f69cd398e254c164cb66f29c8de649240c30a47f35911ca1f63b8ec6ca21","js/ecrans/muscu/guide.js":"e5e78e598516c0be67a6c63e937b7fe0a4331f7c01a788becfe9d647022d7d4a","js/ecrans/muscu/machine.js":"59ebd1af8ea687c79e13a00f1a2f2a77380934fac4a3b776db79e5af5233df88","js/ecrans/muscu/modeles.js":"f59ba4470969c4a80fdb479b0724e2b90965683818c336f6f542785e5d762232","js/ecrans/muscu/reglette.js":"057a91a65bc88f53f81ea1b1d95d4af5d14e08e4afbdb4cf81327d28351a41a0","js/ecrans/muscu/seance-aides.js":"db4bc999489442d476faf03dbe28d206cf02f4a7fa474caeae6852e7aec23769","js/ecrans/muscu/seance.js":"14441f2a215a05877e22c40a2bc1a65b04d503fd9571fdce701abfe3995f6a0c","js/ecrans/muscu/semaine.js":"2fa59441557508b3e564b36936d4bad9e1849ec83cb71f7c058854aa31f8ff4e","js/ecrans/nouveau-code.js":"8c2dc32b950b6c0b1c6ec370b04468cbfc7192b372be12fc406e77142bc21254","js/ecrans/onglets.js":"50420bd78877046bdc9d2c4fa55657900ff69f819b11cb9611004e1b89b00516","js/ecrans/ouverture.js":"b1cfb6867000a45e8dd6d40530f5425e4c655f323ff50ad89299a9685742a5d6","js/ecrans/premier-lancement.js":"8d6358872dcb61d23b53cf2cedf2562b1fdf24bd93383682874c35ed2b754384","js/ecrans/progres/accueil.js":"9a85c4d883d64fa70852f70ebe8d817c716a48de21bd6c671cbc7353a2a9c4e6","js/ecrans/progres/courbes.js":"a3ba5375166d03cf1284b49660f7915e66ebf4512fbc6577fa1ab8bf3633c03c","js/ecrans/progres/resume.js":"3a4f44653eefef4d799c7470fd666547a7b7846485ae65626b323e7f5ec06dc7","js/ecrans/progres/seance-passee.js":"215aa7d6a6a846ae3f173cc86e02b1ed18c2850a54397ddbc4526812db7a67a8","js/ecrans/progres/semaine.js":"a261ce7f8e08c2fdda248e15b6f54e13c2bb708bd0421a7ee65d9234d0cf9b7a","js/ecrans/rappels.js":"f918713f97175ec62db5c48c41f82ca7f9d5a01d0adbec2e8087bc365c873569","js/ecrans/reglages/accueil.js":"ff8e5017720fb48b60f58c32a6bea52910602c8de7233bcbe72cc0f580c69141","js/ecrans/reglages/appli.js":"e75b933f2f26ff8b97096353940ac8f1ba922a6a70ba6dc03362bfb0231f3d9b","js/ecrans/reglages/entrainement.js":"0ba3e77b5ea8e5494136f8ad92e8550ab2435b49ce19c22b9c2d7d010cfe825e","js/ecrans/reglages/exercices.js":"075f88d3c7cc50b7b60d8a8edc7250473ccb7780cde1f93fd83ed00cbe184ff3","js/ecrans/reglages/profil.js":"87dfa8c6ed2976d4357829c73314bd6b0a12883f08806c5a51508fcc1873b267","js/ecrans/reglages/repas.js":"d936102b041a644d8d80a9366db32462183215df63db00c669c49e49892a4d52","js/ecrans/reglages/salle.js":"131fa923e9e14b995275a689869a9e7b81f424cb744f417d30e9071d6f2d04dc","js/ecrans/reglages/securite.js":"9e6013da721b4b6db84ce9f9458fbf3c6a7013f00ccd63b2f7ccc9a7f762d678","js/ecrans/sauvegardes.js":"0035a5d125c776203b3388e06ccc589ac9effc4761b001e8bfb4f30dd97a9014","js/ecrans/theme.js":"aa1733369959dcb56eb3f72a60ca97571558d8eab8eb619f20d032026d16daf9","js/hors-ligne.js":"b3b0cca0551099b171f5c0173d762685f591decb28ab99e071191dd4cf0a8bff","js/produits.js":"2a60c935a8d4541393b37e5b1aecb4f95785218feae70823e40b2bddacbcfe46","js/seance-vive.js":"57b632851c8078010453c95db905c6ad0f98ab7eef2b3331a36d8ff08755eb1a","js/securite/chiffrement.js":"58712900b09512e4f38559f804dacf1e145c651aab95c7e724f97e7d178d1e69","js/securite/codes.js":"e56404840e11819d1701e8436085115de83f610e8af957737ecd065fa8e7897b","js/securite/coffre.js":"fea24d7b33e982ebda3af7b508c7f7b6681fa5aaa5834c5880561a801b05eed1","js/securite/faceid.js":"4ebcb6f8539f4ebd0ba033c3f792bd121b3d776bd9c9ef4ebc1c2ffe224078f1","js/securite/octets.js":"fd1ad8c4ad64dee504ebc5e4e4f6533d0c60a3c780133721213fe55f45b2796b","js/securite/politique-verrou.js":"e1547068650a25a27bb3586557a1517b1d77ce7f70ab68c13252646083bd343b","js/session.js":"9625b17ee1a067ff90127be8cdf6bc9c35c8df962a6d2fc594d9932930071b7a","js/sons.js":"9dc544c18a12a8279864b57a80402a9ed1087f1d5432be93314a6eb0ea0aafaa","js/stockage/base.js":"4a35ffb73f9abf5e37aafd24d54107b0f7f8f96e2b94d044bbe9a03f8eb3ac3c","js/stockage/documents.js":"21ad5ef0510683009589aa484a5f468195638b99dcabb2cdc900eb07e575fb0d","js/stockage/migrations.js":"6936f1ffb6c13344e7da50ba87a5e7dc6155795918bbab96fbe0288d776c1460","js/stockage/sauvegarde.js":"145583d819936438926d31af97ca4545d01976df945faa693321a3a50443b2b1","js/stockage/schema.js":"c372ec934940a55b49bf9836b8f23b8d817f851bffa61de50500ebe6dc359c7b","js/trois/cadre.js":"daf6f13f92101810cbf03aad397f2e1fbed2ca9f67ef6b9c4cc9a10356111bd6","js/trois/gestes.js":"1fbf1e0bd032b573df1742c0adae0d1d6004d234e3c3f82caff136316d5df900","js/trois/materiel.js":"bddec05c4d84c2819a5fa56e4c6e1cf8687d223962b05bcb86fd4d60db5e354d","js/trois/maths.js":"87ea98fbb83b947da886c2490046f5059955a6cc10e128f2799c570f9918ab07","js/trois/plat.js":"0a8b2a72acdf896bcdd514341d453b7ef8b96f99b62150dd1d9e1033c6eaed0b","js/trois/poses-bas.js":"8540cf2412dadd9b6028df034b4586aac4dafcfa6ce9ac66798b25256f0ca847","js/trois/poses-haut.js":"cd7695bc138f59ed3595d8b51c19a98de5147225bff5097516c91e14150383f3","js/trois/poses-libres.js":"01a90c61050a6a51571873053d274ac409f17060fd7b17eff846aae3a7a6def0","js/trois/rendu.js":"5fd622a20351a5c60a235db2cd47c61eea5fa63cdce62cc6c7cfed6789d1dcb8","js/trois/squelette.js":"9802c92fc67084f0f41f30dcf7f9b5b769cc957705ad4a14b6892eb179f7f46d","js/trois/toucher.js":"1f08a530e3d9590db1d2ed9b5025452682ae58f6194e6d4718a071a1eebc5969","js/trois/vue.js":"1c169a22e718654b83578b7d5ed07b91b3fa850e22aede030f0ef120fc3ccbb4","js/version.js":"408d3530f51847d8181f20221446cfff9586189748e11e42c025ff71d0dcefdb","manifest.webmanifest":"ec95bf1f67a9d46728f75c9c2e176607725440bdd3c30c89e6db35dff2976102"}}/*FIN*/;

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

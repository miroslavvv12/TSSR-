/* Muscu hors ligne. Portée : ce dossier seulement.
   Les fichiers sont rangés dans une base à part (« muscu-fichiers »), pas dans la réserve commune du navigateur :
   d'autres applis à la même adresse vident cette réserve quand elles se mettent à jour.
   Chaque fichier est comparé à son empreinte avant d'être accepté. Une nouvelle version ne remplace l'ancienne
   que sur demande, et l'ancienne reste là pour pouvoir y revenir.
   La liste ci-dessous est écrite par outils/empreintes.mjs. */
const V = /*LISTE*/{"version":"1.2.0","empreinte":"9315b50991c1","fichiers":{"css/0-jetons.css":"22999f6846e92bda5bb537ef620b1b85a11b2577dc1efd635ca7fa26317e56e5","css/1-base.css":"0fc7ddc390ab7b4d545dcf880dab448f6682cf1ed75b05330e372aabcd00213b","css/2-ecrans.css":"e96c036f3123a1b70df58582ae96c3e45a48d4eb124bc73949cba3135fcb8e9f","css/3-muscu.css":"249f8921de2ab7015aa49f92a2eb6185f058e9b5cdec130f8dfaa0e1b8717da5","css/4-calories.css":"4681a47c8817900fa959a3ebd29b401a14cc59a170755c6f9a62cabfd37e09f5","css/5-progres.css":"269fcfe834a7a2087cc39dab7e13969e04de05148281e0a19a5be26784fd3b95","icones/icone-180.png":"f51d6953d4fc89dd4643e001168a5ba3a294cbaad873ec832d0bc5a1f5493592","icones/icone-192.png":"28d18a3a0364da14490291769266a6de6402ca461d6292d6d85d285ca309189a","icones/icone-512.png":"5d1586e1ef4d7ea0195066053f28fea6a0e44948fd3ba7a8e0933529f846b163","index.html":"57e0368c12a9230d32bd2377ce176ec036d81f4b4204bf1504eb1e5b8432175a","js/amorce.js":"f93ecf74538ff143601a6f3499af7dc762e6c8cc9caf132868c5bc3d895823c8","js/appli.js":"23ed00a8c224e21440cd6186715c3bbddbfedf2c6966092b812bf7409d9e9b64","js/calculs/bilan-semaine.js":"f96f2b3985f72fbec349e2732b19e8a423e919f30019fb18ef94d2d4e83a0309","js/calculs/charge.js":"2ee2bae517989a9ef05b6c1fb9f73e5049254499bab76452193685d2e8d3ded4","js/calculs/comprendre.js":"4e4f79d26d74bc5764c26f6f4c5d38611ea3bd30cef15596b0c72ca73138962f","js/calculs/courses.js":"9180f5c0e5e83392964259f65f05c2507985f2b4111d3bfa8d8689f7dce9b87e","js/calculs/dates.js":"c1dbb2749558e39124dfa04cd8d40be7bdb7e2581961942d7de04d8b237f8a39","js/calculs/depense.js":"5d6e2786033eebac2ee4e09b737c52ef4d254a96b151275b5d8b6d950604b152","js/calculs/ean.js":"a709a586b239fd5f2dc730fea622a7e73046639c9b2d5178187deb20791f6228","js/calculs/epaule.js":"dccd8e3f5784505ff20ba3eb421c14bf5cb97e7b922358b876a0f7394057c507","js/calculs/hasard.js":"2489ab65bfb7572a486a4285e19d8d16399acfbd3507b017997985b11f1d58e8","js/calculs/ics.js":"d83fd97a5a119b61f21180684379eae8ce179e9820de7250c7cc51f3a162f790","js/calculs/menus.js":"034ea1e25af030ee0d9b0381fb793dee04b769771545ac07654db52d7c0c22e2","js/calculs/nutrition.js":"2daf433100ff306e89cad8f1124c5858c01081d715d88eef280c1988eb5485a9","js/calculs/pdf.js":"825147cf9f207c02e3c3a907c3f505ed967469417e3c8b0f354d26960ef13c9e","js/calculs/resume.js":"316b2a0353c7a23afdf1341ef48e586909508ae7bb0f32d9de064933e0f64572","js/calculs/seance-en-cours.js":"8c2a7347382f3c9add5a45882ba460532986bee24ddab13d24e5ba557a60b8fa","js/calculs/seances.js":"68de9d89742719de0c8e18b16d24b2127f84cbdd3d6ae423c0b848bc153f5952","js/calculs/semaine.js":"699150244ae8b08b420f9b9f7854def6979ba3b046d7fc9c0eabd321516f4c5b","js/calculs/suite.js":"b1e1144309fdeb9221111b6a57160d198655bb9ea6c8ab5b4dfe2edf8b1c9e1c","js/calculs/tirage.js":"c1721f1db2ef4c303f50fd02a84c9e66999cdfb679f1ed3292802dc1f2a89585","js/donnees/SOURCES.md":"37c268048ba596277459c4247fbe126e79bb9b66a0981bb96d5494e5d5e19685","js/donnees/ciqual.json":"1cf28fca392bb69b378e4c1072b0f355685fd410d510b39ec2a593b615009ba6","js/donnees/corps.bin":"de2c007318d80b8795903e5f2c16f649c986cdac1fa75c23135d1537ed55395b","js/donnees/corrections.js":"78769860469545a3339b72c52cef3eebca35eaec19cbc62d4b72d1d596eb6740","js/donnees/donnees.js":"0398c9bbd380ba5828277c61f4cef03134437e6672f1cac82307d1145b9ccbe1","js/donnees/plats.js":"6bb22bb13574806cba95db67985f6607f798b0f1d2f4b283041d60ede0b7040e","js/ecrans/calories/aliment-perso.js":"952825c9087b38869b192e6068aec3dbb63c20fb32db90ae2fcddce1a04f55aa","js/ecrans/calories/analyse.js":"1fbd55ffc2115d4c62ff3ae72edafefb254426fc51bf5f30014981f5d25c77e4","js/ecrans/calories/code-barres.js":"9515b7183b3194374d4efd670bf69991bb0f1f7e5a31f42d746ced19654b7a2a","js/ecrans/calories/commun.js":"377d38545e7505069e513d70b9d882df4565a0f476e15c6af4a594ba1138d7ac","js/ecrans/calories/courses.js":"75bb511861b02fc738c46d77f099cc66aa44a53dbd9063a74158c7c4683b115f","js/ecrans/calories/journal.js":"d41670225c762c0ddf27bb5c0f9b157fc53a8546e3887b2855d0ae7d0b81ced9","js/ecrans/calories/menus.js":"6890565f09c0eb2bde8a7014749beaa4dbb744f46577b19d7232a7946357e653","js/ecrans/calories/mon-calcul.js":"4879f5c2d965646123dee7255ebbb14dc1c87b874f1748b7bdae7453c562c3fc","js/ecrans/calories/quantite.js":"fd5336c2930837e9bb0bf4c8c1fade92d733472a5041ec7cce0139680c8ef437","js/ecrans/calories/recettes.js":"eff54c5ed77bd775715809bf35cc65615b7644ce90aaa8b72e915c30621a82f3","js/ecrans/calories/recherche.js":"63fb57db5a66ae73ed7c4e7a245bbe3dc3e5c86cfb48e9108a63e48fcfd85c1f","js/ecrans/code.js":"dfbb78e70aa6c136facb1b9485e8ed1139a27bbc10034d08732e67eb1d0240a3","js/ecrans/contexte.js":"a1efbdb9a52ce996b53f6547320c53ec4d9d24b1e39f54b3d9d2e7a2eb534dc2","js/ecrans/dom.js":"1891215f3bc4234af7a58a9822df2adeed33cc0318bf52cd08c750fcf82b0793","js/ecrans/epaule.js":"6b493119120580d0c20db3556cb5da1880b8499a90b5c22f71f57cb3367ac449","js/ecrans/formats.js":"0caa83b4d69d0181ef8aa6826e2e7831feb43dea6d432274418d4a9005d16a7e","js/ecrans/glossaire.js":"eb2c63d15fa2e1aea4890c5e1c402d0e978a432b9ede1f57f5fec68e7c41a6b3","js/ecrans/installation.js":"b0956c6dc4f21ce1be4252da53ba577ce030281bb233c44f3086130e968d17e6","js/ecrans/muscu/accueil.js":"e6d9c3d80bee09d5d9ab6e22ae0d0640d5684abc9f0c27221a8fa1c14f935a3f","js/ecrans/muscu/apercu.js":"1e098cb197d073622bf8f843e41d75cfded6ba49ce2c4fb4713f847bfe172a17","js/ecrans/muscu/bilan.js":"7f0229b6112ea0eff139ec877f855880cf08b0856f5393e07e157ff5cba4d2a7","js/ecrans/muscu/catalogue.js":"5fb4b05d27479cf26c9e5cc3cd2d494b5d0aa28dc56d2e1d244146d30f0d9645","js/ecrans/muscu/conseil.js":"6c6034b8fa2f86654e249a02b4d9be89b6b2b6d2adeee387c06bf517cdc02665","js/ecrans/muscu/corps.js":"309fb2441bd5c92d290329ee0114053e65f410e8987f94cc0d16a2d05ceff850","js/ecrans/muscu/exo-perso.js":"b19f7a63803b0825e15574503f872b5c96d52b8165aa2315551dd09ebccbcb0d","js/ecrans/muscu/fiche.js":"64874e2f17b28af1a149794d5e32b9fb4a9ce02fb2340a52bcfeb930a90eb744","js/ecrans/muscu/machine.js":"6c6f38113ef0c088c3d9aa9c38dda123a73beb75204d3669305298e11a7eb4cd","js/ecrans/muscu/modeles.js":"02705f9aa7584fb1f958d507950d75d071cf46f941b25f9f7fa6a0a154af71ef","js/ecrans/muscu/reglette.js":"5e7cedc0aec08f059a19fce881fe409a9f0ddf36f7d2a614eacc046e8cc4e5fb","js/ecrans/muscu/seance-aides.js":"db4bc999489442d476faf03dbe28d206cf02f4a7fa474caeae6852e7aec23769","js/ecrans/muscu/seance.js":"bcaab01967d67ddfdd85c1c46f0f7b6fd6cf15d82c5e35b42f52e183e062aa75","js/ecrans/muscu/semaine.js":"4548524ccae46ca9b5669c3d37de56c976c5963cc5473aee9cf97bd5696f0fb7","js/ecrans/nouveau-code.js":"8c2dc32b950b6c0b1c6ec370b04468cbfc7192b372be12fc406e77142bc21254","js/ecrans/onglets.js":"50420bd78877046bdc9d2c4fa55657900ff69f819b11cb9611004e1b89b00516","js/ecrans/ouverture.js":"b1cfb6867000a45e8dd6d40530f5425e4c655f323ff50ad89299a9685742a5d6","js/ecrans/premier-lancement.js":"f1a9db9171abc735d9a93d5bb3145c3ab1747311c802ae5c230592ad931606b1","js/ecrans/progres/accueil.js":"883a651730c6ed659ab1c8795d3fcbfe9339b0daeb990e86f3ea21852de9a63f","js/ecrans/progres/courbes.js":"a3ba5375166d03cf1284b49660f7915e66ebf4512fbc6577fa1ab8bf3633c03c","js/ecrans/progres/resume.js":"3a4f44653eefef4d799c7470fd666547a7b7846485ae65626b323e7f5ec06dc7","js/ecrans/progres/seance-passee.js":"88bc9e7155ea4f4857c79fbfc58997a0cf38d1ee57ffaafec4e1a133b4462606","js/ecrans/progres/semaine.js":"a261ce7f8e08c2fdda248e15b6f54e13c2bb708bd0421a7ee65d9234d0cf9b7a","js/ecrans/rappels.js":"f918713f97175ec62db5c48c41f82ca7f9d5a01d0adbec2e8087bc365c873569","js/ecrans/reglages/accueil.js":"48c1542027a6cf20462879e3d57dc81d4ad9932f46021928f8f156575382d1af","js/ecrans/reglages/appli.js":"26b882297e001e91a167580725bdda4af51568b61deb085f17c803025234e407","js/ecrans/reglages/exercices.js":"075f88d3c7cc50b7b60d8a8edc7250473ccb7780cde1f93fd83ed00cbe184ff3","js/ecrans/reglages/profil.js":"32c8dc1c04194ad9b3ea444088ada2514c92274e7887a78094b884d4458f5a2c","js/ecrans/reglages/repas.js":"d936102b041a644d8d80a9366db32462183215df63db00c669c49e49892a4d52","js/ecrans/reglages/salle.js":"131fa923e9e14b995275a689869a9e7b81f424cb744f417d30e9071d6f2d04dc","js/ecrans/reglages/securite.js":"9e6013da721b4b6db84ce9f9458fbf3c6a7013f00ccd63b2f7ccc9a7f762d678","js/ecrans/sauvegardes.js":"0035a5d125c776203b3388e06ccc589ac9effc4761b001e8bfb4f30dd97a9014","js/ecrans/theme.js":"aa1733369959dcb56eb3f72a60ca97571558d8eab8eb619f20d032026d16daf9","js/hors-ligne.js":"b3b0cca0551099b171f5c0173d762685f591decb28ab99e071191dd4cf0a8bff","js/produits.js":"2a60c935a8d4541393b37e5b1aecb4f95785218feae70823e40b2bddacbcfe46","js/seance-vive.js":"f5d6cf173c16832e22688ac8528dfa0d30d6c3515863889a6e44086e354e6e65","js/securite/chiffrement.js":"58712900b09512e4f38559f804dacf1e145c651aab95c7e724f97e7d178d1e69","js/securite/codes.js":"e56404840e11819d1701e8436085115de83f610e8af957737ecd065fa8e7897b","js/securite/coffre.js":"fea24d7b33e982ebda3af7b508c7f7b6681fa5aaa5834c5880561a801b05eed1","js/securite/faceid.js":"4ebcb6f8539f4ebd0ba033c3f792bd121b3d776bd9c9ef4ebc1c2ffe224078f1","js/securite/octets.js":"fd1ad8c4ad64dee504ebc5e4e4f6533d0c60a3c780133721213fe55f45b2796b","js/securite/politique-verrou.js":"e1547068650a25a27bb3586557a1517b1d77ce7f70ab68c13252646083bd343b","js/session.js":"9625b17ee1a067ff90127be8cdf6bc9c35c8df962a6d2fc594d9932930071b7a","js/sons.js":"9dc544c18a12a8279864b57a80402a9ed1087f1d5432be93314a6eb0ea0aafaa","js/stockage/base.js":"4a35ffb73f9abf5e37aafd24d54107b0f7f8f96e2b94d044bbe9a03f8eb3ac3c","js/stockage/documents.js":"21ad5ef0510683009589aa484a5f468195638b99dcabb2cdc900eb07e575fb0d","js/stockage/migrations.js":"86e6907e2589ef01e4d9cb984d8ffaf5430107b4a326515c96b755a09612aca0","js/stockage/sauvegarde.js":"145583d819936438926d31af97ca4545d01976df945faa693321a3a50443b2b1","js/stockage/schema.js":"a640f16fe17686e91f7414a841ac2b8cc0c73f923639b5757808788386a66901","js/trois/cadre.js":"daf6f13f92101810cbf03aad397f2e1fbed2ca9f67ef6b9c4cc9a10356111bd6","js/trois/gestes.js":"1fbf1e0bd032b573df1742c0adae0d1d6004d234e3c3f82caff136316d5df900","js/trois/materiel.js":"bddec05c4d84c2819a5fa56e4c6e1cf8687d223962b05bcb86fd4d60db5e354d","js/trois/maths.js":"87ea98fbb83b947da886c2490046f5059955a6cc10e128f2799c570f9918ab07","js/trois/plat.js":"0a8b2a72acdf896bcdd514341d453b7ef8b96f99b62150dd1d9e1033c6eaed0b","js/trois/poses-bas.js":"8540cf2412dadd9b6028df034b4586aac4dafcfa6ce9ac66798b25256f0ca847","js/trois/poses-haut.js":"cd7695bc138f59ed3595d8b51c19a98de5147225bff5097516c91e14150383f3","js/trois/poses-libres.js":"01a90c61050a6a51571873053d274ac409f17060fd7b17eff846aae3a7a6def0","js/trois/rendu.js":"5fd622a20351a5c60a235db2cd47c61eea5fa63cdce62cc6c7cfed6789d1dcb8","js/trois/squelette.js":"9802c92fc67084f0f41f30dcf7f9b5b769cc957705ad4a14b6892eb179f7f46d","js/trois/toucher.js":"1f08a530e3d9590db1d2ed9b5025452682ae58f6194e6d4718a071a1eebc5969","js/trois/vue.js":"1c169a22e718654b83578b7d5ed07b91b3fa850e22aede030f0ef120fc3ccbb4","js/version.js":"2ae4710b8d7a042ebfe0c64262263ffbbabe249e0ec3209cf62b0c57f25e5b46","manifest.webmanifest":"ec95bf1f67a9d46728f75c9c2e176607725440bdd3c30c89e6db35dff2976102"}}/*FIN*/;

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

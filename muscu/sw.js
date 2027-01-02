/* Muscu hors ligne. Portée : ce dossier seulement.
   Les fichiers sont rangés dans une base à part (« muscu-fichiers »), pas dans la réserve commune du navigateur :
   d'autres applis à la même adresse vident cette réserve quand elles se mettent à jour.
   Chaque fichier est comparé à son empreinte avant d'être accepté. Une nouvelle version ne remplace l'ancienne
   que sur demande, et l'ancienne reste là pour pouvoir y revenir.
   La liste ci-dessous est écrite par outils/empreintes.mjs. */
const V = /*LISTE*/{"version":"1.6.0","empreinte":"53dd6a0066d5","fichiers":{"css/0-jetons.css":"641c04690a0335119ca4b0d08723b9b2736629ad5b775ec36ec19e9f0292fed7","css/1-base.css":"fa6491dcb9518c92fe1e401a07b637ee5181cdaed5cb9abbfd1fd904b672f1b7","css/2-ecrans.css":"e96c036f3123a1b70df58582ae96c3e45a48d4eb124bc73949cba3135fcb8e9f","css/3-muscu.css":"5ed267a753f4dbb281a8a74f45ac8ce73548355acf6cd998e0d0f03400f1da89","css/4-calories.css":"9ed5a92c3c023e8b874cf5a0fd583473871894e39c87da63cac2b2498017a239","css/5-progres.css":"b66b79d3708a1b458b7f72d5abdb4b3b13ee094f534c08cfbb4056fb58ea5b7b","css/6-endurance.css":"69afd973fbf2ccfc993f77bf8aac39aae7a26ca29ef4eac1b92d1cf17587d9a9","icones/icone-180.png":"f51d6953d4fc89dd4643e001168a5ba3a294cbaad873ec832d0bc5a1f5493592","icones/icone-192.png":"28d18a3a0364da14490291769266a6de6402ca461d6292d6d85d285ca309189a","icones/icone-512.png":"5d1586e1ef4d7ea0195066053f28fea6a0e44948fd3ba7a8e0933529f846b163","index.html":"64ceecff2e2cb4a099a66256e85dd26feda8f62fc96b01f7f38e5871bbb9c4d7","js/amorce.js":"f93ecf74538ff143601a6f3499af7dc762e6c8cc9caf132868c5bc3d895823c8","js/appli.js":"9fbc355bca95dc4782fd3961c65ea91206a6af946a0dd54cff5b5236e7c09bf8","js/calculs/bilan-semaine.js":"f96f2b3985f72fbec349e2732b19e8a423e919f30019fb18ef94d2d4e83a0309","js/calculs/charge.js":"2a09ef36c697c9b12f1d23ccfd57bf3f9a059471a50b27400b1d1130e216f86e","js/calculs/comprendre.js":"4e4f79d26d74bc5764c26f6f4c5d38611ea3bd30cef15596b0c72ca73138962f","js/calculs/conseils.js":"b27944882bab8fade74c4b976ee8c899ea0b85d1f7cf1a2615a1f11e17f87176","js/calculs/courses.js":"9180f5c0e5e83392964259f65f05c2507985f2b4111d3bfa8d8689f7dce9b87e","js/calculs/dates.js":"c1dbb2749558e39124dfa04cd8d40be7bdb7e2581961942d7de04d8b237f8a39","js/calculs/depense.js":"e5f3575bf9cc2dbd503b41bc35e7cd995cd98603fc7dbb18c0c4231633a6f7cb","js/calculs/ean.js":"a709a586b239fd5f2dc730fea622a7e73046639c9b2d5178187deb20791f6228","js/calculs/endurance.js":"f194f9fdce57cd74e8f7bf9e0f98f102e879b7af7c45b989ba26b31c4ecbc307","js/calculs/epaule.js":"dccd8e3f5784505ff20ba3eb421c14bf5cb97e7b922358b876a0f7394057c507","js/calculs/force.js":"bb6e572b66ac4682aebf0e07dbb93c2a658502f72f655569c77f8f871473bb77","js/calculs/habitudes.js":"5422eab636a0be6d6f051f0c7077630d9a2d0d0dd49aec618620440eb8408344","js/calculs/hasard.js":"2489ab65bfb7572a486a4285e19d8d16399acfbd3507b017997985b11f1d58e8","js/calculs/ics.js":"f3c3eaf438975294cb1d9482de52606dd40b2906708e6a56c63334bc562f7e8e","js/calculs/menus.js":"6000d65822310f7b554709d1886811595a11f8a6d022be843d0910a0e7fefeba","js/calculs/nutrition.js":"bb0647e4ea13868b3b7600bf135ebe26b83181c13ab5b670e9d6ebaaff60775b","js/calculs/objectif.js":"887b31f01b0266c13c15ceb7c5e26c14d88b9e3eabc5ffd482fb944abd883fb5","js/calculs/pdf.js":"825147cf9f207c02e3c3a907c3f505ed967469417e3c8b0f354d26960ef13c9e","js/calculs/preparer.js":"bbbaba065e2c7888c4dca4e5de477bb0a4f9e2451d8885520231ca9a53209c91","js/calculs/quotidien.js":"0a3714246ab55d9913682304d1544b0e3bc8637cebb21370b3fb3990aff6e7ac","js/calculs/repartition.js":"dda631e86742d2115ad302f89b57c4b7ec939e4642583a69f2021655776c791b","js/calculs/resume.js":"072d011ce31be50efc9f87a30e51adb5242d6188e1c452c0f6ab8d563f930741","js/calculs/seance-apres.js":"09e55c8fd34a55e79f523a46865689a2305f6e72883b7659a1d3b12b81951224","js/calculs/seance-en-cours.js":"5f2d1e93f19f38e6101d9d5977154e06853c51065f6434d75a714dda3f8f71ea","js/calculs/seances.js":"71889c1c92814336294f563b384ac9e40a71f9076d9de727228d1f2bebdb1008","js/calculs/semaine.js":"317a691a1b8a89fca703f9e06bbaa4984731d077a451dfd396a39054f3132cf8","js/calculs/suite.js":"b1e1144309fdeb9221111b6a57160d198655bb9ea6c8ab5b4dfe2edf8b1c9e1c","js/calculs/tableur.js":"8f4aba559c6c2ad0f0ad83ab8117a735617eccd771a990ce8cc964157510e143","js/calculs/tirage.js":"cff04638de4eefec0759c853eeb9e80d5f7e95220a5f66cd2bf254f8efda53b1","js/calculs/trace.js":"0d34a89a3a41850a97dd34584550eeb3ca682611201724cdbb0f06cc296bf39d","js/donnees/SOURCES.md":"6621ec594c9ff7233f9d7a10a7112890c640001b7b6a9cf44418073795cb6c77","js/donnees/ciqual.json":"1cf28fca392bb69b378e4c1072b0f355685fd410d510b39ec2a593b615009ba6","js/donnees/corps.bin":"de2c007318d80b8795903e5f2c16f649c986cdac1fa75c23135d1537ed55395b","js/donnees/corrections.js":"4cb817a6c3369202b385fb4c37afabec07bd6c2d1f48582d4c61a8c3b99c6ead","js/donnees/donnees.js":"0398c9bbd380ba5828277c61f4cef03134437e6672f1cac82307d1145b9ccbe1","js/donnees/endurance.js":"c959d389454c42ff52a43b59de37046208058b205f7752b704d31f202f2ddf4a","js/donnees/plats.js":"6bb22bb13574806cba95db67985f6607f798b0f1d2f4b283041d60ede0b7040e","js/donnees/preferences.js":"f104f457a76df24ee54e85001ba4f8c7d47e1714e311dad1aa23157e17efec90","js/ecrans/calories/aliment-perso.js":"627507a9861f21f6316da067b14cd94ebf52638e9820b7476d4619e529dd5816","js/ecrans/calories/analyse.js":"1fbd55ffc2115d4c62ff3ae72edafefb254426fc51bf5f30014981f5d25c77e4","js/ecrans/calories/code-barres.js":"9515b7183b3194374d4efd670bf69991bb0f1f7e5a31f42d746ced19654b7a2a","js/ecrans/calories/commun.js":"3c047956b46aeb3ab9acd6ad3c943890820a0f6a7e04d5cfbe6b603f3b88ade4","js/ecrans/calories/courses.js":"112c1dcfd68c2da70acc238e6a01a3b424403c5677e69b2e2c101b510298f617","js/ecrans/calories/journal.js":"af8ef360fd680b884fe2e8e5320d7da05aba80d58770488e419626229b3f82eb","js/ecrans/calories/menus.js":"c5365da566ecfa71bea729c96f85b6d366135c8b82779e21a959572c07fdcaf5","js/ecrans/calories/mon-calcul.js":"edb6b19bcb8d316d3fdf70d339a89a91e63d1b24bbc1c88ebe01da52aa194b74","js/ecrans/calories/quantite.js":"fd5336c2930837e9bb0bf4c8c1fade92d733472a5041ec7cce0139680c8ef437","js/ecrans/calories/quotidien.js":"45d9ccb3523273770db77457b0bbd9ef2ce68bcca25217bc0b6c60fd74ebacf7","js/ecrans/calories/recettes.js":"eff54c5ed77bd775715809bf35cc65615b7644ce90aaa8b72e915c30621a82f3","js/ecrans/calories/recherche.js":"63fb57db5a66ae73ed7c4e7a245bbe3dc3e5c86cfb48e9108a63e48fcfd85c1f","js/ecrans/clavier.js":"6345eba3e979b027dbed6de027387e0d351f37a8d3a72f26e3effb5b3e43d7e3","js/ecrans/code.js":"dfbb78e70aa6c136facb1b9485e8ed1139a27bbc10034d08732e67eb1d0240a3","js/ecrans/contexte.js":"dc9d2117aecf7138e45bcff109b4b37236486064374db18634943c5921a03bae","js/ecrans/dom.js":"915f3288f172b3dbdc874ecbdbbacc85e7b8d33ea378cdde6201d4de14a21359","js/ecrans/endurance/accueil.js":"6b44f53b004255d451168242c95f028d0f93f3cbb5b320ddc0bb83bc565ad251","js/ecrans/endurance/apres.js":"c73fd92739c5ff7ff88548efff7db216f65d2dfdccb84083645def5322fb0e6b","js/ecrans/endurance/avant.js":"ff06448470e65a0a0946cdd877e9b03e7e8ab2bfb073cf26494962331186fb23","js/ecrans/endurance/commun.js":"189b939cd87871b717267d8c25c01e741917d33e00b7ea07c91a3ce4717f3e26","js/ecrans/endurance/direct.js":"dad1a72bde32d0a8aa12bcc42040fdcb5661af487c650c3d0e3aa6216b264d99","js/ecrans/endurance/guide.js":"cdc8396bfae6f727ecec133a2a1930628e210575e7cb2a127dc77d906d6f9619","js/ecrans/epaule.js":"6b493119120580d0c20db3556cb5da1880b8499a90b5c22f71f57cb3367ac449","js/ecrans/formats.js":"76c34dc7caf07001c0d8ad4e453027333322464855197e1a338f18f37a4726ad","js/ecrans/glossaire.js":"5fb132af3bded929af28055af596efef59ecac13bc6534f254f769db3b965e67","js/ecrans/installation.js":"b0956c6dc4f21ce1be4252da53ba577ce030281bb233c44f3086130e968d17e6","js/ecrans/muscu/accueil.js":"3620320a2c1d9b33653511fce14c59debdc5ae6a3a1c20fdce88ffaf947b5b63","js/ecrans/muscu/apercu.js":"fa882de031df998f266f5c57f507f0b3dae31236edbd1d917cd4210a2eabf670","js/ecrans/muscu/bilan.js":"b15b26c3422560bea6a00bc348145ebb2b87d0c78e516cef8204b3d10749a3ae","js/ecrans/muscu/catalogue.js":"5fb4b05d27479cf26c9e5cc3cd2d494b5d0aa28dc56d2e1d244146d30f0d9645","js/ecrans/muscu/conseil.js":"107443f761203dbe2dd66d9730bdb262121581e61364f321780a3de70a6b28fe","js/ecrans/muscu/corps.js":"309fb2441bd5c92d290329ee0114053e65f410e8987f94cc0d16a2d05ceff850","js/ecrans/muscu/exo-perso.js":"b19f7a63803b0825e15574503f872b5c96d52b8165aa2315551dd09ebccbcb0d","js/ecrans/muscu/fiche.js":"6c3af4076b410a17ff48cfcb62d761ed3b57af907a22fe87d140618d416b401a","js/ecrans/muscu/guide.js":"e5e78e598516c0be67a6c63e937b7fe0a4331f7c01a788becfe9d647022d7d4a","js/ecrans/muscu/machine.js":"59ebd1af8ea687c79e13a00f1a2f2a77380934fac4a3b776db79e5af5233df88","js/ecrans/muscu/modeles.js":"f59ba4470969c4a80fdb479b0724e2b90965683818c336f6f542785e5d762232","js/ecrans/muscu/reglette.js":"057a91a65bc88f53f81ea1b1d95d4af5d14e08e4afbdb4cf81327d28351a41a0","js/ecrans/muscu/seance-aides.js":"db4bc999489442d476faf03dbe28d206cf02f4a7fa474caeae6852e7aec23769","js/ecrans/muscu/seance-oubliee.js":"e383850f1a9fa6a8c370418b76a5414ca6bf5b309f0f493a8ac38d45de64522a","js/ecrans/muscu/seance.js":"38f8addff446997d8ad870a3b3ddc079a853f47509608a3be72ea33bbf8f1497","js/ecrans/muscu/semaine.js":"3d325c6c5f11968d761610d8e6d0c0872c7407d734c6604682518f9ec2220b40","js/ecrans/nouveau-code.js":"8c2dc32b950b6c0b1c6ec370b04468cbfc7192b372be12fc406e77142bc21254","js/ecrans/onglets.js":"fff26887872e696a2e75b1b6a20cf5cc1a010006546af0ce35e242a24ee287bc","js/ecrans/ouverture.js":"b1cfb6867000a45e8dd6d40530f5425e4c655f323ff50ad89299a9685742a5d6","js/ecrans/premier-lancement.js":"8d6358872dcb61d23b53cf2cedf2562b1fdf24bd93383682874c35ed2b754384","js/ecrans/progres/accueil.js":"71aa567baf821ea72165509e2480f531e5451c2291d8e508622da4de1a235a03","js/ecrans/progres/courbes.js":"0694bf477b448d337d2105360dab62c2c8bcb45b0570ab69485513db3711e995","js/ecrans/progres/point.js":"69bb6d0eb6617ff6a7cca67057426351cec5809cd4a33484895660f4ef6cde89","js/ecrans/progres/resume.js":"39e0ba3a0db54ea62a207d136acf00be8fd290caadbfc3b50fbedba17c7c3b4d","js/ecrans/progres/seance-passee.js":"8fb45206a4a6c7d19f442f0df550289ffacfb583beab57b33656c767cea147e6","js/ecrans/progres/semaine.js":"a261ce7f8e08c2fdda248e15b6f54e13c2bb708bd0421a7ee65d9234d0cf9b7a","js/ecrans/rappels.js":"f918713f97175ec62db5c48c41f82ca7f9d5a01d0adbec2e8087bc365c873569","js/ecrans/reglages/accueil.js":"ff8e5017720fb48b60f58c32a6bea52910602c8de7233bcbe72cc0f580c69141","js/ecrans/reglages/appli.js":"96e72672bbdd61925adee7c93634fe4ea79f6b0c06dacd88ba47c126bd8d0c1d","js/ecrans/reglages/entrainement.js":"6058ac640dca5a6856b33476e54bcbd3dda669956d199e64fefd93fd92d69962","js/ecrans/reglages/exercices.js":"075f88d3c7cc50b7b60d8a8edc7250473ccb7780cde1f93fd83ed00cbe184ff3","js/ecrans/reglages/profil.js":"87dfa8c6ed2976d4357829c73314bd6b0a12883f08806c5a51508fcc1873b267","js/ecrans/reglages/repas.js":"d936102b041a644d8d80a9366db32462183215df63db00c669c49e49892a4d52","js/ecrans/reglages/salle.js":"131fa923e9e14b995275a689869a9e7b81f424cb744f417d30e9071d6f2d04dc","js/ecrans/reglages/securite.js":"9e6013da721b4b6db84ce9f9458fbf3c6a7013f00ccd63b2f7ccc9a7f762d678","js/ecrans/sauvegardes.js":"0035a5d125c776203b3388e06ccc589ac9effc4761b001e8bfb4f30dd97a9014","js/ecrans/sport.js":"9a5dd5f79dc90b6872f950bcff81fb48ea4c771a60b499a3f41e2cc8d6c56269","js/ecrans/theme.js":"aa1733369959dcb56eb3f72a60ca97571558d8eab8eb619f20d032026d16daf9","js/hors-ligne.js":"b3b0cca0551099b171f5c0173d762685f591decb28ab99e071191dd4cf0a8bff","js/produits.js":"2a60c935a8d4541393b37e5b1aecb4f95785218feae70823e40b2bddacbcfe46","js/seance-vive.js":"57b632851c8078010453c95db905c6ad0f98ab7eef2b3331a36d8ff08755eb1a","js/securite/chiffrement.js":"58712900b09512e4f38559f804dacf1e145c651aab95c7e724f97e7d178d1e69","js/securite/codes.js":"e56404840e11819d1701e8436085115de83f610e8af957737ecd065fa8e7897b","js/securite/coffre.js":"fea24d7b33e982ebda3af7b508c7f7b6681fa5aaa5834c5880561a801b05eed1","js/securite/faceid.js":"4ebcb6f8539f4ebd0ba033c3f792bd121b3d776bd9c9ef4ebc1c2ffe224078f1","js/securite/octets.js":"fd1ad8c4ad64dee504ebc5e4e4f6533d0c60a3c780133721213fe55f45b2796b","js/securite/politique-verrou.js":"e1547068650a25a27bb3586557a1517b1d77ce7f70ab68c13252646083bd343b","js/session.js":"9625b17ee1a067ff90127be8cdf6bc9c35c8df962a6d2fc594d9932930071b7a","js/sons.js":"cfe9d243e190de41a8660de24f335aa86e5f97f1193d090598fdc65e6e7f0ed4","js/stockage/base.js":"c175d35eef4a17d4fd91afefe1a34ac5f974568bb28878c1b3b5df44061674c2","js/stockage/documents.js":"21ad5ef0510683009589aa484a5f468195638b99dcabb2cdc900eb07e575fb0d","js/stockage/migrations.js":"6173db709f7da5bbf4642536355fb63d078ba78aa234216df270e00b864db661","js/stockage/sauvegarde.js":"145583d819936438926d31af97ca4545d01976df945faa693321a3a50443b2b1","js/stockage/schema.js":"8e04620300df37dd109bb8c2eccc18b3dd8a3df2e85d6dbf9a9b87ed6f75d960","js/trois/cadre.js":"daf6f13f92101810cbf03aad397f2e1fbed2ca9f67ef6b9c4cc9a10356111bd6","js/trois/gestes.js":"1fbf1e0bd032b573df1742c0adae0d1d6004d234e3c3f82caff136316d5df900","js/trois/materiel.js":"bddec05c4d84c2819a5fa56e4c6e1cf8687d223962b05bcb86fd4d60db5e354d","js/trois/maths.js":"87ea98fbb83b947da886c2490046f5059955a6cc10e128f2799c570f9918ab07","js/trois/plat.js":"0a8b2a72acdf896bcdd514341d453b7ef8b96f99b62150dd1d9e1033c6eaed0b","js/trois/poses-bas.js":"9326d0046f46afd6eb634b99f77a88a8a25d3e452cb79a238b5dafe467147fe7","js/trois/poses-haut.js":"cd7695bc138f59ed3595d8b51c19a98de5147225bff5097516c91e14150383f3","js/trois/poses-libres.js":"56ca3e5218b523f2d72f349ebeb17bfa713ad42a4bfe16cbf522c82539a0e67c","js/trois/rendu.js":"5fd622a20351a5c60a235db2cd47c61eea5fa63cdce62cc6c7cfed6789d1dcb8","js/trois/squelette.js":"b450e6846d09bf8e34fa03e10787275acd00c8597ecafb5968e5e48095593d7d","js/trois/toucher.js":"1f08a530e3d9590db1d2ed9b5025452682ae58f6194e6d4718a071a1eebc5969","js/trois/vue.js":"1c169a22e718654b83578b7d5ed07b91b3fa850e22aede030f0ef120fc3ccbb4","js/version.js":"b01bb214469cd24b7194a765a071a597851260fbe05d15942d56587d8c06932d","manifest.webmanifest":"ec95bf1f67a9d46728f75c9c2e176607725440bdd3c30c89e6db35dff2976102"}}/*FIN*/;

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
    'cross-origin-resource-policy': 'same-origin', 'permissions-policy': 'geolocation=(self), microphone=(), camera=(self), payment=(), usb=()' } });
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

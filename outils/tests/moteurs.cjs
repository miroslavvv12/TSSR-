/* Les moteurs seuls sous Node, sans navigateur :  node outils/tests/moteurs.cjs
   Mêmes tests que moteurs.py (Worker de Chrome). Le contexte ne contient ni page, ni mémoire du navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const lire = f => fs.readFileSync(f, 'utf8'), src = path.join(__dirname, '..', '..', 'source');
const moteurs = JSON.parse(lire(path.join(src, 'moteurs.json'))).map(f => lire(path.join(src, f))).join('\n');
const faux = lire(path.join(__dirname, 'faux_node.js'));
const suites = ['test_cisco.js', 'test_cisco_commandes.js', 'test_cisco_complements.js', 'test_securite_switch.js', 'test_administrer.js', 'test_ipv6.js', 'test_vpn.js', 'test_labs_switch.js', 'test_labs_admin.js', 'test_labs_ipv6.js', 'test_labs_vpn.js', 'test_pannes_reseau.js', 'test_labs_pannes.js', 'test_routes.js', 'test_mes_tp.js', 'test_cibles.js', 'test_lecture.js', 'test_comparer.js', 'test_inspecteur.js', 'test_dhcp_reseau.js', 'test_linux.js', 'test_labs_linux.js', 'test_labs_ps.js', 'test_droits.js', 'test_gpo.js', 'test_exploit.js', 'test_virtu.js', 'test_parefeu.js', 'test_comptes.js'].map(f => `suite(${JSON.stringify(f)},()=>{${faux}\n${lire(path.join(__dirname, f))}\n});`).join('\n');
/* Sur GitHub, la cause s'affiche sur la page du test, sans ouvrir le journal */
const annonce = x => { if (process.env.GITHUB_ACTIONS) console.log('::error title=Moteurs sous Node::' + x.slice(0, 3000).replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A')); };
const code = `${moteurs}\n${lire(path.join(__dirname, 'moteurs.js'))}
let o;const T=[];const suite=(nom,f)=>{o=[];try{f()}catch(e){o.push('ÉCHEC '+e.stack)}T.push([nom,o])};
${suites}
testeMoteurs().then(r=>({T,r}))`;
vm.runInNewContext(code, { setTimeout, clearTimeout, TextEncoder, TextDecoder, btoa, atob }, { filename: 'moteurs' }).then(({ T, r }) => {
  let mal = r.mal.length;
  for (const [nom, o] of T) { const e = o.filter(x => /^ÉCHEC/.test(x)); mal += e.length; console.log(`-- ${nom} : ${e.length ? e.length + ' échec(s)\n' + e.slice(0, 20).join('\n') : 'ok'}`); }
  console.log(Object.entries(r.n).map(([k, v]) => `${v} ${k}`).join(', '), '; problèmes :', r.mal.slice(0, 40).join('\n') || 'aucun');
  if (mal) annonce([...T.flatMap(([nom, o]) => o.filter(x => /^ÉCHEC/.test(x)).map(x => nom + ' : ' + x)), ...r.mal].slice(0, 20).join('\n'));
  console.log(mal ? mal + ' ÉCHEC(S)' : 'TOUT EST BON'); process.exitCode = mal ? 1 : 0;
}, e => { console.error(e); annonce(String(e && e.stack || e)); process.exitCode = 1; });

/* Les moteurs seuls sous Node, sans navigateur :  node outils/tests/moteurs.cjs
   Mêmes tests que moteurs.py (Worker de Chrome). Le contexte ne contient ni page, ni mémoire du navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const lire = f => fs.readFileSync(f, 'utf8'), src = path.join(__dirname, '..', '..', 'source');
const moteurs = JSON.parse(lire(path.join(src, 'moteurs.json'))).map(f => lire(path.join(src, f))).join('\n');
const faux = lire(path.join(__dirname, 'faux_node.js'));
const suites = ['test_cisco.js', 'test_cisco_commandes.js'].map(f => `suite(${JSON.stringify(f)},()=>{${faux}\n${lire(path.join(__dirname, f))}\n});`).join('\n');
const code = `${moteurs}\n${lire(path.join(__dirname, 'moteurs.js'))}
let o;const T=[];const suite=(nom,f)=>{o=[];try{f()}catch(e){o.push('ÉCHEC '+e.stack)}T.push([nom,o])};
${suites}
testeMoteurs().then(r=>({T,r}))`;
vm.runInNewContext(code, { setTimeout, clearTimeout, TextEncoder, TextDecoder }, { filename: 'moteurs' }).then(({ T, r }) => {
  let mal = r.mal.length;
  for (const [nom, o] of T) { const e = o.filter(x => /^ÉCHEC/.test(x)); mal += e.length; console.log(`-- ${nom} : ${e.length ? e.length + ' échec(s)\n' + e.slice(0, 20).join('\n') : 'ok'}`); }
  console.log(Object.entries(r.n).map(([k, v]) => `${v} ${k}`).join(', '), '; problèmes :', r.mal.slice(0, 40).join('\n') || 'aucun');
  console.log(mal ? mal + ' ÉCHEC(S)' : 'TOUT EST BON'); process.exitCode = mal ? 1 : 0;
}, e => { console.error(e); process.exitCode = 1; });

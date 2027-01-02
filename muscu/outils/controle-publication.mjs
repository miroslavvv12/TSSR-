// À lancer avant chaque publication : rien de personnel, rien de dangereux, rien d'oublié.
// node muscu/outils/controle-publication.mjs [liste de mots interdits, un par ligne, rangée HORS du dépôt]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ici = dirname(fileURLToPath(import.meta.url)), racine = resolve(ici, '..'), depot = resolve(racine, '..'), mal = [];
const marche = d => readdirSync(d).flatMap(f => { const c = join(d, f); return statSync(c).isDirectory() ? marche(c) : [c]; });
const git = (...a) => execFileSync('git', ['-C', depot, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const tous = marche(racine), texte = c => /\.(js|cjs|mjs|css|html|json|md|py|webmanifest)$/.test(c), appli = c => /^(js|css)\/|^(sw\.js|index\.html)$/.test(c);

// 1. Formes de fichier attendues : ni photo, ni PDF, ni sauvegarde, ni archive.
const permis = /^(index\.html|manifest\.webmanifest|sw\.js|CLAUDE\.md|\.gitattributes|(css|js|docs|outils|tests)\/[\w./-]+\.(css|js|cjs|mjs|json|md|py)|js\/donnees\/corps\.bin|js\/donnees\/[\w.-]+\.(json|bin)|icones\/[\w-]+\.(png|svg)|css\/[\w./-]+\.woff2)$/;
const interdits = process.argv[2] ? readFileSync(process.argv[2], 'utf8').split('\n').map(x => x.trim().toLowerCase()).filter(Boolean) : [];
if (!interdits.length) console.log('note  aucune liste de mots privés donnée : ce point n\'est pas contrôlé');
if (process.argv[2] && !relative(depot, resolve(process.argv[2])).startsWith('..')) mal.push('la liste de mots privés est dans le dépôt : range-la ailleurs');
// 2. Ce qu'un fichier de l'appli ne doit jamais contenir.
const DANGER = [[/\.(inner|outer)HTML|insertAdjacentHTML|document\.write|\beval\(|new Function|createContextualFragment/, 'texte exécuté ou inséré comme du code'], [/\son\w+\s*=\s*["']/, 'action écrite dans le HTML'], [/localStorage|sessionStorage|document\.cookie/, 'rangement non chiffré'], [/console\.(log|debug|info)/, 'message oublié'], [/\bdebugger\b|FIXME|XXX/, 'reste de mise au point']];
const ADRESSES = /^https?:\/\/(www\.w3\.org\/2000\/svg|world\.openfoodfacts\.org)/;
const SECRET = [[/-----BEGIN [A-Z ]*PRIVATE KEY/, 'clé privée'], [/\b(ghp|gho|ghs|github_pat|sk|xox[abp])[-_][A-Za-z0-9_-]{16,}/, 'jeton d\'accès'], [/\bAKIA[0-9A-Z]{16}\b/, 'clé de service'], [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'adresse e-mail']];
for (const c of tous) {
  const n = relative(racine, c).replaceAll('\\', '/'); if (!permis.test(n)) mal.push(n + ' : ce genre de fichier n\'a rien à faire ici'); if (statSync(c).size > 4e6) mal.push(n + ' : trop gros'); if (!texte(c)) continue;
  const t = readFileSync(c, 'utf8'), bas = t.toLowerCase();
  for (const [r, quoi] of SECRET) { const m = t.match(r); if (m && !/@(media|import|keyframes|font-face|supports|authorod)/.test(m[0]) && !(n === 'js/donnees/SOURCES.md')) mal.push(`${n} : ${quoi}`); }
  interdits.forEach((x, i) => { if (bas.includes(x)) mal.push(`${n} : mot privé n° ${i + 1} de ta liste`); });
  if (appli(n) && !n.endsWith('.md')) { for (const [r, quoi] of DANGER) if (r.test(t)) mal.push(`${n} : ${quoi}`); for (const u of t.match(/https?:\/\/[^\s'"`)\\]+/g) || []) if (!ADRESSES.test(u)) mal.push(`${n} : autre site, ${u}`); }
}
// 3. Les protections de la page sont en place, et les mêmes partout.
const page = readFileSync(join(racine, 'index.html'), 'utf8'), sw = readFileSync(join(racine, 'sw.js'), 'utf8');
for (const r of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "connect-src 'self' https://world.openfoodfacts.org;", "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'"]) for (const [n, t] of [['index.html', page], ['sw.js', sw]]) if (!t.includes(r)) mal.push(`${n} : règle de sécurité absente, ${r}`);
if (/<script(?![^>]*src=)|<style|style="/.test(page)) mal.push('index.html : script ou style écrit dans la page');
// 4. La liste des fichiers et leurs empreintes sont à jour.
try { execFileSync(process.execPath, [join(ici, 'empreintes.mjs'), '--verifie'], { stdio: 'pipe' }); } catch { mal.push('sw.js : liste pas à jour, lance outils/empreintes.mjs'); }
// 5. Rien d'autre du dépôt n'a bougé, rien n'est oublié, et les messages de commit ne disent rien de privé.
const base = ['origin/main', 'main'].find(b => { try { git('rev-parse', '-q', '--verify', b); return true; } catch { return false; } });
if (base) { for (const f of git('diff', '--name-only', base + '...HEAD').split('\n').filter(Boolean)) if (!f.startsWith('muscu/')) mal.push(f + ' : hors de muscu/, ne doit pas changer'); const m = git('log', base + '..HEAD', '--format=%B').toLowerCase(); interdits.forEach((x, i) => { if (m.includes(x)) mal.push(`message de commit : mot privé n° ${i + 1}`); }); }
const reste = git('status', '--porcelain', '--', 'muscu').trim(); if (reste) console.log('note  pas encore enregistré dans Git :\n' + reste);
if (mal.length) { console.error('ECHEC\n' + [...new Set(mal)].join('\n')); process.exit(1); } console.log(`ok    ${tous.length} fichiers contrôlés, rien à signaler`);

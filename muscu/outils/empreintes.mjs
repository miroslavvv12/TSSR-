// Écrit dans sw.js la liste des fichiers de l'appli avec leur empreinte. À lancer avant chaque publication.
// node muscu/outils/empreintes.mjs [dossier]      (--verifie : échoue si la liste n'est pas à jour)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), verifie = args.includes('--verifie');
const racine = args.find(a => !a.startsWith('--')) || join(dirname(fileURLToPath(import.meta.url)), '..');
const sha = x => createHash('sha256').update(x).digest('hex');
const marche = d => readdirSync(d).flatMap(f => { const c = join(d, f); return statSync(c).isDirectory() ? marche(c) : [c]; });

const chemins = ['index.html', 'manifest.webmanifest', ...['css', 'icones', 'js'].flatMap(d => marche(join(racine, d)).map(c => relative(racine, c)))].sort();
const fichiers = Object.fromEntries(chemins.map(c => [c, sha(readFileSync(join(racine, c)))]));
const version = readFileSync(join(racine, 'js/version.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const sw = readFileSync(join(racine, 'sw.js'), 'utf8');
const liste = JSON.stringify({ version, empreinte: sha(version + JSON.stringify(fichiers)).slice(0, 12), fichiers });
const neuf = sw.replace(/\/\*LISTE\*\/[\s\S]*?\/\*FIN\*\//, () => `/*LISTE*/${liste}/*FIN*/`);
if (verifie) { if (neuf !== sw) { console.error('sw.js n\'est pas à jour : lance muscu/outils/empreintes.mjs'); process.exit(1); } console.log('ok    liste des fichiers à jour'); }
else { writeFileSync(join(racine, 'sw.js'), neuf); console.log(`${chemins.length} fichiers, version ${version}`); }

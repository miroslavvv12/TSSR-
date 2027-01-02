// Les documents de l'appli, déchiffrés en mémoire tant que l'appli est ouverte, chiffrés dans le téléphone.
// Même le nom d'un document est caché : la base ne montre qu'un identifiant illisible, et une taille arrondie.
import { chiffre, dechiffre } from '../securite/chiffrement.js';
import { utf8, texte, enBase64 } from '../securite/octets.js';
import { litTout, ecrit } from './base.js';
import { verifie, DEFAUTS } from './schema.js';

const SOMMAIRE = '~sommaire', PAS = 1024, GARDEES = 3;

function emballe(objet) {
  const o = utf8(JSON.stringify(objet)), r = new Uint8Array(Math.ceil((o.length + 1) / PAS) * PAS).fill(32);
  r.set(o);
  return r;
}

export class Documents {
  #cles; #docs = new Map(); #rev = {}; #file = Promise.resolve();
  manquants = [];
  constructor(cles) { this.#cles = cles; }

  async #id(nom) { return enBase64(new Uint8Array(await crypto.subtle.sign('HMAC', this.#cles.noms, utf8('doc|' + nom)))); }

  async #scelle(nom, rev, valeur) {
    const id = await this.#id(nom);
    return { id, ...await chiffre(this.#cles.contenu, emballe({ n: nom, r: rev, v: valeur }), 'doc|' + id) };
  }

  async charge() {
    const lus = await Promise.all((await litTout('documents')).map(async ({ valeur: e }) => {
      try { return JSON.parse(texte(await dechiffre(this.#cles.contenu, e, 'doc|' + e.id))); } catch { return null; }
    }));
    let sommaire = {};
    for (const d of lus) if (d) d.n === SOMMAIRE ? sommaire = d.v : (this.#docs.set(d.n, d.v), this.#rev[d.n] = d.r);
    // Le sommaire dit ce qui devrait être là : un document abîmé, effacé ou remplacé par un ancien se voit.
    this.manquants = Object.keys(sommaire).filter(n => this.#rev[n] !== sommaire[n]);
    return this;
  }

  lis(nom) {
    const v = this.#docs.get(nom);
    return structuredClone(v === undefined ? DEFAUTS[nom] : v);
  }
  noms(debut) { return [...this.#docs.keys()].filter(n => n.startsWith(debut)).sort(); }
  // Lit, modifie et enregistre en une fois.
  async change(nom, f) { const v = this.lis(nom), r = f(v); await this.ecris(nom, r === undefined ? v : r); return r === undefined ? v : r; }
  tout() { return Object.fromEntries([...this.#docs].map(([n, v]) => [n, structuredClone(v)])); }
  ecris(nom, valeur) { return this.ecrisPlusieurs({ [nom]: valeur }); }

  // Écrit tout d'un coup, ou rien. « remplace » efface aussi ce qui n'est pas dans la liste.
  ecrisPlusieurs(docs, { remplace = false, controle = true } = {}) {
    const propres = Object.entries(docs).map(([n, v]) => [n, controle ? verifie(n, v) : structuredClone(v)]);
    const suite = this.#file.then(async () => {
      const rev = { ...this.#rev }, retires = remplace ? [...this.#docs.keys()].filter(n => !Object.hasOwn(docs, n)) : [];
      for (const n of retires) delete rev[n];
      for (const [n] of propres) rev[n] = (rev[n] || 0) + 1;
      const scelles = await Promise.all([...propres.map(([n, v]) => this.#scelle(n, rev[n], v)), this.#scelle(SOMMAIRE, 0, rev)]);
      const aRetirer = await Promise.all(retires.map(n => this.#id(n)));
      await ecrit(['documents'], m => { for (const id of aRetirer) m.delete(id); for (const s of scelles) m.put(s); });
      // La mémoire ne change que si le téléphone a bien enregistré.
      for (const n of retires) this.#docs.delete(n);
      for (const [n, v] of propres) this.#docs.set(n, v);
      this.#rev = rev; this.manquants = [];
    });
    this.#file = suite.catch(() => {});
    return suite;
  }

  // Copies automatiques, chiffrées elles aussi, faites avant une migration ou une restauration.
  async copie(raison) {
    const e = await chiffre(this.#cles.contenu, emballe({ date: new Date().toISOString(), raison, docs: this.tout() }), 'copie');
    const anciennes = (await litTout('copies')).map(c => c.cle).sort((a, b) => a - b);
    await ecrit(['copies'], m => { m.add(e); for (const c of anciennes.slice(0, Math.max(0, anciennes.length - GARDEES + 1))) m.delete(c); });
  }

  async copies() {
    const r = await Promise.all((await litTout('copies')).map(async ({ cle, valeur }) => {
      try { return { cle, ...JSON.parse(texte(await dechiffre(this.#cles.contenu, valeur, 'copie'))) }; } catch { return null; }
    }));
    return r.filter(Boolean).sort((a, b) => b.cle - a.cle);
  }
}

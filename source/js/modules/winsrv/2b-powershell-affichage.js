/* =====================================================================
   PowerShell simulé, 3 : la mise en page à l'écran.
   Une ligne de commande (ou un script) = une seule séance : le premier objet décide de la forme.
   Tableau jusqu'à 4 propriétés, liste à partir de 5. Un objet d'une autre forme donne des cases vides, comme en vrai.
   ===================================================================== */
const WsAff = (() => {
const { Obj, Hash, Rec, SB, lc } = WsPS, { scr, str, dLong, dFr, dFmt, member, props, errTxt, entree } = WsVal;
const cell = v => v == null ? '' : Array.isArray(v) || v instanceof Hash ? '{' + (v instanceof Hash ? v.keys() : v).slice(0, 4).map(x => x == null ? '$null' : str(x)).join(', ') + ((v.length ?? v.size) > 4 ? '...' : '') + '}' : scr(v);
const plat = t => t.replace(/\s*\r?\n\s*/g, ' ');
const dh = d => d ? dFmt(d, 'dd/MM/yyyy') + '  ' + dFmt(d, 'HH:mm').padStart(8) : '';
/* Vues propres à un type. c : [titre, largeur (négatif = à droite, 0 = le reste), lecture] ; g : titre de groupe */
const col = (t, w, f) => [t, w, f || (o => cell(member(o, t)))];
const VUES = {
  hash: { c: [col('Name', 30), col('Value', 0)] },
  group: { c: [col('Count', -5), col('Name', 25), col('Group', 0)] }, group0: { c: [col('Count', -5), col('Name', 0)] },
  file: { c: [col('Mode', 7), col('LastWriteTime', -26, o => dh(o.get('LastWriteTime'))), col('Length', -14), col('Name', 0)], g: o => '\n\n    Répertoire : ' + (o.h.dos || '') + '\n' },
  member: { c: [col('Name'), col('MemberType'), col('Definition')], auto: 1, g: o => '\n\n   TypeName : ' + o.h.de },
  cmdlet: { c: [col('CommandType', 15), col('Name', 50, o => o.h && o.h.vers ? o.get('Name') + ' -> ' + o.h.vers : o.get('Name')), col('Version', 10), col('Source', 0)] },
  'System.Management.Automation.PathInfo': { c: [col('Path')], auto: 1 },
  psvar: { c: [col('Name', 30), col('Value', 0)] }, hist: { c: [col('Id', -4), col('CommandLine', 0)] },
  service: { c: [col('Status', 8), col('Name', 18), col('DisplayName', 0)] }, process: { c: [['Handles', -7, o => scr(o.get('Handles'))], ['NPM(K)', -7, o => scr(Math.round(o.get('NPM') / 1024))], ['PM(K)', -8, o => scr(Math.round(o.get('PM') / 1024))], ['WS(K)', -10, o => scr(Math.round(o.get('WS') / 1024))], ['CPU(s)', -10, o => scr(o.get('CPU'))], ['Id', -7, o => scr(o.get('Id'))], ['SI', -3, o => scr(o.get('SI'))], ['ProcessName', 0, o => o.get('Name')]] } };
const LISTES = /^Gp(o|Link|Perm|Bk)$|^(measure|ADPolicy|ADOpt|AdDel)$|^(Tsk|WB)|^(VHD|VMHost|IUpdate|Fw(Regle|Profil)|Wsus(Abon|Conf|Sync))$/;
const vueDe = v => v instanceof Hash ? 'hash' : v instanceof Obj ? v.t === 'dir' ? 'file' : v.t === 'entry' ? 'hash' : v.t === 'func' || v.t === 'alias' ? 'cmdlet' : v.t === 'group' && !v.h ? 'group' : VUES[v.t] ? v.t : '' : '';
const droite = v => typeof v === 'number' || typeof v === 'boolean';
const cale = (t, w, d) => { if (t.length > w) t = w > 3 ? t.slice(0, w - 3) + '...' : t.slice(0, w); return d ? t.padStart(w) : t.padEnd(w); };
/* Colonnes calées sur le contenu : la dernière rétrécit, puis disparaît si la fenêtre est trop étroite */
function largeurs(T, R, W) { const w = T.map((t, i) => Math.max(t.length, ...R.map(r => r[i].length))); let n = w.length; const tot = () => w.slice(0, n).reduce((a, b) => a + b + 1, -1); while (n && tot() > W) { const x = w[n - 1] - (tot() - W); if (x < 4 && n > 1) { n--; continue; } w[n - 1] = Math.max(1, x); break; } return w.slice(0, n); }
const enTete = (T, w, d) => [T.slice(0, w.length).map((t, i) => cale(t, w[i], d[i])).join(' '), T.slice(0, w.length).map((t, i) => cale('-'.repeat(Math.min(t.length, w[i])), w[i], d[i])).join(' ')];
const rang = (r, w, d) => w.map((x, i) => cale(r[i], x, d[i])).join(' ').replace(/\s+$/, '');
function coupe(t, w) { const L = []; for (let l of t.split(/\r?\n/)) { while (l.length > w) { let k = l.lastIndexOf(' ', w - 1); if (k <= 0) k = w; L.push(l.slice(0, k)); l = l.slice(l[k] === ' ' ? k + 1 : k); } L.push(l); } return L; }
function fiche(o, C, W) { const sp = !C && VUES[o.t] && VUES[o.t].L; if (sp) o = new Obj(Object.fromEntries(sp(o))); const P = C || Object.keys(o.p), n = Math.max(0, ...P.map(k => k.length)); return P.map(k => { const v = o.p[k]; return k.padEnd(n) + ' : ' + coupe(cell(v), Math.max(10, W - n - 3)).join('\n' + ' '.repeat(n + 3)); }); }
const enObj = v => v instanceof Obj ? v : new Obj(props(v));

class Ecran {
  constructor(sort, W) { this.sort = sort; this.W = W || 120; this.L = []; this.m = null; }
  ecrit(...t) { this.L.push(...t); }
  /* rend ce qui attend : un tableau n'est mesuré qu'une fois toutes ses lignes connues */
  rend() { if (this.m && this.m.R && this.m.R.length) this.lignes(); if (this.L.length) { const t = this.L.join('\n'); this.L = []; this.sort(t); } }
  fin() { if (this.m) { this.lignes(); if (this.m.k === 'T') this.ecrit('', ''); else if (this.m.k === 'L') this.ecrit('', ''); else this.ecrit(''); this.m = null; } this.rend(); }
  lignes() { const m = this.m; if (!m || m.k !== 'T' || !m.R || !m.R.length) return; const L = m.R; m.R = []; if (m.v && !m.v.auto) { for (const o of L) this.ligneVue(o); return; }
    if (m.v) { for (let i = 0; i < L.length;) { const g = m.v.g && m.v.g(L[i]); let j = i; while (j < L.length && (!m.v.g || m.v.g(L[j]) === g)) j++; const G = L.slice(i, j), R = G.map(o => m.v.c.map(c => plat(c[2](o)))); const T = m.v.c.map(c => c[0]), w = largeurs(T, R, this.W); if (g && i) this.ecrit(''); if (g) this.ecrit(g); this.ecrit('', ...enTete(T, w, [])); for (const r of R) this.ecrit(rang(r, w, [])); i = j; } return; }
    const R = L.map(o => m.C.map(k => plat(cell(enObj(o).get(k))))); if (!m.w) { m.w = largeurs(m.C, R, this.W); if (!m.sansT) this.ecrit('', ...enTete(m.C, m.w, m.d)); else this.ecrit(''); } for (const r of R) this.ecrit(rang(r, m.w, m.d)); }
  ligneVue(o) { const m = this.m, V = m.v.c, g = m.v.g ? m.v.g(o) : 0, d = V.map(c => c[1] < 0), used = V.reduce((a, c) => a + Math.abs(c[1]) + 1, -1), w = V.map(c => Math.abs(c[1]) || Math.max(4, this.W - used)); if (m.g !== g) { if (m.g !== undefined) this.ecrit(''); m.g = g; if (g) this.ecrit(g); this.ecrit('', ...enTete(V.map(c => c[0]), w, d).map(x => x.replace(/\s+$/, ''))); } this.ecrit(rang(V.map(c => plat(c[2](o))), w, d)); }
  push(v) { if (v == null) return;
    if (v instanceof Obj && v.t === 'fmt') { this.fin(); return this.forme(v); }
    if (v instanceof Rec) { this.lignes(); this.rend(); return this.sort(errTxt(v), 'er'); }
    if (v instanceof Date) { this.lignes(); if (!this.m) { this.m = { k: 'D' }; this.ecrit(''); } return this.ecrit(dLong(v)); }
    if (typeof v !== 'object' || v instanceof SB || v instanceof WsPS.Sec || v instanceof WsPS.Typ && !this.m && 0) { this.lignes(); return this.ecrit(...scr(v).split('\n')); }
    if (Array.isArray(v)) { for (const x of v) this.push(x); return; }
    if (v instanceof WsPS.Typ) v = new Obj({ IsPublic: true, IsSerial: true, Name: member(v, 'Name'), BaseType: v.n === 'string' || /\[\]$/.test(v.n) ? 'System.Object' : 'System.ValueType' }, 'type');
    if (v instanceof Hash) { this.debut(v, 'hash'); for (const [k, x] of v.list()) this.suite(entree(k, x), 'hash'); return; }
    if (v instanceof Obj && v.L) { for (const x of v.L) this.push(x); return; }
    if (v instanceof Obj && v.t === 'match') { this.lignes(); if (!this.m || !this.m.mt) { this.ecrit(''); this.m = this.m || { k: 'L', mt: 1 }; } return this.ecrit(str(v)); }
    if (v instanceof Obj && v.s != null && !vueDe(v) && !LISTES.test(v.t) && !/Version$|\.Guid$/.test(v.t)) { this.lignes(); return this.ecrit(str(v)); }
    this.suite(v, vueDe(v)); }
  debut(v, n) { if (!this.m && n) this.m = { k: 'T', v: VUES[n], n, R: [] }; }
  suite(v, n) { if (!this.m) { if (n) this.debut(v, n); else { const o = enObj(v), C = Object.keys(o.p); if (!C.length) return; if (C.length > 4 || LISTES.test(o.t)) { this.m = { k: 'L', n: '' }; this.ecrit('', ''); } else this.m = { k: 'T', n: '', C, d: C.map(k => droite(o.p[k])), R: [] }; } }
    const m = this.m, o = enObj(v); if ((m.n === n || m.n === 'group' && n === 'group0') && !m.mt) { if (m.k === 'T') { if (m.v && !m.v.auto) this.ligneVue(v); else m.R.push(v); } else { this.ecrit(...fiche(o, null, this.W), ''); } return; }
    /* un autre type que celui de la séance : fiche à part */
    this.lignes(); this.ecrit('', ...fiche(n === 'hash' ? v : o, null, this.W), ''); }
  /* résultat de Format-Table, Format-List, Format-Wide */
  forme(f) { if (f.texte != null) return this.ecrit(...f.texte.split('\n')); }
}
/* Format-Table : L = lignes [Obj], C = colonnes [{t, d}], déjà calculées */
function tableau(T, R, d, W, o = {}) { const E = R.map(r => r.map(x => plat(typeof x === 'string' ? x : cell(x)))), D = d || T.map((_, i) => { const x = R.map(r => r[i]).find(z => z != null); return droite(x); }), w = o.wrap ? T.map((t, i) => Math.max(t.length, ...E.map(r => r[i].length))) : largeurs(T, E, W || 120);
  const L = o.nu ? [''] : ['', ...enTete(T, w, D)]; for (const r of E) L.push(rang(r, w, D)); L.push('', ''); return L.map(x => x.replace(/\s+$/, '')).join('\n'); }
function listes(L, W) { const R = ['', '']; for (const o of L) R.push(...fiche(o, null, W || 120), ''); R.push('', ''); return R.join('\n'); }
/* Texte d'une suite d'objets, comme à l'écran */
function texte(L, W) { const T = [], e = new Ecran(t => T.push(t), W); for (const v of L) e.push(v); e.fin(); return T.join('\n'); }
/* « $variable > fichier » : PowerShell 5.1 n'achève pas la mise en page. Pas de lignes vides à la fin, et un tableau de [pscustomobject] reste vide */
function brut(L, W) { const T = [], e = new Ecran(t => T.push(t), W); for (const v of L) e.push(v); if (e.m && e.m.R && e.m.R.length) e.ecrit(''); if (e.L.length) T.push(e.L.join('\n')); return { t: T.join('\n'), perdu: !!(e.m && e.m.R && e.m.R.length) }; }
return { Ecran, tableau, listes, texte, brut, cell, fiche, VUES, vueDe, enObj, largeurs };
})();

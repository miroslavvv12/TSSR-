/* =====================================================================
   PowerShell simulé, 1 : les valeurs et la lecture du langage (Windows PowerShell 5.1, en français).
   Chaque nœud garde sa place dans le texte (s, e) : un message d'erreur montre la ligne et souligne la faute, comme le vrai.
   Comparé au vrai PowerShell par outils/tests/ps_vrai.py. Un nouveau comportement = un script de plus dans ps_vrai.txt.
   ===================================================================== */
const WsPS = (() => {
const lc = WsAD.lc;
/* Erreur : m message, aide = explication de l'appli, x = { id, cat, r: exception, t: objet visé, tt: son type, cmd } */
class PsErr extends Error { constructor(m, aide, x) { super(m); this.aide = aide || ''; this.x = typeof x === 'object' && x || {}; } }

/* ---------- Valeurs ---------- */
/* Objet : propriétés dans l'ordre, lues sans tenir compte des majuscules. t = type, i = numéro dans l'annuaire */
class Obj { constructor(p, t, i) { this.p = p; this.t = t || ''; this.i = i; }
  key(n) { if (Object.prototype.hasOwnProperty.call(this.p, n)) return n; n = lc(n); return Object.keys(this.p).find(k => lc(k) === n); }
  get(n) { const k = this.key(n); return k == null ? null : this.p[k]; }
  set(n, v) { const k = this.key(n); this.p[k == null ? n : k] = v; } }
/* Table de hachage : clé → valeur, sans tenir compte des majuscules */
class Hash { constructor(L, ord) { this.m = new Map(); this.ord = !!ord; for (const [k, v] of L || []) this.set(k, v); }
  static c(k) { return typeof k === 'string' ? 's' + lc(k) : typeof k + String(k); }
  has(k) { return this.m.has(Hash.c(k)); } get(k) { const x = this.m.get(Hash.c(k)); return x ? x[1] : null; }
  set(k, v) { const c = Hash.c(k), x = this.m.get(c); this.m.set(c, [x ? x[0] : k, v]); } del(k) { this.m.delete(Hash.c(k)); }
  keys() { return [...this.m.values()].map(x => x[0]); } vals() { return [...this.m.values()].map(x => x[1]); } list() { return [...this.m.values()]; } get size() { return this.m.size; } }
class Sec { constructor(v) { this.v = v; } }
class Span { constructor(ms) { this.ms = ms; } }
class SB { constructor(b, s, src) { this.b = b; this.s = s; this.src = src; } }
class Typ { constructor(n) { this.n = n; } }
/* Erreur gardée dans $Error */
class Rec { constructor(o) { Object.assign(this, o); } }

const TYPES = { string: 'System.String', int: 'System.Int32', int32: 'System.Int32', long: 'System.Int64', int64: 'System.Int64', double: 'System.Double', float: 'System.Double', single: 'System.Double', decimal: 'System.Decimal', bool: 'System.Boolean', boolean: 'System.Boolean', switch: 'System.Management.Automation.SwitchParameter', datetime: 'System.DateTime', timespan: 'System.TimeSpan', char: 'System.Char', array: 'System.Array', object: 'System.Object', hashtable: 'System.Collections.Hashtable', pscustomobject: 'System.Management.Automation.PSCustomObject', psobject: 'System.Management.Automation.PSObject', ordered: 'System.Collections.Specialized.OrderedDictionary', scriptblock: 'System.Management.Automation.ScriptBlock', securestring: 'System.Security.SecureString', regex: 'System.Text.RegularExpressions.Regex', void: 'System.Void', math: 'System.Math', guid: 'System.Guid', environment: 'System.Environment', console: 'System.Console', ipaddress: 'System.Net.IPAddress', pscredential: 'System.Management.Automation.PSCredential', version: 'System.Version', convert: 'System.Convert', byte: 'System.Byte',
  'io.path': 'System.IO.Path', 'io.file': 'System.IO.File', 'text.encoding': 'System.Text.Encoding', 'collections.arraylist': 'System.Collections.ArrayList', 'collections.generic.list': 'System.Collections.Generic.List`1', 'management.automation.pscredential': 'System.Management.Automation.PSCredential' };
const COURT = {}; for (const k in TYPES) if (!COURT[lc(TYPES[k])]) COURT[lc(TYPES[k])] = k;
const TO = { service: 'System.ServiceProcess.ServiceController', process: 'System.Diagnostics.Process', ADUser: 'Microsoft.ActiveDirectory.Management.ADUser', ADGroup: 'Microsoft.ActiveDirectory.Management.ADGroup', ADOrganizationalUnit: 'Microsoft.ActiveDirectory.Management.ADOrganizationalUnit', ADComputer: 'Microsoft.ActiveDirectory.Management.ADComputer', ADObject: 'Microsoft.ActiveDirectory.Management.ADObject', ADPrincipal: 'Microsoft.ActiveDirectory.Management.ADPrincipal', ADAccount: 'Microsoft.ActiveDirectory.Management.ADAccount', ADDomain: 'Microsoft.ActiveDirectory.Management.ADDomain', ADPolicy: 'Microsoft.ActiveDirectory.Management.ADDefaultDomainPasswordPolicy',
  file: 'System.IO.FileInfo', dir: 'System.IO.DirectoryInfo', group: 'Microsoft.PowerShell.Commands.GroupInfo', measure: 'Microsoft.PowerShell.Commands.GenericMeasureInfo', texte: 'Microsoft.PowerShell.Commands.TextMeasureInfo', member: 'Microsoft.PowerShell.Commands.MemberDefinition', match: 'Microsoft.PowerShell.Commands.MatchInfo', cmdlet: 'System.Management.Automation.CmdletInfo', func: 'System.Management.Automation.FunctionInfo', alias: 'System.Management.Automation.AliasInfo', psvar: 'System.Management.Automation.PSVariable', hist: 'Microsoft.PowerShell.Commands.HistoryInfo', date: 'System.DateTime', entry: 'System.Collections.DictionaryEntry', type: 'System.RuntimeType' };
const int = v => Number.isInteger(v) && Math.abs(v) < 2147483648;
function typeName(v) { if (v == null) return ''; if (typeof v === 'string') return 'System.String'; if (typeof v === 'number') return int(v) ? 'System.Int32' : Number.isInteger(v) && Math.abs(v) < 1e15 ? 'System.Int64' : 'System.Double'; if (typeof v === 'boolean') return 'System.Boolean';
  if (v instanceof Date) return TYPES.datetime; if (Array.isArray(v)) return v.ty ? v.ty === 'List' ? 'System.Collections.Generic.List`1' : 'System.Collections.ArrayList' : 'System.Object[]'; if (v instanceof Hash) return v.ord ? TYPES.ordered : TYPES.hashtable; if (v instanceof SB) return TYPES.scriptblock; if (v instanceof Rec) return 'System.Management.Automation.ErrorRecord'; if (v instanceof Span) return TYPES.timespan; if (v instanceof Sec) return TYPES.securestring; if (v instanceof Typ) return TO.type;
  return v.t === 'Sel' && v.de ? 'Selected.' + v.de : TO[v.t] || (v.t && /\./.test(v.t) ? v.t : TYPES.pscustomobject); }

/* ---------- Lecture ---------- */
const L_ = '\\p{L}\\p{M}\\w', MOT = new RegExp('^[' + L_ + ']+', 'u'), KW = /^(if|foreach|while|for|function|filter|param|try|trap|switch|do|return|break|continue|throw|exit|class|enum|workflow|configuration|data|begin|process|end)(?![\w\-\\.])/i;
const VAR = new RegExp('^\\$(?:\\{([^}]+)\\}|((?:(?:global|script|local|private|using|env|variable|function):)?[' + L_ + ']+)|([$?^]))', 'iu');
const OPS = { cmp: /^-(?:[ci]?(?:eq|ne|like|notlike|match|notmatch|gt|lt|ge|le|contains|notcontains|in|notin|split|replace)|join|isnot|is|as)(?![\w-])/i, log: /^-(?:and|or|xor)(?![\w-])/i, bit: /^-(?:band|bor|bxor|shl|shr)(?![\w-])/i, fmt: /^-f(?![\w-])/i };
class P {
  constructor(s, filtre, src) { this.s = s; this.i = 0; this.f = !!filtre; this.src = src || { t: s }; }
  er(m, id, s = this.i, e = s + 1, aide, inc) { const x = new PsErr(m, aide, { id, cat: 'ParserError', r: 'ParentContainsErrorRecordException', sans: 1 }); x.pos = { s, e, src: this.src }; x.inc = !!inc || (inc === undefined && this.fini(s)); return x; }
  /* la faute est au bout du texte : dans la console, PowerShell attend la suite */
  fini(s) { return !this.s.slice(s).trim(); }
  n(k, s, o) { return Object.assign({ k, s, e: this.i }, o); }
  get c() { return this.s[this.i]; }
  eof() { return this.i >= this.s.length; }
  m(r) { const x = r.exec(this.s.slice(this.i, this.i + 400)); if (x) this.i += x[0].length; return x; }
  at(r) { return r.test(this.s.slice(this.i, this.i + 60)); }
  ws(nl) { for (;;) { const c = this.c; if (c === ' ' || c === '\t' || c === '\r' || c === '\u00a0' || c === '\ufeff') this.i++; else if (c === '\n' && nl) this.i++;
    else if (c === '`' && /^`\r?\n/.test(this.s.slice(this.i, this.i + 3))) this.i = this.s.indexOf('\n', this.i) + 1; else if (c === '`' && this.fini(this.i + 1)) throw this.er('Caractère de suite de ligne incomplet.', 'IncompleteLine', this.i, this.i + 1, '', true);
    else if (c === '#') { while (!this.eof() && this.c !== '\n') this.i++; } else if (c === '<' && this.s[this.i + 1] === '#') { const j = this.s.indexOf('#>', this.i + 2); if (j < 0) throw this.er('Le terminateur « #> » est manquant du commentaire multiligne.', 'MissingTerminatorMultiLineComment', this.i, this.i + 2, '', true); this.i = j + 2; } else return; } }
  mot() { const x = this.at(/^["']/) ? null : /^[^\s;|(){}]+/.exec(this.s.slice(this.i, this.i + 200)); if (this.at(/^["']/)) { const j = this.i; this.str(); const t = this.s.slice(j, this.i); this.i = j; return t; } return x ? x[0] : this.c || ''; }
  inat(aide) { const t = this.mot(); return this.er(`Jeton inattendu « ${t} » dans l’expression ou l’instruction.`, 'UnexpectedToken', this.i, this.i + t.length, aide); }
  /* Suite d'instructions, jusqu'à la fermeture */
  stms(fin, o) { const L = []; for (;;) { this.ws(true); while (this.c === ';') { this.i++; this.ws(true); }
    if (this.eof()) { if (fin) throw this.ferme(fin, o); return L; }
    if (fin && this.c === fin) { this.i++; return L; }
    if (/[)}\]]/.test(this.c)) throw this.inat('Une parenthèse ou une accolade est fermée sans avoir été ouverte.');
    L.push(this.stmt()); this.ws();
    if (!this.eof() && !/[;\n]/.test(this.c) && this.c !== fin && !/[}\n]/.test(this.s[this.i - 1])) throw this.inat('Vérifie les guillemets, et sépare deux commandes par ; ou un retour à la ligne.'); } }
  ferme(fin, o) { return fin === '}' ? this.er('Accolade fermante « } » manquante dans le bloc d\'instruction ou définition du type manquante.', 'MissingEndCurlyBrace', o, o + 1, 'Chaque { ouverte doit être refermée par }.', true) : this.er('Parenthèse fermante « ) » manquante dans l’expression.', 'MissingEndParenthesisInExpression', this.i, this.i + 1, 'Chaque ( ouverte doit être refermée par ).', true); }
  brace(mk) { this.ws(true); if (this.c !== '{') throw mk(); const o = this.i++; return this.stms('}', o); }
  par(mot) { this.ws(); if (this.c !== '(') { while (/[ \t]/.test(this.s[this.i - 1])) this.i--; throw mot === 'if' ? this.er('Parenthèse ouvrante « ( » manquante après « if » dans l’instruction If.', 'MissingOpenParenthesisInIfStatement', this.i, this.i + 1, 'La condition se met entre parenthèses : if ($x -eq 5) { … }') : this.er(`Parenthèse ouvrant « ( » manquante après le mot clé « ${mot} ».`, 'MissingOpenParenthesisAfterKeyword', this.i, this.i + 1, 'La condition se met entre parenthèses.'); } this.i++; const nc = this.nc; this.nc = 0; this.ws(true); if (this.c === ')') throw this.er(`Vous devez fournir une expression après « ${mot} ».`, 'MissingExpression', this.i); const e = this.stmt(); this.ws(true); if (this.c !== ')') throw this.eof() ? this.ferme(')') : this.inat('Il manque sans doute une parenthèse ) juste avant.'); this.i++; this.nc = nc; return e; }
  /* Corps d'une fonction, d'un script ou d'un bloc : param, begin, process, end */
  corps(fin, o) { const B = { P: null, cb: null }, s0 = this.i; this.ws(true); const j = this.i, A = [];
    try { while (this.c === '[') { const a = this.attr(); if (!a.a) break; A.push(a); this.ws(true); } } catch (e) { if (!(e instanceof PsErr)) throw e; }
    if (this.at(/^param[\s(]/i)) { this.i += 5; this.ws(true); if (this.c !== '(') throw this.inat('Après param, il faut une parenthèse : param($Nom)'); this.i++; B.P = this.params(); B.cb = A.find(a => a.n === 'cmdletbinding') || null; } else this.i = j;
    this.ws(true); while (B.P && this.c === ';') { this.i++; this.ws(true); }
    if (this.at(/^(begin|process|end)[\s{]/i)) { for (;;) { this.ws(true); while (this.c === ';') { this.i++; this.ws(true); } if (this.eof() || this.c === fin) break; const k = this.m(/^(begin|process|end)(?=[\s{])/i); if (!k) throw this.inat('Une fonction qui a un bloc process ne contient que begin, process et end.'); B[{ begin: 'beg', process: 'pro', end: 'end' }[lc(k[1])]] = this.brace(() => this.inat()); } if (this.eof()) { if (fin) throw this.ferme(fin, o); } else this.i++; } else B.L = this.stms(fin, o);
    B.s = s0; return B; }
  params() { const L = [], nc = this.nc; this.nc = 1; for (;;) { this.ws(true); if (this.eof()) throw this.ferme(')'); if (this.c === ')') { this.i++; break; } if (this.c === ',') { this.i++; continue; }
      const p = { A: [], T: [], s: this.i }; while (this.c === '[') { const a = this.attr(); (a.a ? p.A : p.T).push(a); this.ws(true); }
      const v = this.m(VAR); if (!v) throw this.inat('Un paramètre s\'écrit $Nom.'); p.n = v[1] || v[2]; p.e = this.i; this.ws(true); if (this.c === '=') { this.i++; this.ws(true); p.d = this.expr(); } L.push(p); this.ws(true); if (this.c !== ',' && this.c !== ')') throw this.eof() ? this.ferme(')') : this.inat('Les paramètres se séparent par une virgule.'); } this.nc = nc; return L; }
  /* [type] ou [Attribut(…)] */
  attr() { const s = this.i++; this.ws(true); const s1 = this.i, x = this.m(/^[\w.+`]+(?:\[[\w.,]+(?:\[\])?\])?(?:\[\])?/); if (!x) throw this.er('Nom de type manquant après « [ ».', 'MissingTypename', this.i); const e1 = this.i, n = lc(x[0]).replace(/^system\./, '').replace(/attribute$/, ''); this.ws(true);
    if (this.c === '(') { this.i++; const A = [], N = {}, nc = this.nc; this.nc = 1; for (;;) { this.ws(true); if (this.eof()) throw this.ferme(')'); if (this.c === ')') { this.i++; break; } if (this.c === ',') { this.i++; continue; } let k = /^(\w+)\s*=/.exec(this.s.slice(this.i, this.i + 80)); if (k) { this.i += k[0].length; this.ws(true); N[lc(k[1])] = this.expr(); } else if ((k = null, /^[A-Za-z]\w*\s*[,)]/.test(this.s.slice(this.i, this.i + 80)))) N[lc(this.m(/^\w+/)[0])] = true; else A.push(this.expr()); } this.nc = nc; this.ws(true); if (this.c !== ']') throw this.inat(); this.i++; return { a: 1, n, A, N, s, e: this.i }; }
    if (this.c !== ']') throw this.eof() ? this.er('Crochet « ] » manquant à la fin du littéral d’attribut ou de type.', 'EndSquareBracketExpectedAtEndOfAttribute', this.i, this.i + 1, '', true) : this.inat(); this.i++; return { n, t: x[0], s, e: this.i, s1, e1 }; }

  stmt() { const s = this.i; let lab = null, x = /^:(\w+)\s+(?=(foreach|for|while|do|switch)\b)/i.exec(this.s.slice(s, s + 80)); if (x) { lab = lc(x[1]); this.i += x[0].length; }
    const k = this.at(KW) && lc(this.m(KW)[1]), N = o => Object.assign(this.n(k, s, o), lab ? { lab } : null), corps = m => () => this.er(`Bloc d’instruction manquant après ${m}.`, 'MissingStatementBlock', this.i, this.i + 1, 'Les instructions se mettent entre accolades : { … }');
    switch (k) {
      case false: return this.pipe();
      case 'if': { const C = []; let c = this.par('if'), j = this.i; this.ws(true); if (this.c !== '{') { const z = this.eof(); this.i = j; throw this.er('Bloc d’instruction manquant après if ( condition ).', 'MissingStatementBlock', this.i - 1, this.i, 'Les instructions se mettent entre accolades : if (…) { … }', z); } C.push([c, this.brace()]); let el = null;
        for (;;) { j = this.i; this.ws(true); if (this.m(/^elseif(?=[\s(])/i)) { c = this.par('elseif'); C.push([c, this.brace(corps('la condition'))]); } else if (this.m(/^else(?=[\s{])/i)) { el = this.brace(corps('le mot clé « else »')); break; } else { this.i = j; break; } } return N({ C, el }); }
      case 'foreach': { this.ws(); if (this.c !== '(') { this.i = s; return this.pipe(); } this.i++; this.ws(true); const v = this.m(VAR); if (!v) throw this.er('Nom de variable manquant après foreach.', 'MissingVariableNameAfterForeach', this.i, this.i + 1, 'Forme attendue : foreach ($u in $liste) { … }'); const j = this.i; this.ws(true); if (!this.m(/^in(?=[\s($@"'])/i)) throw this.er('« in » manquant après la variable dans la boucle foreach.', 'MissingInInForeach', j, j + 1, 'Forme attendue : foreach ($u in $liste) { … }'); const e = this.pipe(), fe = this.i; this.ws(true); if (this.c !== ')') { if (this.eof()) throw this.ferme(')'); const x = this.inat('Il manque sans doute une parenthèse ) juste avant.'); while (/\s/.test(this.s[this.i - 1])) this.i--; x.suite = this.er('Parenthèse fermante « ) » manquante après la partie expression de la boucle foreach.', 'MissingEndParenthesisAfterForeach', this.i, this.i + 1); throw x; } this.i++; const b = this.brace(corps('la boucle foreach')); return N({ v: v[1] || v[2], ex: e, b }); }
      case 'for': { this.ws(); if (this.c !== '(') return this.par('for'); this.i++; const T = []; for (let i = 0; i < 3; i++) { this.ws(true); const f = i < 2 ? ';' : ')'; if (this.c === f) T.push(null); else { T.push(this.stmt()); this.ws(true); } if (this.c !== f) { if (this.eof()) throw this.ferme(')'); throw this.inat('Forme attendue : for ($i = 0; $i -lt 5; $i++) { … }'); } this.i++; } return N({ T, b: this.brace(corps('la boucle for')) }); }
      case 'while': { const c = this.par('while'); return N({ c, b: this.brace(corps('la boucle while')) }); }
      case 'do': { const b = this.brace(corps('le mot clé « do »')); this.ws(true); const u = this.m(/^(while|until)(?=[\s(])/i); if (!u) throw this.er('Le mot clé While ou Until est manquant dans la boucle do.', 'MissingWhileOrUntilInDoWhile', this.i, this.i + 1, 'Forme attendue : do { … } while ($condition)'); return N({ b, un: lc(u[1]) === 'until', c: this.par(lc(u[1])) }); }
      case 'switch': { let mo = '', cs = 0; for (;;) { this.ws(); const o = this.m(/^-(wildcard|regex|exact|casesensitive|w|r|c)(?=[\s(])/i); if (!o) break; const z = lc(o[1]); if (z[0] === 'w') mo = 'w'; else if (z[0] === 'r') mo = 'r'; else if (z[0] === 'c') cs = 1; } const v = this.par('switch'); this.ws(true); if (this.c !== '{') throw corps('l’instruction switch')(); const o = this.i++, C = []; let d = null;
        for (;;) { this.ws(true); while (this.c === ';') { this.i++; this.ws(true); } if (this.eof()) throw this.ferme('}', o); if (this.c === '}') { this.i++; break; } const df = this.m(/^default(?=[\s{])/i); let c = null; if (!df) { if (this.c === '{') { const o2 = this.i, j = ++this.i; const b = this.corps('}', o2); c = this.n('sb', j - 1, { b, t: this.s.slice(j, this.i - 1) }); } else c = this.at(/^["'$(@\-+\d]/) ? this.un() : this.arg1(); } const j = this.i; const b = this.brace(() => this.er('Bloc d’instruction manquante dans la clause de l’instruction switch.', 'MissingSwitchStatementClause', j, j + 1, 'Chaque cas s\'écrit : valeur { … }')); if (df) d = b; else C.push([c, b]); } return N({ v, C, d, mo, cs }); }
      case 'function': case 'filter': { const j = this.i; this.ws(); const nm = this.m(/^[^\s({;]+/); if (!nm) throw this.er(`Nom manquant après le mot clé ${k}.`, 'MissingNameAfterKeyword', j, j + 1, 'Forme attendue : function Get-Truc { … }'); this.ws(true); let A = null; if (this.c === '(') { this.i++; A = this.params(); this.ws(true); } if (this.c !== '{') { while (/\s/.test(this.s[this.i - 1])) this.i--; throw this.er('Corps de la fonction manquant dans la déclaration de la function.', 'MissingFunctionBody', this.i, this.i + 1, 'Le corps de la fonction se met entre accolades.'); } const o = this.i++, b = this.corps('}', o); if (A) b.P = A; if (k === 'filter' && b.L) { b.pro = b.L; b.L = null; } return this.n('fn', s, { n: nm[0].replace(/^(global|script|local):/i, ''), g: /^global:/i.test(nm[0]), b, t: this.s.slice(o + 1, this.i - 1) }); }
      case 'try': { const b = this.brace(corps('le mot clé « try »')), C = []; let f = null; for (;;) { const j = this.i; this.ws(true); if (this.m(/^catch(?=[\s{[])/i)) { const T = []; this.ws(true); while (this.c === '[') { T.push(this.attr().n); this.ws(true); if (this.c === ',') { this.i++; this.ws(true); } } C.push([T, this.brace(corps('le mot clé « catch »'))]); } else if (this.m(/^finally(?=[\s{])/i)) { f = this.brace(corps('le mot clé « finally »')); break; } else { this.i = j; break; } } if (!C.length && !f) throw this.er('Le bloc Catch ou Finally manque dans l’instruction Try.', 'MissingCatchOrFinally', this.i, this.i + 1, 'Forme attendue : try { … } catch { … }'); return N({ b, C, f }); }
      case 'return': case 'throw': case 'exit': { this.ws(); const v = this.eof() || /[;\n})]/.test(this.c) ? null : this.pipe(); while (/\s/.test(this.s[this.i - 1])) this.i--; return N({ v }); }
      case 'break': case 'continue': { this.ws(); const l = this.m(/^\w+/); return N({ l: l && lc(l[0]) }); }
      case 'param': throw this.er('L’instruction « param » doit être la première du script ou de la fonction.', 'UnexpectedToken', s, s + 5, 'Place param( … ) tout en haut, avant les autres commandes.');
      case 'begin': case 'process': case 'end': this.i = s; return this.pipe();
      default: throw this.er(`« ${k} » n'est pas géré par ce simulateur.`, 'Simulateur', s, s + k.length, 'Ce mot existe dans le vrai PowerShell, mais il n\'est pas simulé ici.', false); } }

  /* Pipeline, ou affectation */
  pipe() { const s = this.i, L = []; this.ws(true);
    for (;;) { const s1 = this.i, c = this.c; if (c === undefined) throw L.length ? this.vide(s1) : this.er('Une expression est attendue.', 'ExpectedExpression', s1); if (c === '|') throw this.er('Un élément de canal vide n’est pas autorisé.', 'EmptyPipeElement', s1, s1 + 1, 'Il faut une commande de chaque côté de la barre |.', false);
      let el; if (this.estExpr()) { if (L.length) throw this.er('Les expressions ne sont autorisées que comme premier élément d’un pipeline.', 'ExpressionsMustBeFirstInPipeline', s1, s1 + this.mot().length, 'Après une barre |, il faut une commande.', false); const e = this.expr(); this.ws();
        const a = !this.f && this.m(/^([+\-*/%]?=)(?!=)/); if (a && this.cible(e)) { const j = this.i; this.ws(true); if (this.eof()) throw this.er(`Vous devez indiquer une expression de valeur après l’opérateur « ${a[1]} ».`, 'ExpectedValueExpression', j, j + 1, '', true); if (/[;)}]/.test(this.c)) throw this.er(`Vous devez indiquer une expression de valeur après l’opérateur « ${a[1]} ».`, 'ExpectedValueExpression', j); const nc = this.nc; this.nc = 0; const v = this.stmt(); this.nc = nc; while (/\s/.test(this.s[this.i - 1])) this.i--; return this.n('set', s1, { c: e, o: a[1], v }); } else if (a) throw this.er('L’expression d’affectation n’est pas valide. L’entrée d’un opérateur d’affectation doit être un objet en mesure d’accepter des affectations, comme une variable ou une propriété.', 'InvalidLeftHandSide', s1, e.e, 'Pour comparer deux valeurs, utilise -eq, pas =.', false);
        el = this.n('ex', s1, { v: e }); el.e = e.e; } else el = this.cmd();
      this.redir(el); L.push(el); this.ws();
      if (this.c === '|' && this.s[this.i + 1] !== '|') { this.i++; const j = this.i; this.ws(true); if (this.eof()) throw this.vide(j); continue; }
      if (this.c === '|' || (this.c === '&' && this.s[this.i + 1] === '&')) throw this.er(`Le jeton « ${this.s.substr(this.i, 2)} » n’est pas un séparateur d’instruction valide dans cette version.`, 'InvalidEndOfLine', this.i, this.i + 2, 'Windows PowerShell 5.1 ne connaît ni && ni ||. Sépare les commandes par ; ou teste $? avec if.', false);
      if (L.length === 1 && el.k === 'ex' && !el.rd) return el.v; const n = this.n('pipe', s, { L }); n.e = el.e; return n; } }
  vide(j) { return this.er('Un élément de canal vide n’est pas autorisé.', 'EmptyPipeElement', j, j + 1, 'Il faut une commande de chaque côté de la barre |.', true); }
  estExpr() { if (this.f) return true; const c = this.c; return /["'$(@[{\d,!]/.test(c) ? !(c === '@' && !/["'({]/.test(this.s[this.i + 1] || '')) : c === '-' || c === '+' ? this.at(/^(?:[-+]{1,2}\s*[\d.$(]|-(?:not|bnot|split|join)(?![\w-]))/i) : c === '.' && /\d/.test(this.s[this.i + 1] || ''); }
  cible(e) { return ['var', 'mem', 'idx', 'smem'].includes(e.k) || (e.k === 'cast' || e.k === 'atr') && this.cible(e.v) || e.k === 'arr' && e.L.every(x => this.cible(x)); }
  redir(el) { for (;;) { const j = this.i; this.ws(); const r = this.m(/^([1-6*])?>(>)?(&([12]))?/); if (!r) { this.i = el.k === 'ex' ? j : this.i; return; } const R = { d: r[1] || '1', aj: !!r[2] }; if (r[4]) R.m = 1; else { this.ws(); if (this.eof() || /[;|\n)}]/.test(this.c)) throw this.er('Spécification de fichier manquante après l’opérateur de redirection.', 'MissingFileSpecification', this.i, this.i + 1, 'Forme attendue : commande > fichier.txt', false); R.f = this.arg1(); } (el.rd = el.rd || []).push(R); el.e = this.i; } }

  /* Commande et arguments */
  cmd() { const s = this.i; let inv = null, x; if ((x = this.m(/^(&|\.)(?=[\s$({"'])/))) { inv = x[1]; this.ws(); if (this.eof()) throw this.er(`Une expression est attendue après « ${inv} ».`, 'ExpectedExpression'); }
    const ns = this.i, n = inv && /["'$({]/.test(this.c) ? this.post(this.prim()) : this.arg1(1), ne = this.i, A = []; if (n.k === 'bare' && /^[<>]/.test(n.v)) throw this.inat();
    for (;;) { this.ws(); if (this.eof() || /[|;\n)}&]/.test(this.c)) break; if (this.at(/^[1-6*]?>/)) break; const a0 = this.i;
      if ((x = this.m(/^[-–](\p{L}[\p{L}\w]*|\?)(:?)/u))) { const a = { p: x[1], s: a0, e: this.i }; if (x[2]) { this.ws(); a.v = this.arg(); } A.push(a); continue; }
      if ((x = this.m(/^@(\w+)/))) { A.push({ sp: x[1], s: a0, e: this.i }); continue; }
      if (this.c === ',') throw this.er('Argument manquant dans la liste de paramètres.', 'MissingArgument', this.i, this.i + 1, 'Une virgule sépare deux valeurs : il en manque une.', false);
      const v = this.arg(); A.push({ v, s: a0, e: this.i }); }
    while (this.i > ne && /\s/.test(this.s[this.i - 1])) this.i--;
    return this.n('cmd', s, { n, ns, ne, inv, A }); }
  arg() { const s = this.i, L = [this.arg1()]; for (;;) { const j = this.i; this.ws(); if (this.c === ',') { this.i++; this.ws(true); if (this.eof() || /[;|)}]/.test(this.c)) throw this.er('Argument manquant dans la liste de paramètres.', 'MissingArgument', this.i - 1, this.i, 'Une virgule sépare deux valeurs : il en manque une.'); L.push(this.arg1()); } else { this.i = j; break; } } return L.length > 1 ? this.n('arr', s, { L }) : L[0]; }
  arg1(nom) { const s = this.i, c = this.c;
    if (!nom && (/["'({]/.test(c) || c === '@' && /["'({]/.test(this.s[this.i + 1] || '') || c === '$' && this.at(/^\$(?:[\p{L}\w({?$^])/u))) { const nc = this.nc; this.nc = 1; const v = this.post(this.prim(1), 1); this.nc = nc; if (this.eof() || /[\s|;,)}(]/.test(this.c)) return v; this.i = s; }
    const Q = []; let t = ''; const pousse = () => { if (t) Q.push(t); t = ''; };
    for (;;) { const d = this.c; if (d === undefined || /[\s|;,(){}]/.test(d) && !(nom && d === ',') || (d === '&' && Q.length + t.length)) break; if (d === '"' || d === "'") { pousse(); const v = this.str(); v.k === 'str' ? Q.push(...v.L) : Q.push(v.v); } else if (d === '$' && this.at(/^\$[\p{L}\w({?]/u)) { pousse(); Q.push(this.dol(1)); } else if (d === '`') { t += this.s[this.i + 1] || ''; this.i += 2; } else { t += d; this.i++; } }
    pousse(); if (!Q.length) { if (/["']/.test(c)) return this.n('lit', s, { v: '' }); throw this.inat(); } if (Q.every(q => typeof q === 'string')) return this.n('bare', s, { v: Q.join('') }); return this.n('str', s, { L: Q }); }

  /* Chaînes */
  dol(arg) { const s = this.i; if (this.m(/^\$\(/)) { const b = this.stms(')'); return this.n('sub', s, { b }); } const x = this.m(VAR); if (!x) throw this.inat('Un nom de variable doit suivre le $.');
    if (!arg && x[2] && this.c === ':' && !x[2].includes(':')) throw this.er('Référence de variable non valide. « : » n\'était pas suivi d\'un caractère de nom de variable valide. Utilisez ${} pour délimiter le nom.', 'InvalidVariableReferenceWithDrive', s, this.i + 1, `Dans une chaîne, « $${x[2]}: » est ambigu. Écris \${${x[2]}}:`, false); return this.n('var', s, { n: x[1] || x[2] || x[3] }); }
  str() { const S = this.s, s = this.i, h = /^@(["'])[ \t]*\r?\n/.exec(S.slice(s, s + 200)); let q, fin, corps;
    if (h) { q = h[1]; const d = s + h[0].length, r = new RegExp('(^|\\r?\\n)' + q + '@'), m = r.exec(S.slice(d)); if (!m) throw this.er(`Le terminateur ${q}@ est manquant dans la chaîne.`, 'TerminatorExpectedAtEndOfString', s, S.length, `Le ${q}@ de fin doit être seul, en début de ligne.`, true); corps = d + m.index; fin = d + m.index + m[0].length; if (q === "'") { this.i = fin; return this.n('lit', s, { v: S.slice(d, corps) }); } this.i = d; } else { q = S[s]; this.i++; }
    const Q = []; let t = '', a0 = this.i; for (;;) { if (h ? this.i >= corps : false) { this.i = fin; break; } const d = this.c; if (d === undefined) throw this.er(`Le terminateur ${q} est manquant dans la chaîne.`, 'TerminatorExpectedAtEndOfString', s, S.length, 'Un guillemet a été ouvert sans être refermé.', true);
      if (!h && d === q) { if (S[this.i + 1] === q) { t += q; this.i += 2; continue; } this.i++; break; }
      if (q === '"') { if (d === '`') { const e = S[this.i + 1]; t += ({ n: '\n', t: '\t', r: '\r', 0: '\0', a: '\u0007', b: '\b' })[e] ?? e ?? ''; this.i += 2; continue; } if (d === '$' && this.at(/^\$(?:[\p{L}\w({]|\?)/u)) { if (t) Q.push(t); t = ''; Q.push(this.dol()); continue; } }
      t += d; this.i++; }
    if (t || !Q.length) Q.push(t); return Q.length === 1 && typeof Q[0] === 'string' ? this.n('lit', s, { v: Q[0] }) : this.n('str', s, { L: Q }); }

  /* Expressions : du moins prioritaire au plus prioritaire */
  bin(sub, re, suite) { const s = this.i; let a = sub.call(this); for (;;) { const j = this.i; this.ws(); const o = this.m(re); if (!o) { this.i = j; return a; } const k = this.i; this.ws(true); if (this.eof() || /[;)}\]|]/.test(this.c)) throw this.er(`Vous devez indiquer une expression de valeur après l’opérateur « ${o[0]} ».`, 'ExpectedValueExpression', k, k + 1, 'Il manque la valeur de droite.', this.eof()); a = this.n('bin', s, { o: lc(o[0]), a, b: sub.call(this) }); } }
  expr() { return this.bin(this.bit, OPS.log); }
  bit() { return this.bin(this.cmp, OPS.bit); }
  cmp() { return this.bin(this.add, OPS.cmp); }
  add() { return this.bin(this.mul, /^(?:\+(?![+=])|-(?![-=]|\p{L}))/u); }
  mul() { return this.bin(this.neg, /^[*/%](?!=)/); }
  neg() { const s = this.i; if (this.at(/^-[$(]/) || this.at(/^-\s+[\d$(]/)) { this.i++; this.ws(); const v = this.neg(); return this.n('neg', s, { v }); } return this.fmt(); }
  fmt() { return this.bin(this.ran, OPS.fmt); }
  ran() { return this.bin(this.non, /^\.\.(?!\.)/); }
  non() { const s = this.i, x = this.m(/^(?:!|-(?:not|bnot)(?![\w-]))/i); if (x) { this.ws(true); const v = this.non(); return this.n(lc(x[0]) === '-bnot' ? 'bnot' : 'non', s, { v }); } return this.vir(); }
  vir() { const s = this.i; if (this.c === ',') { this.i++; this.ws(true); const v = this.un(); return this.n('arr', s, { L: [v] }); } const e = this.un(); if (this.nc) return e; const L = [e]; for (;;) { const j = this.i; this.ws(); if (this.c === ',') { this.i++; const k = this.i; this.ws(true); if (this.eof() || /[;)}\]|]/.test(this.c)) throw this.er('Expression manquante après « , ».', 'MissingExpressionAfterToken', k, k + 1, 'Une virgule sépare deux valeurs : il en manque une.'); L.push(this.un()); } else { this.i = j; break; } } return L.length > 1 ? this.n('arr', s, { L }) : e; }
  un() { const s = this.i; let x; if ((x = this.m(/^(\+\+|--)(?=\s*\$)/))) { this.ws(); const c = this.un(); return this.n('inc', s, { c, d: x[1] === '++' ? 1 : -1, av: 1 }); }
    if ((x = this.m(/^-(split|join)(?![\w-])/i))) { this.ws(true); const v = this.un(); return this.n('una', s, { o: lc(x[1]), v }); }
    if (this.c === '[') { const j = this.i, a = this.attr(); if (a.a) { this.ws(true); const v = this.un(); return this.n('atr', s, { a, v }); } if (this.at(/^::/)) return this.post(this.n('typ', s, { t: a.n, s1: a.s1, e1: a.e1 })); const k = this.i; this.ws(); if (this.estOperande()) { const v = this.un(); return this.n('cast', s, { t: a.n, s1: a.s1, e1: a.e1, v }); } this.i = k; return this.post(this.n('typ', s, { t: a.n, s1: a.s1, e1: a.e1 })); }
    return this.post(this.prim()); }
  estOperande() { return /["'$(@[{\d,!.]/.test(this.c || '') || this.at(/^[-+]\d/) || this.at(/^-(not|split|join)\b/i); }
  prim(arg) { this.ws(); const S = this.s, s = this.i, c = this.c; let x; if (c === undefined) throw this.er('Une expression est attendue.', 'ExpectedExpression', s, s + 1, '', true);
    if (c === '"' || c === "'" || /^@["'][ \t]*\r?\n/.test(S.slice(s, s + 200))) return this.str();
    if (c === '$') { if (S[s + 1] === '(') { this.i += 2; const b = this.stms(')'); return this.n('sub', s, { b }); } return this.dol(1); }
    if (this.m(/^@\(/)) { const nc = this.nc; this.nc = 0; const b = this.stms(')'); this.nc = nc; return this.n('list', s, { b }); }
    if (this.m(/^@\{/)) { const L = [], vu = new Set(), nc = this.nc; this.nc = 0; for (;;) { this.ws(true); while (this.c === ';') { this.i++; this.ws(true); } if (this.eof()) throw this.er('Le littéral de hachage est incomplet.', 'IncompleteHashLiteral', this.i, this.i + 1, 'Il manque l\'accolade } de fin.', true); if (this.c === '}') { this.i++; this.nc = nc; return this.n('hash', s, { L }); }
        const ks = this.i; let k; if (/["'$(]/.test(this.c)) k = this.un(); else if (this.at(/^\d/)) k = this.prim(); else { x = this.m(/^[^\s=;{}()"',|]+/); if (!x) throw this.inat('Forme attendue : @{ Nom = "valeur"; Autre = 1 }'); k = this.n('lit', ks, { v: x[0] }); }
        const kt = k.k === 'lit' ? lc(k.v) : null, ke = this.i; if (kt !== null) { if (vu.has(kt)) { const z = this.er(`Les clés « ${k.v} » en double ne sont pas autorisées dans les littéraux de hachage.`, 'DuplicateKeyInHashLiteral', ks, ke, 'Une clé ne peut apparaître qu\'une fois.', false); z.x.r = 'ParseException'; throw z; } vu.add(kt); }
        this.ws(); if (this.c !== '=') throw this.er('Opérateur « = » manquant après la clé dans le littéral de hachage.', 'MissingEqualsInHashLiteral', ke, ke + 1, 'Forme attendue : @{ Nom = "valeur"; Autre = 1 }'); this.i++; this.ws(true); if (/[;}]/.test(this.c || '')) throw this.er('Instruction manquante après « = » dans le littéral de hachage.', 'MissingStatementInHashLiteral', this.i); L.push([k, this.stmt()]); this.ws(); if (!this.eof() && !/[;\n}]/.test(this.c)) throw this.inat('Sépare deux clés par ; ou un retour à la ligne.'); } }
    if (c === '(') { this.i++; const nc = this.nc; this.nc = 0; this.ws(true); if (this.c === ')') throw this.er('Une expression est attendue après « ( ».', 'ExpectedExpression', this.i, this.i + 1); const v = this.f ? this.expr() : this.stmt(); this.ws(true); if (this.c !== ')') throw this.eof() ? this.ferme(')') : this.inat('Il manque sans doute une parenthèse ) juste avant.'); this.i++; this.nc = nc; return this.n('par', s, { v }); }
    if (c === '{') { const j = ++this.i, nc = this.nc, f = this.f; this.nc = 0; this.f = false; const b = this.corps('}', s); this.nc = nc; this.f = f; return this.n('sb', s, { b, t: S.slice(j, this.i - 1) }); }
    if (c === '[') return this.un();
    if ((x = this.m(/^[-+]?(?:0x[\da-f]+|(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?)[ld]?([kmgtp]b)?(?![\p{L}\w])/iu))) { const v = nombre(x[0]); return this.n('lit', s, { v }); }
    if (this.f && (x = this.m(/^[A-Za-z][\w\-]*/))) return this.n('prop', s, { n: x[0] });
    if (this.f && (x = this.m(/^[^\s)}]+/))) return this.n('lit', s, { v: x[0] });
    throw this.inat(/^\p{L}/u.test(c) ? 'Un texte dans un calcul ou une comparaison se met entre guillemets.' : ''); }
  args() { this.i++; const A = [], nc = this.nc; this.nc = 1; for (;;) { this.ws(true); if (this.eof()) throw this.ferme(')'); if (this.c === ')') { this.i++; this.nc = nc; return A; } if (A.length) { if (this.c !== ',') throw this.inat('Les arguments se séparent par une virgule.'); this.i++; this.ws(true); if (this.c === ')') throw this.er('Une expression est attendue après « , ».', 'ExpectedExpression', this.i); } A.push(this.expr()); } }
  post(e, arg) { const s = e.s; for (;;) { const c = this.c, d = this.s[this.i + 1] || ''; let x;
    if (c === '.' && d !== '.' && !(arg && /[\s\\/]/.test(d)) && (e.k !== 'lit' || typeof e.v !== 'number' || !/\d/.test(d))) { if (arg && e.k === 'lit' && !this.at(/^\.\p{L}/u)) return e; this.i++; let n; if ((x = this.m(MOT))) n = x[0]; else if (/["'$(]/.test(this.c || '')) n = this.c === '$' ? this.dol(1) : this.prim(); else throw this.er('Nom de propriété manquant après l’opérateur de référence.', 'MissingPropertyName', this.i, this.i + 1, 'Après le point, il faut le nom d\'une propriété : $u.Name', this.eof()); if (this.c === '(') { const A = this.args(); e = this.n('call', s, { v: e, n, A }); } else if (this.c === '{' && /^(where|foreach)$/i.test(n)) { const A = [this.prim()]; e = this.n('call', s, { v: e, n, A }); } else e = this.n('mem', s, { v: e, n }); }
    else if (c === ':' && d === ':') { this.i += 2; x = this.m(MOT); if (!x) throw this.er('Nom de propriété manquant après l’opérateur de référence.', 'MissingPropertyName', this.i); if (this.c === '(') { const A = this.args(); e = this.n('scall', s, { v: e, n: x[0], A }); } else e = this.n('smem', s, { v: e, n: x[0] }); }
    else if (c === '[' && !(e.k === 'lit' && typeof e.v === 'number') && !this.f) { this.i++; const nc = this.nc; this.nc = 0; this.ws(true); const i = this.expr(); this.ws(true); if (this.c !== ']') throw this.eof() ? this.er('Crochet fermant « ] » manquant après l’expression de l’index de tableau.', 'MissingEndSquareBracket', this.i, this.i + 1, '', true) : this.inat(); this.i++; this.nc = nc; e = this.n('idx', s, { v: e, i }); }
    else if (!arg && ((c === '+' && d === '+') || (c === '-' && d === '-')) && this.cible(e)) { this.i += 2; e = this.n('inc', s, { c: e, d: c === '+' ? 1 : -1 }); }
    else return e; } }
}
function nombre(t) { const x = /^([-+]?)(0x[\da-f]+|(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?)[ld]?([kmgtp]b)?$/i.exec(t); if (!x) return null; return (x[1] === '-' ? -1 : 1) * Number(x[2]) * ({ kb: 2 ** 10, mb: 2 ** 20, gb: 2 ** 30, tb: 2 ** 40, pb: 2 ** 50 }[lc(x[3])] || 1); }
/* Un texte entier : script ou ligne de commande */
const analyse = (t, f) => { const src = { t, f: f || '' }, p = new P(t, 0, src), b = p.corps(); b.src = src; return b; };
return { PsErr, Obj, Hash, Sec, Span, SB, Typ, Rec, P, TYPES, COURT, typeName, nombre, analyse, int, lc };
})();

/* =====================================================================
   Machines Windows simulées : dossiers et fichiers, gardés dans le même état que l'annuaire (A.m), donc enregistrés et annulables avec lui.
   L'encodage est imité : un accent écrit en ANSI et relu en UTF-8 s'abîme, comme en vrai.
   ===================================================================== */
const WsFs = (() => {
const { PsErr, lc } = WsPS;
const DOS = ['C:\\', 'C:\\Users', 'C:\\Users\\Administrateur', 'C:\\Users\\Administrateur\\Desktop', 'C:\\Users\\Administrateur\\Documents', 'C:\\Users\\Administrateur\\Downloads', 'C:\\Users\\Public', 'C:\\Program Files', 'C:\\Windows', 'C:\\Windows\\System32', 'C:\\Windows\\Temp', 'C:\\Scripts'];
/* le serveur a un second disque, E:, prévu pour les sauvegardes */
const T0 = +new Date(2026, 0, 5, 9, 0);
function M(A) { const k = A.ici || 'SRV-DC1'; if (!A.m) A.m = {}; let m = A.m[k]; if (!m) { m = A.m[k] = { f: {} }; for (const d0 of DOS) { const d = A.ici ? d0.replace('Administrateur', 'admin') : d0; if (A.ici && d === 'C:\\Scripts') continue; m.f[lc(d)] = { n: d, d: 1, t: T0 }; } } if (!A.ici && !m.f['e:\\']) m.f['e:\\'] = { n: 'E:\\', d: 1, t: T0 }; return m; }
const F = A => M(A).f;
/* Chemin complet */
function plein(cwd, p) { p = String(p).trim().replace(/^(microsoft\.powershell\.core\\)?filesystem::/i, '').replace(/\//g, '\\'); if (/^~(?=\\|$)/.test(p)) p = 'C:\\Users\\Administrateur' + p.slice(1); if (/^\\(?!\\)/.test(p)) p = cwd.slice(0, 2) + p; else if (!/^[a-z]:|^\\\\/i.test(p)) p = cwd.replace(/\\$/, '') + '\\' + p; else if (/^[a-z]:$/i.test(p)) p += '\\'; const u = /^\\\\/.test(p), L = []; for (const x of p.replace(/^\\\\/, '').split('\\')) { if (x === '..') { if (L.length > 1) L.pop(); } else if (x && x !== '.') L.push(x); } const r = (u ? '\\\\' : '') + L.join('\\'); return /^[a-z]:$/i.test(r) ? r[0].toUpperCase() + ':\\' : r.replace(/^[a-z]:/, c => c.toUpperCase()); }
const parent = p => { const q = p.replace(/\\[^\\]*$/, ''); return /^[a-z]:$/i.test(q) ? q + '\\' : q; }, base = p => p.split('\\').pop() || p;
const trouve = (A, p) => F(A)[lc(p)] || null, est = (A, p) => !!trouve(A, p);
const dans = (A, d) => { const k = lc(d), L = Object.values(F(A)).filter(x => x.n.length > 3 && lc(parent(x.n)) === k); return L.sort((a, b) => (b.d || 0) - (a.d || 0) || lc(base(a.n)).localeCompare(lc(base(b.n)), 'fr')); };
const sous = (A, d) => { const k = lc(d).replace(/\\$/, '') + '\\'; return Object.values(F(A)).filter(x => lc(x.n).startsWith(k) && x.n.length > 3); };

/* ---------- Encodages ---------- */
const HAUT = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const ansi = s => s.replace(/[^\u0000-\u00ff]/g, c => HAUT.includes(c) ? c : '?'), ascii = s => s.replace(/[^\u0000-\u007f]/g, '?'), abime = s => s.replace(/[^\u0000-\u007f]/g, '\ufffd'), mojibake = s => s.replace(/[^\u0000-\u007f]+/g, x => [...new TextEncoder().encode(x)].map(b => b >= 128 && b < 160 ? HAUT[b - 128] : String.fromCharCode(b)).join(''));
const ENC = { utf8: 'utf8bom', utf8nobom: 'utf8', unicode: 'utf16', bigendianunicode: 'utf16', utf32: 'utf16', ascii: 'ascii', default: 'ansi', oem: 'ansi', string: 'utf16' };
const enc = v => v == null ? null : ENC[lc(v)] || 'ansi';
const taille = f => { if (f.sz != null) return f.sz; const n = (f.c.match(/\n/g) || []).length; return f.e === 'utf16' ? 2 + 2 * (f.c.length + n) : (f.e === 'utf8bom' ? 3 : 0) + n + (/^utf8/.test(f.e) ? new TextEncoder().encode(f.c).length : f.c.length); };
/* lit un fichier ; e : encodage demandé pour un fichier sans marque */
function lis(A, p, e) { const f = trouve(A, p); if (!f || f.d) return null; if (f.e === 'utf16' || f.e === 'utf8bom') return f.c; if (f.e === 'utf8') return e === 'utf8' ? f.c : mojibake(f.c); return e === 'utf8' ? abime(f.c) : f.c; }
const dirErr = (p, x) => new PsErr(`Impossible de trouver une partie du chemin d'accès '${p}'.`, 'Le dossier n\'existe pas. Crée-le d\'abord : New-Item -ItemType Directory.', Object.assign({ cat: 'OpenError', id: 'FileOpenFailure', r: 'DirectoryNotFoundException' }, x));
function ecris(A, p, t, e, aj, x) { const d = trouve(A, parent(p)); if (!d || !d.d) throw dirErr(p, x); const o = trouve(A, p); if (o && (o.d || o.ro)) throw new PsErr(`L'accès au chemin d'accès '${p}' est refusé.`, o.d ? 'Ce chemin est un dossier.' : 'Ce fichier est en lecture seule.', Object.assign({ cat: 'OpenError', id: 'FileOpenFailure', r: 'UnauthorizedAccessException' }, x)); if (/[<>"|?*]/.test(base(p))) throw new PsErr('Caractères non conformes dans le chemin d\'accès.', 'Un nom de fichier ne contient pas < > " | ? * :', Object.assign({ cat: 'OpenError', id: 'FileOpenFailure', r: 'ArgumentException' }, x));
  e = e || 'ansi'; if (aj && o && o.c) { const a = o.e; if (e === 'auto') e = a; if (a !== e) { if (e === 'utf16' && a !== 'utf16') t = [...t].join('\0') + '\0'; else if (a === 'utf16') e = a; } if (a === 'ansi') t = ansi(t); else if (a === 'ascii' && e === 'ascii') t = ascii(t); o.c += t; o.t = WsAD.now(); return o; } if (e === 'auto') e = 'ansi'; if (e === 'ansi') t = ansi(t); if (e === 'ascii') t = ascii(t); return F(A)[lc(p)] = Object.assign(o || { n: d.n.replace(/\\$/, '') + '\\' + base(p), cr: WsAD.now() }, { c: t, e, t: WsAD.now() }); }
function dossier(A, p) { if (est(A, p)) return trouve(A, p); const h = parent(p); if (h !== p && !est(A, h)) { if (h.length < 3 || !/^[a-z]:\\/i.test(h)) throw dirErr(p); dossier(A, h); } return F(A)[lc(p)] = { n: trouve(A, h).n.replace(/\\$/, '') + '\\' + base(p), d: 1, t: WsAD.now(), cr: WsAD.now() }; }
function suppr(A, p) { for (const x of [...sous(A, p), trouve(A, p)]) if (x) delete F(A)[lc(x.n)]; }
/* copie ou déplace ; rend le nouveau chemin */
function copie(A, a, b, dep) { const o = trouve(A, a), n = JSON.parse(JSON.stringify(o)); if (!est(A, parent(b))) throw dirErr(b, { cat: 'NotSpecified', id: 'System.IO.DirectoryNotFoundException' }); const S = o.d ? sous(A, a) : []; const nb = trouve(A, parent(b)).n.replace(/\\$/, '') + '\\' + base(b); if (dep) suppr(A, a); n.n = nb; if (!dep) n.cr = WsAD.now(); F(A)[lc(nb)] = n; for (const x of S) { const y = JSON.parse(JSON.stringify(x)); y.n = nb + x.n.slice(o.n.length); F(A)[lc(y.n)] = y; } return nb; }
/* fichiers fournis par une mission : { chemin: texte } ou { chemin: [encodage, texte] } */
function pose(A, L, e = 'utf8') { for (const p in L || {}) { dossier(A, parent(p)); const x = Array.isArray(L[p]) ? L[p] : [e, L[p]]; ecris(A, p, x[1], x[0]); } }
const pol = A => M(A).pol || 'RemoteSigned';
return { M, F, plein, parent, base, trouve, est, dans, sous, lis, ecris, dossier, suppr, copie, pose, pol, enc, taille, dirErr, T0 };
})();

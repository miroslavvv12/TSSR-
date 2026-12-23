# ---------- appli ouverte dans deux fenêtres (deux écrans) : chacune reprend ce que l'autre enregistre ----------
r("const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};","""const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
/* Deux fenêtres ouvertes : ce que l'autre enregistre est repris ici aussitôt, dans les mêmes objets (les pages ouvertes s'en servent).
   Les réglages d'affichage (S.pref) restent propres à chaque fenêtre. Les labs relisent leurs données avant d'écrire (relit, dans leurs fichiers). */
const fondre=(a,b)=>{if(a===b)return;if(Array.isArray(a))a.length=b.length;else for(const k of Object.keys(a))if(!(k in b))delete a[k];
  for(const k of Object.keys(b)){const x=a[k],y=b[k];if(x&&y&&typeof x==='object'&&typeof y==='object'&&Array.isArray(x)===Array.isArray(y))fondre(x,y);else a[k]=y}};
let fenT=0;addEventListener('storage',e=>{if(e.key!==KEY)return;if(e.newValue==null)return location.reload();let n;try{n=JSON.parse(e.newValue)}catch(x){return}
  if(!n||typeof n!=='object')return;n.pref=S.pref;fondre(S,n);clearTimeout(fenT);
  fenT=setTimeout(()=>{planCheck();errCount();const t=S.pref.tab;if(t==='home')homeRender();else if(t==='plan')planRender();else if(t==='parc'&&!parcS().cur)parcRender()},400)});""")

def m(nom,a,b,n=1):
    c=MODS[nom].count(a);assert c==n,(nom,c,a[:120]);MODS[nom]=MODS[nom].replace(a,b)
# labs Cisco et Linux
_RELIT="""  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
"""
m('labs',"  const save = () => { try { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: JSON.stringify(st, (k, v) => k === 'pend' ? undefined : v) }); localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };",
 _RELIT+"  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: JSON.stringify(st, (k, v) => k === 'pend' ? undefined : v) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } };")
m('labs',"  const save = () => { try { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };",
 _RELIT+"  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } };")
m('labs',"  function load(id, reset) {\n","  function load(id, reset) {\n    relit(); vieux = false;\n")
m('labs',"  function loadLab(id, fresh) {\n","  function loadLab(id, fresh) {\n    relit(); vieux = false;\n")
m('labs',"  function renderLabs() {\n    const ok","  function renderLabs() {\n    if (relit()) vieux = true;\n    const ok",2)
m('labs',"b.onclick = () => { if (b.dataset.v !== lab.id) load(b.dataset.v); openLab(); }","b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id) load(b.dataset.v); openLab(); }")
m('labs',"b.onclick = () => { if (b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); }","b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); }")
# simulateur de réseau
m('labs',"ST.ex = ST.ex || {}; ST.free = ST.free || [];\n","""ST.ex = ST.ex || {}; ST.free = ST.free || [];
/* Deux fenêtres ouvertes : reprendre les réseaux enregistrés par l'autre ; celui ouvert ici reste tel quel */
let TXT = null; try { TXT = localStorage.getItem(KEY); } catch (e) { }
const relit = () => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
  n.ex = n.ex || {}; if (cur && cur.e && ST.ex[cur.e.id]) n.ex[cur.e.id] = ST.ex[cur.e.id]; ST.ex = n.ex; if (!(cur && cur.free)) ST.free = n.free || []; TXT = t; };
const ecrit = () => { const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; };
""")
m('labs',"  if (!N) return; const p = pack(N);\n","  if (!N) return; relit(); const p = pack(N);\n")
m('labs',"  try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { msg('L\\'espace","  try { ecrit(); } catch (e) { msg('L\\'espace")
m('labs',"const store = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };","const store = () => { try { ecrit(); } catch (e) { } };")
m('labs',"function renderList() {\n","function renderList() {\n  relit();\n")
# Windows Server : missions en cours
m('winsrv',"function save(){if(R){R.at=Date.now();ST.run[M.id]=R;","function save(){if(R){R.at=Date.now();ST.run=js(RUN);ST.run[M.id]=R;")

# synchro : deux fenêtres du même appareil ne sont pas deux appareils
r("const saveM=()=>ls.set(MK,JSON.stringify(M));","const saveM=()=>ls.set(MK,JSON.stringify(M));\n/* Deux fenêtres ouvertes : elles partagent la même mémoire de synchro. */\naddEventListener('storage',e=>{if(e.key!==MK||!e.newValue)return;try{const n=JSON.parse(e.newValue);if(n&&n.dev===M.dev){M.h=n.h||{};M.st=n.st||{};M.last=n.last}}catch(x){}});")
r("    if(!dirty&&!fresh)continue;\n","    if(!dirty&&!fresh)continue;\n    /* envoi d'une autre fenêtre de cet appareil : la version d'ici est à jour, il n'y a rien à choisir */\n    if(fresh&&c.dev===M.dev){try{M.h[k]=hash(await unpack(c));M.st[k]=c.t;if(hk(k,ls.get(k))!==M.h[k])pushNow(k)}catch(e){}continue}\n")

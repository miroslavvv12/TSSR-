/* =====================================================================
   Fenêtre « Comparer une vraie configuration » : le texte collé à gauche, le rapport à droite. Le calcul est dans 7a, les phrases dans 7b.
   CompareUI.ouvre({ doc, cle, lab: () => lab résolu, panne, aide(k), bloque(objectif) }). Le texte collé n'est jamais enregistré.
   ===================================================================== */
const CompareUI = (() => {
const esc = s => LabUI.esc(String(s)), nb = (n, x) => `${n} ${x}${n > 1 ? 's' : ''}`, ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const code = L => `<pre>${L.map(l => esc(l.trim())).join('\n')}</pre>`;
const voir = v => { const m = /^(.*?)(?: : | (?=\())(.*)$/.exec(v); return m ? `<code>${esc(m[1])}</code>${m[2][0] === '(' ? ' ' : ', '}${esc(m[2])}` : `<code>${esc(v)}</code>`; };
const garde = {};   // le texte collé pour chaque lab, en mémoire seulement : perdu quand l'appli se ferme
let D = null;

function rapport(r, R) {
  const dit = (t, x) => `<div class="cmp-r warn">${ic('alert')}<div><b>${t}</b><p>${x}</p></div></div>`;
  if (r.vide) return dit('Rien à comparer', 'Colle d\'abord le texte de ta configuration dans la zone de gauche.');
  if (r.plusieurs) return dit('Plusieurs appareils dans ce texte', `J'y lis ${r.plusieurs.map(n => `« ${esc(n)} »`).join(', ')}. Colle un seul appareil à la fois.`);
  if (r.genre) return dit(`Ce texte vient d'un ${r.genre === 'switch' ? 'switch' : 'routeur'}`, `L'appareil choisi est un ${r.attendu === 'switch' ? 'switch' : 'routeur'}. Choisis le bon appareil, ou colle l'autre configuration.`);
  if (r.illisible) return dit('Aucune ligne de configuration reconnue', 'Il faut le texte donné par la commande « show running-config », copié en entier.');
  const n = r.ko.length, rates = r.buts.filter(b => !b.ok).length, nom = `<b>${esc(r.id)}</b>`, X = [];
  X.push(n || rates ? `<div class="cmp-r ko">${ic('x')}<div><b>${nb(n, 'écart')} à corriger sur ${esc(r.id)}</b><p>${rates ? `${n > 1 ? 'Ils empêchent' : 'Il empêche'} ${nb(rates, 'objectif')} du lab.` : 'Le simulateur ne reproduit pas un conflit d\'adresses, mais un vrai réseau marcherait mal.'}</p></div></div>`
    : `<div class="cmp-r ok">${ic('check')}<div><b>${r.plan.length ? 'Objectifs atteints' : 'Aucun écart à corriger'}</b><p>Avec cette configuration, ${nom} fait ce que le lab demande.</p></div></div>`);
  if (r.coupe) X.push(dit('Texte sans doute coupé', 'Il manque la ligne « end » qui termine toujours une configuration. Appuie sur Espace jusqu\'à la fin de l\'affichage, puis recopie tout.'));
  if (r.noms.length) X.push(`<p class="cmp-n">Ton appareil n'a pas les mêmes ports que celui du lab. ${r.noms.map(([a, b]) => `J'ai lu ${esc(a)}… comme ${esc(b)}…`).join(' ; ')}.</p>`);
  const T = r.ko.concat(r.plan), pareil = (e, k) => { const i = T.findIndex(x => x.p === e.p); return i < k ? `Même explication que l'écart ${i + 1}.` : esc(e.p); }, fiche = (e, k) => X.push(`<article class="cmp-e"><h4>${k + 1}. ${esc(e.t)}</h4>${e.lignes.length ? `<div class="cmp-l"><span>${e.lignes[0].n ? `<button type="button" class="link" data-n="${+e.lignes[0].n}">Ta ligne ${+e.lignes[0].n}</button>` : 'Chez toi'}</span>${code(e.lignes.map(x => x.l))}</div>` : ''}
<p>${pareil(e, k)}</p><p class="cmp-v">Pour le voir toi-même : ${voir(e.v)}</p>${e.buts.length ? `<p class="cmp-v">Objectif${e.buts.length > 1 ? 's' : ''} ${e.buts.map(i => i + 1).join(', ')}</p>` : ''}
<details data-k="${k}"><summary>Voir la correction</summary>${e.att.length ? `<p>Attendu :</p>${code(e.att)}` : ''}<p>À taper :</p>${code(e.cor)}</details></article>`);
  r.ko.forEach(fiche);
  if (r.plan.length) X.push(dit('Différent du plan d\'adressage', 'Les objectifs de ce lab ne le testent pas, mais dans une entreprise ce serait une erreur.')), T.slice(n).forEach((e, k) => fiche(e, n + k));
  X.push(`<h4>Objectifs qui dépendent de ${esc(r.id)}</h4><ul class="cmp-b">${r.buts.map(b => { const v = b.ok && /sauvegarde/i.test(b.t); return `<li class="${v ? 'nv' : b.ok ? 'ok' : 'ko'}">${ic(v ? 'info' : b.ok ? 'check' : 'x')}<span>${b.i + 1}. ${esc(b.t)}${v ? ' <i>Sauvegarde à vérifier sur l\'appareil.</i>' : `<span class="sr-only">${b.ok ? ' (atteint)' : ' (pas atteint)'}</span>`}</span></li>`; }).join('')}</ul>`);
  if (r.sans.length) X.push(`<details><summary>${nb(r.sans.length, 'différence')} sans conséquence pour ce lab</summary><ul>${r.sans.map(e => `<li>${esc(e.t)}</li>`).join('')}</ul></details>`);
  if (r.non.length) X.push(`<details><summary>${nb(r.non.length, 'ligne')} non prise${r.non.length > 1 ? 's' : ''} en compte</summary><ul>${r.non.map(x => `<li><button type="button" class="link" data-n="${+x.n}">Ligne ${+x.n}</button> <code>${esc(x.l)}</code> : ${esc(x.pourquoi)}</li>`).join('')}</ul></details>`);
  const V = ['Les autres appareils du lab sont supposés bien réglés.'];
  if (r.note.mdp) V.push(`Mots de passe chiffrés (${esc(r.note.mdp.join(', '))}) : je vois qu'ils existent, pas s'ils sont les bons.`);
  if (r.note.snmp) V.push('Les utilisateurs SNMP version 3 n\'apparaissent jamais dans show running-config. Vérifie-les avec « show snmp user ».');
  if (r.note.rsa) V.push('La clé de SSH n\'apparaît jamais dans show running-config. Vérifie-la avec « show ip ssh ».');
  if (r.note.vlan) V.push(`VLAN ${esc(r.note.vlan.join(', '))} : un switch les garde dans un autre fichier (vlan.dat). Vérifie avec « show vlan brief », ou colle aussi sa sortie ici.`);
  if (r.sauve) V.push('Ce texte ne dit pas si la configuration est enregistrée. Compare avec « show startup-config ».');
  X.push(`<h4>Ce que ce texte ne prouve pas</h4><ul>${V.map(v => `<li>${v}</li>`).join('')}</ul>`);
  return X.join('');
}

function ouvre(o) {
  const doc = o.doc || document; if (D) D.close();
  const R = o.lab(), rend = doc.activeElement; if (!R || !R.appareils.length) return;
  const d = D = doc.createElement('dialog'); d.className = 'rac cmp'; d.setAttribute('aria-labelledby', 'cmpT');
  const g = garde[o.cle] || { t: '', id: R.appareils[0].id };
  d.innerHTML = `<div class="rac-h"><h2 id="cmpT">Comparer une vraie configuration</h2><button type="button" class="tb cmp-x" aria-label="Fermer">${ic('x')}</button></div>
<div class="cmp-c"><section class="cmp-g" aria-label="Ta configuration">
<p>Sur ton appareil (réel, Packet Tracer ou GNS3), tape <code>show running-config</code>, copie tout le texte et colle-le ici.${R.appareils.some(a => a.kind === 'switch') ? ' Pour un switch, ajoute la sortie de <code>show vlan brief</code> en dessous.' : ''}</p>
<label for="cmpI">Texte copié</label><textarea id="cmpI" spellcheck="false" autocomplete="off" wrap="off" placeholder="Building configuration…"></textarea>
<div class="cmp-a"><label for="cmpD">Appareil du lab</label><select id="cmpD">${R.appareils.map(a => `<option value="${esc(a.id)}">${esc(a.id)} (${a.kind === 'switch' ? 'switch' : 'routeur'})</option>`).join('')}</select><button type="button" class="btn primary" id="cmpGo">Comparer</button></div>
<p class="cmp-n" id="cmpS" role="status"></p>
<p class="cmp-n">${o.panne ? 'Lab de dépannage : voir les écarts donne la cause. Ça compte comme voir la réponse.' : 'Voir les écarts compte comme un indice, ouvrir une correction comme voir la réponse. Sans écart, rien n\'est compté.'} Ton texte n'est ni enregistré ni envoyé.</p>
</section><section class="cmp-d" id="cmpR" tabindex="0" aria-label="Résultat de la comparaison"><p class="cmp-n">Le résultat s'affichera ici : les objectifs atteints, chaque écart, pourquoi il gêne et comment le corriger.</p></section></div>`;
  const q = s => d.querySelector(s), I = q('#cmpI'), A = q('#cmpD'), Z = q('#cmpR'), dit = t => { q('#cmpS').textContent = t; };
  doc.body.append(d); I.value = g.t; A.value = g.id; if (!A.value) A.value = R.appareils[0].id;
  I.oninput = () => { const x = I.value.trim() && CompareIOS.devine(R, I.value); if (x) A.value = x.id; dit(!x ? '' : x.sur ? `Appareil reconnu à son nom : ${x.id}.` : 'Le nom de l\'appareil ne dit pas lequel c\'est : vérifie le choix ci-dessus.'); };
  const va = n => { const L = I.value.split('\n'), a = L.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); I.focus(); I.setSelectionRange(a, a + (L[n - 1] || '').length); I.scrollTop = Math.max(0, (n - 4) * I.scrollHeight / Math.max(1, L.length)); I.scrollLeft = 0; };
  q('#cmpGo').onclick = () => {
    const r = CompareIOS.compare(R, A.value, I.value); Z.innerHTML = rapport(r, R); Z.scrollTop = 0; Z.focus({ preventScroll: true });
    if (r.ko && r.ko.length) { o.aide(o.panne ? 2 : 1); if (o.panne) o.bloque(r.ko[0].buts[0] || 0); }
    Z.querySelectorAll('[data-n]').forEach(b => b.onclick = () => va(+b.dataset.n));
    Z.querySelectorAll('.cmp-e details').forEach(x => x.addEventListener('toggle', () => { if (!x.open) return; o.aide(2); const e = r.ko.concat(r.plan)[+x.dataset.k]; if (e.buts.length) o.bloque(e.buts[0]); }));
  };
  q('.cmp-x').onclick = () => d.close();
  for (const t of ['keydown', 'paste', 'contextmenu']) d.addEventListener(t, ev => { if (t === 'keydown' && ev.key === 'Enter' && ev.ctrlKey) { ev.preventDefault(); q('#cmpGo').click(); } ev.stopPropagation(); });
  d.onclose = () => { garde[o.cle] = { t: I.value, id: A.value }; d.remove(); if (D === d) D = null; if (rend && rend.isConnected) rend.focus({ preventScroll: true }); };
  d.showModal(); I.focus();
}
return { ouvre, rapport, get on() { return !!D; } };
})();

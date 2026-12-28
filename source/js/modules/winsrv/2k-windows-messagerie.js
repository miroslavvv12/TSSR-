/* =====================================================================
   Messagerie simulée (WsMel), état dans A.mel : messages signalés au support, boîtes des salariés, quarantaine, envois.
   Toutes les adresses se terminent par .example, une extension réservée aux exemples (RFC 2606) : aucune ne peut exister.
   Rien ne s'ouvre et rien ne part : un lien montre seulement son adresse.

   A.mel = { m: [message], b: { id de la personne: { ses: [session], reg: [règle], oter: [règle] } }, tri: { id: { v, i } }, qu: [id], env: [envoi], ph: { alerte, cr }, a: [[id, texte]] }
   message = { id, box: 'sig' | 'rec', de: [nom, adresse], rep, a, t, o, c: [paragraphes, lien = [[texte|adresse]]], pj: [{ n, s }], sig, ret, dmarc, dst: [{ u, clic }] }
   ===================================================================== */
const WsMel = (() => {
const D = WsAD, E = WsNet.E;
const IND = [['exp', 'L\'adresse de l\'expéditeur n\'est pas la vraie'], ['lien', 'Le lien mène vers un autre site'], ['pj', 'La pièce jointe est d\'un type dangereux'], ['rep', 'La réponse partirait vers une autre adresse'], ['ctrl', 'Les en-têtes : le contrôle du domaine affiché a échoué'], ['ton', 'Le ton est pressant'], ['faute', 'Le texte est mal écrit']];
const M = A => A.mel, get = (A, id) => M(A).m.find(x => x.id === id), boite = (A, u) => M(A).b[u] || { ses: [], reg: [], oter: [] };
/* domaine d'une adresse, puis nom de domaine enregistré : les deux dernières parties */
const hote = x => { const s = String(x); return (/^https?:/i.test(s) ? s.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].split('@').pop() : s.split('@').pop()).split(':')[0].toLowerCase(); }, domaine = x => hote(x).split('.').slice(-2).join('.');
const op = {
  trie(A, id, v, i) { if (!v) throw E('Aucun classement n’est choisi', 'Choisis « Légitime » ou « Hameçonnage ».'); if (v === 'ko' && !i) throw E('Aucun indice n’est choisi', 'Un classement se justifie : choisis l\'indice qui t\'a décidé.'); M(A).tri[id] = { v, i: v === 'ko' ? i : '' }; },
  detrie(A, id) { delete M(A).tri[id]; },
  /* une session fermée se rouvre si le voleur a toujours le bon mot de passe */
  ferme(A, u, k) { const b = boite(A, u), L = b.ses.filter(s => k == null || s.id === k); if (!L.length) throw E('Aucune session n’est ouverte', ''); b.ses = b.ses.filter(s => !L.includes(s)); let re = 0; for (const s of L) if (s.vol != null && A.o[u] && A.o[u].en && A.o[u].pw === s.vol) { b.ses.push(Object.assign({}, s, { id: s.id + 'r', t: D.now() })); re = 1; } return { n: L.length, re }; },
  ote(A, u, k) { const b = boite(A, u), r = b.reg.find(x => x.id === k); if (!r) return; b.reg = b.reg.filter(x => x !== r); b.oter.push(r); },
  quarantaine(A, id, on = 1) { const x = M(A); x.qu = x.qu.filter(y => y !== id); if (on) x.qu.push(id); },
  envoie(A, k, a, p) { if (!a.length) throw E('Aucun destinataire n’est choisi', 'Demande-toi qui doit le savoir, et qui n\'a pas à le savoir.'); if (!p.length) throw E('Le message est vide', 'Coche les phrases à envoyer.'); M(A).env.push({ k, a, p, t: D.now() }); }
};
return { IND, M, get, boite, hote, domaine, op };
})();

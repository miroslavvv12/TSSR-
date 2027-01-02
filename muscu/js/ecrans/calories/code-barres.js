// Lire un code-barres avec l'appareil photo. L'image est lue dans le téléphone et n'est ni gardée ni envoyée.
import { session } from '../../session.js';
import { lisImage, codeValable } from '../../calculs/ean.js';
import { demande, Introuvable } from '../../produits.js';
import { h, montre, page, bouton, champ, feuille, annonce } from '../dom.js';
import { mesAliments } from './commun.js';

export async function ecran({ retour, trouve }) {
  if (!session.docs.lis('reglages').codeBarres) { if (!await feuille({ titre: 'Activer les codes-barres ?', texte: ['Pour un produit que tu n\'as jamais scanné, l\'appli demande ses calories à Open Food Facts, une base libre et gratuite.', 'Seul le numéro du code-barres est envoyé. Comme pour toute page web, le site voit aussi l\'adresse internet de ta connexion. La photo reste dans le téléphone, et le produit est gardé pour la fois d\'après.'], boutons: [['Activer', true], ['Non', null]] })) return; await session.docs.change('reglages', r => { r.codeBarres = true; }); }
  let flux = null, fini = false; const arrete = () => { fini = true; flux?.getTracks().forEach(t => t.stop()); flux = null; document.removeEventListener('visibilitychange', cache); }, cache = () => { if (document.hidden) arrete(); }, sors = () => { arrete(); retour(); };
  const video = h('video', { playsinline: true, muted: true, autoplay: true, 'aria-hidden': 'true' }), etat = h('p', { class: 'scan-etat', role: 'status' }, 'Ouverture de l\'appareil photo…'), cadre = h('div', { class: 'scan' }, video, h('div', { class: 'scan-cadre' }), etat); video.muted = true;
  const main = champ({ nom: 'Ou tape le numéro', mode: 'numeric', max: 14, aide: 'Les chiffres sous les barres.' });
  montre(page({ titre: 'Code-barres', retour: sors, actions: [bouton('Chercher ce numéro', async () => { const c = main.valeur.replace(/\D/g, ''); if (!codeValable(c)) return main.dit('Ce numéro n\'est pas complet, ou il y a une erreur de frappe.'); await lu(c); })] }, cadre, main.noeud, h('p', { class: 'aide' }, 'Données : Open Food Facts, base libre remplie par ses utilisateurs. Compare avec l\'étiquette.')));
  document.addEventListener('visibilitychange', cache);
  async function lu(code) {
    arrete(); const deja = mesAliments().find(a => a.code && a.code.padStart(14, '0') === code.padStart(14, '0')); if (deja) return trouve(deja);
    const creer = async modele => (await import('./aliment-perso.js')).ecran({ modele: { ...modele, code }, retour, fait: a => trouve({ ...a, perso: true }) });
    etat.textContent = 'Recherche du produit…'; cadre.classList.add('pause');
    try { const p = await demande(code); await creer(p); if (p.kcal === null || !p.nom) annonce('Il manque des valeurs : complète avec l\'étiquette.'); return; } catch (e) {
      const absent = e instanceof Introuvable, r = await feuille({ titre: absent ? 'Produit inconnu' : 'Pas de réponse', texte: absent ? 'Ce code n\'est pas dans la base. Tu peux créer l\'aliment avec son étiquette.' : navigator.onLine ? 'Open Food Facts ne répond pas. Réessaie plus tard, ou crée l\'aliment avec son étiquette.' : 'Tu n\'as pas de réseau. Crée l\'aliment avec son étiquette, ou réessaie plus tard.', boutons: [['Créer l\'aliment', 'cree'], ['Scanner à nouveau', 'encore'], ['Annuler', null]] });
      if (r === 'cree') return creer({}); if (r === 'encore') return ecran({ retour, trouve }); retour();
    }
  }
  const souci = t => { etat.textContent = t; cadre.classList.add('pause'); };
  if (!navigator.mediaDevices?.getUserMedia) return souci('Appareil photo non disponible. Tape le numéro.');
  try { const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); if (fini) return f.getTracks().forEach(t => t.stop()); flux = f; video.srcObject = f; await video.play(); } catch (e) { return souci(e.name === 'NotAllowedError' ? 'Accès refusé. Dans les Réglages de l\'iPhone, ouvre Safari, puis Appareil photo. Ou tape le numéro.' : 'Appareil photo non disponible. Tape le numéro.'); }
  etat.textContent = 'Place le code-barres dans le cadre';
  const toile = document.createElement('canvas'), ctx = toile.getContext('2d', { willReadFrequently: true }); let dernier = 0, sens = 0;
  // Dix essais par seconde, sur la bande du milieu ; un essai sur trois tourne l'image pour un code tenu debout.
  const boucle = t => { if (fini || !video.isConnected) return arrete(); requestAnimationFrame(boucle); if (t - dernier < 100 || !video.videoWidth) return; dernier = t; const W = video.videoWidth, H = video.videoHeight, debout = ++sens % 3 === 0; if (debout) { toile.width = Math.min(960, H); toile.height = 200; const k = toile.width / H; ctx.translate(toile.width / 2, 100); ctx.rotate(Math.PI / 2); ctx.scale(k, k); ctx.drawImage(video, -W / 2, -H / 2); } else { toile.width = Math.min(1280, W); toile.height = 220; const k = toile.width / W; ctx.drawImage(video, 0, H / 2 - 110 / k, W, 220 / k, 0, 0, toile.width, 220); } const c = lisImage(ctx.getImageData(0, 0, toile.width, toile.height)); if (c) { navigator.vibrate?.(30); lu(c); } };
  requestAnimationFrame(boucle);
}

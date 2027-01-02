// Sons courts fabriqués par l'appli. L'iPhone ne les autorise qu'après un premier toucher.
let c = null;
export function debloque() {
  try {
    // « transient » : le son passe par-dessus la musique sans l'arrêter.
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
    c ||= new (window.AudioContext || window.webkitAudioContext)(); if (c.state !== 'running') c.resume();
  } catch { c = null; }
}
function note(f, quand, duree, force = .25) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quand;
  o.frequency.value = f; o.connect(g).connect(c.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(force, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + duree); o.start(t); o.stop(t + duree + .02);
}
const SONS = { fort: [[784, 0, .14, .3], [1175, .15, .3, .3]], doux: [[784, 0, .14, .3], [523, .15, .34, .3]], moitie: [[988, 0, .12], [988, .18, .12], [988, .36, .2]], tic: [[880, 0, .09, .14]], va: [[1175, 0, .28]], stop: [[587, 0, .28]], fin: [[784, 0, .16], [988, .17, .16], [1319, .34, .36]] };
export function joue(nom, actif = true) { if (!actif || !c || c.state === 'closed') return; if (c.state !== 'running') c.resume(); try { for (const n of SONS[nom]) note(...n); } catch (e) { console.warn(e); } }
// Écran allumé pendant la séance, si l'iPhone le permet. Il faut le redemander à chaque retour dans l'appli.
let verrou = null, voulu = false;
async function demande() { if (!voulu || document.visibilityState !== 'visible' || verrou) return; try { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } catch { verrou = null; } }
export function ecranAllume(oui) { voulu = oui && 'wakeLock' in navigator; if (voulu) demande(); else { verrou?.release().catch(() => {}); verrou = null; } }
document.addEventListener('visibilitychange', demande);

// Le clavier de l'iPhone recouvre le bas de l'écran sans le dire à la page : une fenêtre ouverte en bas y perdrait ses boutons.
// On mesure ce qu'il cache, et les fenêtres remontent d'autant (--clavier, dans css/1-base.css).
const v = window.visualViewport, racine = document.documentElement;
function mesure() {
  const cache = v.scale > 1.01 ? 0 : Math.round(racine.clientHeight - v.offsetTop - v.height);
  // Moins de 120 px : ce n'est pas un clavier, mais la barre du bas ou un arrondi.
  racine.style.setProperty('--clavier', (cache >= 120 ? cache : 0) + 'px');
}
export function suitClavier() { if (!v) return; v.addEventListener('resize', mesure); v.addEventListener('scroll', mesure); }

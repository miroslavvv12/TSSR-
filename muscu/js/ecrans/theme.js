const FONDS = { clair: '#F3F5F4', sombre: '#0D1517' };
export function appliqueTheme(theme = 'auto') {
  if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
  const metas = [...document.querySelectorAll('meta[name=theme-color]')];
  metas[0].content = theme === 'auto' ? FONDS.clair : FONDS[theme];
  metas[1].content = theme === 'auto' ? FONDS.sombre : FONDS[theme];
}

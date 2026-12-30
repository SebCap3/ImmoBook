// Chargé avant la page pour éviter un éclair clair au démarrage. Le choix est propre à chaque appareil.
(() => {
  const CLE = 'immobook-theme', sombre = matchMedia('(prefers-color-scheme: dark)');
  const lis = () => { try { const t = localStorage.getItem(CLE); return t === 'light' || t === 'dark' ? t : 'auto'; } catch { return 'auto'; } };
  const applique = () => {
    const t = lis(), r = document.documentElement;
    if (t === 'auto') delete r.dataset.theme; else r.dataset.theme = t;
    document.querySelector('meta[name=theme-color]').content = t === 'dark' || (t === 'auto' && sombre.matches) ? '#0f1319' : '#edf0f5';
  };
  window.theme = { lis, change: t => { try { localStorage.setItem(CLE, t); } catch { /* stockage bloqué */ } applique(); } };
  sombre.addEventListener('change', applique); applique();
})();

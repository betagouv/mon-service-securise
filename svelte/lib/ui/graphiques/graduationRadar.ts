type RadarDsfrChart = HTMLElement & {
  _instance?: {
    proxy?: {
      chart?: {
        options: { scales: { r: { ticks: { stepSize?: number } } } };
        update: (mode: 'none') => void;
      };
    };
  };
};

// DSFR Chart n'expose aucun attribut pour régler la graduation du radar : on passe par
// l'instance Chart.js interne. Si elle devient inaccessible, la graduation par défaut s'affiche.
export const graduationRadar =
  (pas: number | undefined) => (radar: RadarDsfrChart) => {
    if (!pas) return undefined;

    const apresCreationDuGraphique = requestAnimationFrame(() => {
      const graphique = radar._instance?.proxy?.chart;
      if (!graphique) return;

      graphique.options.scales.r.ticks.stepSize = pas;
      graphique.update('none');
    });

    return () => cancelAnimationFrame(apresCreationDuGraphique);
  };

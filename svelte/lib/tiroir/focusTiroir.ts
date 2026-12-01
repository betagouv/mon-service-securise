const elementReellementFocalise = () => {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement)
    element = element.shadowRoot.activeElement;
  return element as HTMLElement | null;
};

export const gestionnaireFocusTiroir = () => {
  let elementDOrigine: HTMLElement | null = null;

  const focusEstDansLeTiroirOuPerdu = (tiroir: HTMLElement) => {
    const elementActif = document.activeElement;
    return (
      !elementActif ||
      elementActif === document.body ||
      tiroir.contains(elementActif)
    );
  };

  return {
    aLOuverture: (tiroir: HTMLElement) => {
      if (!elementDOrigine) elementDOrigine = elementReellementFocalise();
      tiroir.focus();
    },
    aLaFermeture: (tiroir: HTMLElement) => {
      if (focusEstDansLeTiroirOuPerdu(tiroir)) elementDOrigine?.focus();
      elementDOrigine = null;
    },
  };
};

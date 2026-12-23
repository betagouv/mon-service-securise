declare global {
  interface HTMLElementEventMap {
    'svelte-recharge-menu-navigation-service': CustomEvent;
  }
}

export type EtapeService =
  | 'rolesResponsabilites'
  | 'risques'
  | 'descriptionService'
  | 'mesures'
  | 'dossiers'
  | 'indiceCyber'
  | 'evolution'
  | 'homologation';

export type MenuNavigationServiceProps = {
  idService: string;
  etapeActive: EtapeService;
  visible: Record<EtapeService, boolean>;
  modeVisiteGuidee: boolean;
};

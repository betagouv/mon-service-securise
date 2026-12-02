type EtatChampOrganisation = {
  desactive: boolean;
  siret: string | undefined;
  champQuitte: boolean;
};

export const statutChampOrganisation = ({
  desactive,
  siret,
  champQuitte,
}: EtatChampOrganisation): 'default' | 'error' =>
  !desactive && champQuitte && !siret ? 'error' : 'default';

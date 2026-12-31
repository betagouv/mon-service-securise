import InformationsService from '../informationsService.js';

export type DonneesPartiePrenante = {
  nom: string;
  natureAcces?: string;
  pointContact?: string;
};

class PartiePrenante extends InformationsService {
  readonly nom!: string;
  readonly natureAcces?: string;
  readonly pointContact?: string;

  constructor(donnees: Partial<DonneesPartiePrenante> = {}) {
    super({
      proprietesAtomiquesRequises: ['nom'],
      proprietesAtomiquesFacultatives: ['natureAcces', 'pointContact'],
    });

    this.renseigneProprietes(donnees);
  }

  toJSON(): Partial<DonneesPartiePrenante> & { type: string } {
    return {
      ...super.toJSON(),
      type: this.constructor.name,
    };
  }
}

export default PartiePrenante;

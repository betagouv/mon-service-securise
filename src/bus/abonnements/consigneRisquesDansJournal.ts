import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementRisquesServiceModifies from '../../modeles/journalMSS/evenementRisquesServiceModifies.js';
import Service from '../../modeles/service.js';
import { UUID } from '../../typesBasiques.js';

type EvenementSurRisques = { service: Service; idUtilisateur?: UUID };

export const consigneRisquesDansJournal = new ConsigneurJournal({
  gardes: ['service'],
  traduis: ({ service, idUtilisateur }: EvenementSurRisques) =>
    new EvenementRisquesServiceModifies({ service, idUtilisateur }),
}).consigne;

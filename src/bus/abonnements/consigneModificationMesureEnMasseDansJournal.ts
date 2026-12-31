import { ConsigneurJournal } from './consigneurJournal.js';
import { EvenementMesureModifieeEnMasse as EvenementMesureModifieeEnMasseJournal } from '../../modeles/journalMSS/evenementMesureModifieeEnMasse.js';
import EvenementMesureModifieeEnMasse from '../evenementMesureModifieeEnMasse.js';

export const consigneModificationMesureEnMasseDansJournal =
  new ConsigneurJournal({
    gardes: ['utilisateur'],
    traduis: ({
      type,
      idMesure,
      utilisateur,
      statutModifie,
      modalitesModifiees,
      nombreServicesConcernes,
    }: EvenementMesureModifieeEnMasse) =>
      new EvenementMesureModifieeEnMasseJournal({
        type,
        idMesure,
        statutModifie,
        modalitesModifiees,
        nombreServicesConcernes,
        idUtilisateur: utilisateur.id,
      }),
  }).consigne;

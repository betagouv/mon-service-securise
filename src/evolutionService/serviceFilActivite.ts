import { AdaptateurChiffrement } from '../adaptateurs/adaptateurChiffrement.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import { AdaptateurJournalMSS } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { DepotDonnees } from '../depotDonnees.interface.js';
import Service from '../modeles/service.js';
import { UUID } from '../typesBasiques.js';
import { activitesDeLaDescription } from './activitesDeLaDescription.js';
import { activitesDesContributeurs } from './activitesDesContributeurs.js';
import { activitesDesHomologations } from './activitesDesHomologations.js';
import { activitesDesMesures } from './activitesDesMesures.js';
import {
  activitesDesRisquesV1,
  intitulesDesRisquesV1,
} from './activitesDesRisquesV1.js';
import { activitesDesRisquesV2 } from './activitesDesRisquesV2.js';
import { ActiviteDuService } from './serviceFilActivite.types.js';

export class ServiceFilActivite {
  private readonly depotDonnees: DepotDonnees;
  private readonly adaptateurChiffrement: AdaptateurChiffrement;
  private readonly adaptateurHorloge: AdaptateurHorloge;
  private readonly adaptateurJournal: AdaptateurJournalMSS;

  constructor({
    depotDonnees,
    adaptateurChiffrement,
    adaptateurHorloge,
    adaptateurJournal,
  }: {
    depotDonnees: DepotDonnees;
    adaptateurChiffrement: AdaptateurChiffrement;
    adaptateurHorloge: AdaptateurHorloge;
    adaptateurJournal: AdaptateurJournalMSS;
  }) {
    this.depotDonnees = depotDonnees;
    this.adaptateurChiffrement = adaptateurChiffrement;
    this.adaptateurHorloge = adaptateurHorloge;
    this.adaptateurJournal = adaptateurJournal;
  }

  async activites(service: Service): Promise<ActiviteDuService[]> {
    const [activitesMesure, evenements] = await Promise.all([
      this.depotDonnees.lisActivitesDuService(service.id),
      this.adaptateurJournal.evenementsDuService(
        this.hache(service.id),
        [
          'COLLABORATIF_SERVICE_MODIFIE',
          'COMPLETUDE_SERVICE_MODIFIEE',
          'NOUVELLE_HOMOLOGATION_CREEE',
          'RISQUES_SERVICE_MODIFIES',
          'RISQUES_V2_SERVICE_MODIFIES',
        ],
        ['detailMesures', 'detailIndiceCyber']
      ),
    ]);

    const evenementsDeType = (typeVoulu: string) =>
      evenements.filter(({ type }) => type === typeVoulu);
    const nomsParIdHache = this.nomsParIdHache(service);

    return [
      ...activitesDesMesures(service, activitesMesure),
      ...activitesDesHomologations(
        service,
        evenementsDeType('NOUVELLE_HOMOLOGATION_CREEE'),
        nomsParIdHache,
        this.adaptateurHorloge.maintenant()
      ),
      ...activitesDesContributeurs(
        evenementsDeType('COLLABORATIF_SERVICE_MODIFIE'),
        nomsParIdHache
      ),
      ...activitesDeLaDescription(
        evenementsDeType('COMPLETUDE_SERVICE_MODIFIEE'),
        nomsParIdHache
      ),
      ...activitesDesRisquesV1(
        evenementsDeType('RISQUES_SERVICE_MODIFIES'),
        nomsParIdHache,
        intitulesDesRisquesV1(service)
      ),
      ...activitesDesRisquesV2(
        evenementsDeType('RISQUES_V2_SERVICE_MODIFIES'),
        nomsParIdHache,
        this.intitulesDesRisquesV2(service)
      ),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }

  private hache(id: UUID) {
    return this.adaptateurChiffrement.hacheSha256(id);
  }

  private nomsParIdHache(service: Service) {
    return new Map(
      service.contributeurs.map((contributeur) => [
        this.hache(contributeur.idUtilisateur),
        contributeur.prenomNom(),
      ])
    );
  }

  private intitulesDesRisquesV2(service: Service) {
    const { risques = [], risquesSpecifiques = [] } =
      service.risquesV2?.toJSON() ?? {};

    return new Map<string, string>([
      ...risques.map(({ id, intitule }) => [id, intitule] as const),
      ...risquesSpecifiques.map(
        ({ id, intitule }) => [this.hache(id), intitule] as const
      ),
    ]);
  }
}

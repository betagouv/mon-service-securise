import { AdaptateurChiffrement } from '../adaptateurs/adaptateurChiffrement.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import { AdaptateurJournalMSS } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { DepotDonnees } from '../depotDonnees.interface.js';
import Service from '../modeles/service.js';
import { UUID } from '../typesBasiques.js';
import { activitesDesContributeurs } from './activitesDesContributeurs.js';
import { activitesDesMesures } from './activitesDesMesures.js';
import {
  ActiviteDuService,
  ActiviteHomologation,
} from './serviceFilActivite.types.js';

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
    const [activitesMesure, evenementsDesDroits] = await Promise.all([
      this.depotDonnees.lisActivitesDuService(service.id),
      this.adaptateurJournal.evenementsDuService(this.hache(service.id), [
        'COLLABORATIF_SERVICE_MODIFIE',
      ]),
    ]);

    return [
      ...activitesDesMesures(service, activitesMesure),
      ...this.homologations(service),
      ...activitesDesContributeurs(
        evenementsDesDroits,
        this.nomsParIdHache(service)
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

  private homologations(service: Service): ActiviteHomologation[] {
    const maintenant = this.adaptateurHorloge.maintenant().toISOString();

    return service.dossiers
      .finalises()
      .map(({ decision }) => ({
        categorie: 'homologation' as const,
        date: new Date(decision.dateHomologation).toISOString(),
        refusee: !!decision.refusee,
      }))
      .filter(({ date }) => date <= maintenant);
  }
}

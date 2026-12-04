/* eslint-disable no-console */
import * as DepotDonnees from '../src/depotDonnees.js';
import { DepotDonnees as TypeDepotDonnees } from '../src/depotDonnees.interface.js';
import * as adaptateurEnvironnement from '../src/adaptateurs/adaptateurEnvironnement.js';
import * as adaptateurRechercheEntrepriseAPI from '../src/adaptateurs/adaptateurRechercheEntrepriseAPI.js';
import { fabriqueAdaptateurAuditAdminOrganisations } from '../src/adaptateurs/fabriqueAdaptateurAuditAdminOrganisations.js';
import { fabriqueAdaptateurChiffrement } from '../src/adaptateurs/fabriqueAdaptateurChiffrement.js';
import { fabriqueAdaptateurGestionErreur } from '../src/adaptateurs/fabriqueAdaptateurGestionErreur.js';
import { fabriqueAdaptateurHorloge } from '../src/adaptateurs/adaptateurHorloge.js';
import fabriqueAdaptateurJournalMSS from '../src/adaptateurs/fabriqueAdaptateurJournalMSS.js';
import { fabriqueAdaptateurJWT } from '../src/adaptateurs/adaptateurJWT.js';
import { fabriqueAdaptateurMail } from '../src/adaptateurs/fabriqueAdaptateurMail.js';
import { fabriqueAdaptateurReportingCrm } from '../src/adaptateurs/fabriqueAdaptateurReportingCrm.js';
import fabriqueAdaptateurSupervision from '../src/adaptateurs/fabriqueAdaptateurSupervision.js';
import fabriqueAdaptateurTracking from '../src/adaptateurs/fabriqueAdaptateurTracking.js';
import { fabriqueAdaptateurUUID } from '../src/adaptateurs/adaptateurUUID.js';
import BusEvenements from '../src/bus/busEvenements.js';
import { cableTousLesAbonnes } from '../src/bus/cablage.js';
import { fabriqueReferentiel } from '../src/fabriqueReferentiel.js';
import { fabriqueServiceCgu } from '../src/serviceCgu.js';
import { ServiceAdministrationOrganisations } from '../src/supervision/serviceAdministrationOrganisations.js';
import ServiceSupervision from '../src/supervision/serviceSupervision.js';
import { UUID } from '../src/typesBasiques.js';

export class ConsoleSupervision {
  private readonly depotDonnees: TypeDepotDonnees;

  private readonly serviceAdministrationOrganisations: ServiceAdministrationOrganisations;

  constructor() {
    const referentiel = fabriqueReferentiel().v1();
    const adaptateurGestionErreur = fabriqueAdaptateurGestionErreur();
    const busEvenements = new BusEvenements({ adaptateurGestionErreur });
    const adaptateurMail = fabriqueAdaptateurMail();
    const adaptateurSupervision = fabriqueAdaptateurSupervision();
    const adaptateurChiffrement = fabriqueAdaptateurChiffrement();

    this.depotDonnees = DepotDonnees.creeDepot({
      adaptateurChiffrement,
      adaptateurEnvironnement,
      adaptateurJWT: fabriqueAdaptateurJWT(),
      adaptateurUUID: fabriqueAdaptateurUUID(),
      adaptateurRechercheEntite: adaptateurRechercheEntrepriseAPI,
      busEvenements,
      referentiel,
      referentielV2: fabriqueReferentiel().v2(),
      serviceCgu: fabriqueServiceCgu({ referentiel }),
    });

    cableTousLesAbonnes(busEvenements, {
      adaptateurEnvironnement,
      adaptateurHorloge: fabriqueAdaptateurHorloge(),
      adaptateurTracking: fabriqueAdaptateurTracking(),
      adaptateurJournal: fabriqueAdaptateurJournalMSS(),
      adaptateurRechercheEntreprise: adaptateurRechercheEntrepriseAPI,
      adaptateurMail,
      adaptateurSupervision,
      depotDonnees: this.depotDonnees,
      referentiel,
      adaptateurAuditAdminOrganisations:
        fabriqueAdaptateurAuditAdminOrganisations(
          process.env.NODE_ENV!,
          adaptateurChiffrement
        ),
      adaptateurReportingCrm: fabriqueAdaptateurReportingCrm(),
    });

    this.serviceAdministrationOrganisations =
      new ServiceAdministrationOrganisations({
        depotDonnees: this.depotDonnees,
        adaptateurUUID: fabriqueAdaptateurUUID(),
        adaptateurMail,
        adaptateurRechercheEntite: adaptateurRechercheEntrepriseAPI,
        busEvenements,
        adaptateurEnvironnement,
        serviceSupervision: new ServiceSupervision({
          depotDonnees: this.depotDonnees,
          adaptateurSupervision,
          adaptateurRechercheEntite: adaptateurRechercheEntrepriseAPI,
        }),
      });
  }

  async ajouteSiretsAuSuperviseur(emailSuperviseur: string, sirets: string[]) {
    const superviseur =
      await this.depotDonnees.utilisateurAvecEmail(emailSuperviseur);
    if (!superviseur)
      throw new Error(
        `Impossible de trouve l'utilisateur avec l'email ${emailSuperviseur}`
      );

    console.log(`Ajout de ${sirets.length} SIRET`);
    await this.serviceAdministrationOrganisations.ajouteEntitesAuSuperviseur(
      superviseur.id,
      sirets
    );
  }

  async ajouteSiretsAAdmin(emailAdmin: string, sirets: string[]) {
    const admin = await this.depotDonnees.utilisateurAvecEmail(emailAdmin);
    if (!admin)
      throw new Error(
        `Impossible de trouve l'utilisateur avec l'email ${emailAdmin}`
      );

    const idConsoleAdmin = adaptateurEnvironnement
      .consoleAdmin()
      .idConsoleAdmin();
    if (!idConsoleAdmin)
      throw new Error(
        "Aucun identifiant de console admin récupéré depuis l'environnement (GESTION_ORGANISATIONS_ID_CONSOLE_ADMIN)."
      );

    console.log(`Ajout de ${sirets.length} SIRET`);
    await this.serviceAdministrationOrganisations.assignePerimetre(
      idConsoleAdmin as UUID,
      admin.id,
      sirets,
      []
    );
  }
}

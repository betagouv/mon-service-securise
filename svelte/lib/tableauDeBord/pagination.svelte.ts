export class Pagination<T> {
  pageCourante: number;
  readonly aPlusieursPages: boolean;
  readonly indexPremiereLigneDeLaPage: number;
  readonly lignesDeLaPage: T[];

  constructor(lignes: () => T[], nombreLignesParPage: number) {
    this.pageCourante = $derived.by(() => {
      void lignes();
      return 1;
    });
    this.aPlusieursPages = $derived(lignes().length > nombreLignesParPage);
    this.indexPremiereLigneDeLaPage = $derived(
      (this.pageCourante - 1) * nombreLignesParPage
    );
    this.lignesDeLaPage = $derived(
      lignes().slice(
        this.indexPremiereLigneDeLaPage,
        this.indexPremiereLigneDeLaPage + nombreLignesParPage
      )
    );
  }
}

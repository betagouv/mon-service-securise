const ajouteMoisADate = (nbMois: number, chaineDate: string | Date) => {
  const date = new Date(chaineDate);
  const jour = date.getDate();

  const depassementJourMoisSuivant = () => date.getDate() !== jour;
  const reviensFinMoisPrecedent = () => date.setDate(0);

  date.setMonth(date.getMonth() + nbMois);
  if (depassementJourMoisSuivant()) {
    reviensFinMoisPrecedent();
  }
  return date;
};

const dateEnFrancais = (chaineDate: string | Date) => {
  const date = new Date(chaineDate);
  return date.toLocaleString('fr-FR', { dateStyle: 'short' });
};

const dateEnIso = (chaineDate: string | Date) => {
  const date = new Date(chaineDate);
  // On utilise le standard canadien pour obtenir le format YYYY-MM-DD
  return date.toLocaleString('fr-CA', { dateStyle: 'short' });
};

const dateYYYYMMDD = (date: string | Date) =>
  dateEnIso(date).replaceAll('-', '');

const dateInvalide = (chaineDate: string) =>
  Number.isNaN(new Date(chaineDate).valueOf());

const chaineDateFrEnChaineDateISO = (chaineDateFr: string) => {
  const [jour, mois, annee] = chaineDateFr.split('/');
  return `${annee}-${mois}-${jour}`;
};

const secondesJusqua23h59m59s = (moment: Date) => {
  const finDuJour = new Date(
    moment.getFullYear(),
    moment.getMonth(),
    moment.getDate(),
    23,
    59,
    59
  );

  return Math.ceil((finDuJour.valueOf() - moment.valueOf()) / 1_000);
};

const MS_PAR_JOUR = 1000 * 60 * 60 * 24;

const aMinuitUTC = (date: Date): number =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

const nombreDeJoursCalendaires = (debut: Date, fin: Date): number =>
  (aMinuitUTC(fin) - aMinuitUTC(debut)) / MS_PAR_JOUR;

const debutDeMois = (date: Date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-01`;

const premierJourMoisSuivant = (mois: string): string => {
  const date = new Date(`${mois}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  return debutDeMois(date);
};

const enJour = (date: Date) => date.toISOString().slice(0, 'AAAA-MM-JJ'.length);

export {
  ajouteMoisADate,
  dateEnFrancais,
  dateEnIso,
  debutDeMois,
  chaineDateFrEnChaineDateISO,
  dateInvalide,
  dateYYYYMMDD,
  enJour,
  nombreDeJoursCalendaires,
  premierJourMoisSuivant,
  secondesJusqua23h59m59s,
};

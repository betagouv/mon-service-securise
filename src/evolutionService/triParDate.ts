export const parDateAsc = <T extends { date: Date }>(elements: T[]) =>
  elements.toSorted((a, b) => +a.date - +b.date);

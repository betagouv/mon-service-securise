export const longueurMaximalePresentation = 4000;

export const presentationEstTropLongue = (presentation?: string) =>
  (presentation?.length ?? 0) > longueurMaximalePresentation;

export const messageLongueurMaximalePresentation = `${longueurMaximalePresentation} caractères maximum`;

export const messageErreurPresentationTropLongue = `La présentation ne doit pas dépasser ${longueurMaximalePresentation} caractères`;

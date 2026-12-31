import { writable } from 'svelte/store';
import type {
  MesureGenerale,
  MesureSpecifique,
} from '../../tableauDesMesures/tableauDesMesures.d';
import type { StatutMesure } from '../../modeles/modeleMesure';
import { encode } from 'html-entities';

export type NiveauMessage = 'info' | 'succes' | 'erreur';

export type BoutonAction = {
  label: string;
  icone: string;
  href: string;
};

export type MessageToast = {
  niveau: NiveauMessage;
  titre: string;
  contenu: string;
  boutonAction?: BoutonAction;
  timeout: number;
  id?: number;
  avecInterpolationHTMLDangereuse?: boolean;
};

type StoreToasterProps = {
  queue: MessageToast[];
};

const { subscribe, update } = writable<StoreToasterProps>({
  queue: [],
});

export const toasterStore = {
  subscribe,
  info: (
    titre: string,
    contenu: string,
    avecInterpolationHTMLDangereuse: boolean = false,
    boutonAction?: BoutonAction
  ) => {
    afficheToast(
      titre,
      contenu,
      'info',
      avecInterpolationHTMLDangereuse,
      boutonAction
    );
  },
  succes: (
    titre: string,
    contenu: string,
    avecInterpolationHTMLDangereuse: boolean = false
  ) => {
    afficheToast(titre, contenu, 'succes', avecInterpolationHTMLDangereuse);
  },
  erreur: (
    titre: string,
    contenu: string,
    avecInterpolationHTMLDangereuse: boolean = false
  ) => {
    afficheToast(titre, contenu, 'erreur', avecInterpolationHTMLDangereuse);
  },
  erreurInattendue: () =>
    toasterStore.erreur(
      'Une erreur est survenue',
      "Veuillez réessayer. Si l'erreur persiste, merci de contacter le support."
    ),
  erreurRechargerLaPage: () =>
    toasterStore.erreur(
      'Une erreur est survenue',
      'Merci de recharger la page'
    ),
  afficheToastChangementStatutMesure: (
    mesure: MesureGenerale | MesureSpecifique,
    statuts: Record<StatutMesure, string>
  ) => {
    if (mesure.statut === 'fait') {
      toasterStore.succes(
        'Félicitation !',
        `Le statut de la mesure <b>• ${encode(
          mesure.description
        )}</b> est désormais "<b>faite</b>" !`,
        true
      );
    } else if (mesure.statut) {
      toasterStore.info(
        'Modification du statut',
        `Le statut de la mesure <b>• ${encode(
          mesure.description
        )}</b> est désormais "<b>${statuts[mesure.statut].toLowerCase()}</b>".`,
        true
      );
    }
  },
  fermeToast: (id?: number) =>
    update((etatActuel) => {
      etatActuel.queue = etatActuel.queue.filter((toast) => toast.id !== id);
      return etatActuel;
    }),
};

const fabriqueToast = (
  titre: string,
  contenu: string,
  niveau: NiveauMessage,
  avecInterpolationHTMLDangereuse: boolean,
  boutonAction?: BoutonAction,
  timeout = 5000
): MessageToast => {
  return {
    niveau,
    titre,
    contenu,
    timeout,
    avecInterpolationHTMLDangereuse,
    boutonAction,
    id: +new Date() + Math.random(),
  };
};

function afficheToast(
  titre: string,
  contenu: string,
  niveau: NiveauMessage,
  avecInterpolationHTMLDangereuse: boolean,
  boutonAction?: BoutonAction
) {
  const message = fabriqueToast(
    titre,
    contenu,
    niveau,
    avecInterpolationHTMLDangereuse,
    boutonAction
  );
  update((etatActuel) => {
    etatActuel.queue = [...etatActuel.queue, message];
    return etatActuel;
  });
}

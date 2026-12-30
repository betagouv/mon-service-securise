declare global {
  interface HTMLElementEventMap {
    'svelte-recharge-connexion': CustomEvent;
  }
}

export type ConnexionProps = {
  urlRedirection: string;
  invite: boolean;
};

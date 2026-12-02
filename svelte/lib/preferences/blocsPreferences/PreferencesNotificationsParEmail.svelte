<script lang="ts">
  import LignePreference from '../LignePreference.svelte';
  import BlocPreferences from './BlocPreferences.svelte';
</script>

<BlocPreferences
  titre="Notifications par e-mail"
  sousTitre="Ces alertes sont envoyées par e-mail. Vous ne pouvez pas les désactiver."
>
  {#snippet slotToggle()}
    <dsfr-toggle
      id="notifications-emails"
      label="Désactiver les notifications par email"
      hide-label
      checked
      disabled
    ></dsfr-toggle>
  {/snippet}

  <LignePreference
    titre="Invitations"
    sousTitre="Recevoir un e-mail lorsqu’un utilisateur vous invite à rejoindre un service."
    icone="mail-line"
    valeur={true}
    avecBordure
    inactif
  />
  <LignePreference
    titre="Nouvelles fonctionnalités"
    sousTitre="Recevoir un e-mail pour être informé des nouvelles fonctionnalités de MonServiceSécurisé."
    icone="computer-line"
    valeur={true}
    inactif
  />
</BlocPreferences>

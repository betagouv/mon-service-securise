<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import type { JalonsDuService, Jalon } from './evolution.types';

  interface Props {
    jalons: JalonsDuService;
    jalon: Jalon;
    debut: string;
    onJalonChoisi: (jalon: Jalon) => void;
  }

  let { jalons, jalon, debut, onJalonChoisi }: Props = $props();

  const options = $derived([
    {
      id: 'periode-derniere-homologation',
      name: 'periode',
      value: 'derniereHomologation',
      label: 'Depuis la dernière homologation',
      disabled: !jalons.derniereHomologation,
    },
    {
      id: 'periode-creation',
      name: 'periode',
      value: 'creation',
      label: 'Depuis la création',
      disabled: false,
    },
  ]);
</script>

<div class="filtre-periode">
  <dsfr-segmented
    size="sm"
    legend="Sélectionnez une période"
    elements={options}
    value={jalon}
    onvaluechanged={(e: CustomEvent<Jalon>) => onJalonChoisi(e.detail)}
  ></dsfr-segmented>
  <p class="dates">
    <lab-anssi-icone nom="calendar-event-line" taille="sm"></lab-anssi-icone>
    <span>
      Du <strong>{formateDateCourte(debut)}</strong> au
      <strong>{formateDateCourte(new Date())}</strong>
    </span>
  </p>
</div>

<style lang="scss">
  .filtre-periode {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 16px 24px;

    .dates {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      color: var(--text-title-grey);
      font-size: 0.875rem;
      line-height: 1.625rem;
    }
  }
</style>

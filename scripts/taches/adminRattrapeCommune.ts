import { program } from 'commander';

const affiche = (message: string) => process.stdout.write(`${message}\n`);

program
  .name('admin:rattrape-communes')
  .description(
    "Rattrape le nom des communes enregistré avec l'enseigne « MAIRIE » au lieu du nom complet"
  )
  .option(
    '--no-dry-run',
    'Désactive le dry-run (actif par défaut) : modifie réellement les données'
  )
  .parse();

const { dryRun: modeDryRun } = program.opts<{ dryRun: boolean }>();

affiche(
  modeDryRun
    ? '🧪 Mode dry-run : aucune donnée ne sera modifiée'
    : '✍️ Mode réel : les données seront modifiées'
);

const rattrapeCommunes = async ({ dryRun: enDryRun }: { dryRun: boolean }) => {
  affiche(`🚧 Rattrapage à implémenter (dry-run : ${enDryRun})`);
};

await rattrapeCommunes({ dryRun: modeDryRun });

process.exit(0);

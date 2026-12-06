#!/usr/bin/env node
/**
 * Point d'entrée de la CLI « adom ».
 * Les commandes sont déclarées dans src/cli/commandes/ (un fichier par commande).
 */
import { readFileSync } from 'node:fs';
import caporal from '@caporal/core';
import { COMMANDES } from '../src/cli/commandes/index.js';
import { signalerErreur } from '../src/cli/options.js';

// @caporal/core est un module CommonJS : l'export nommé `program` n'est pas importable directement en ESM.
const { program } = caporal;
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

program
  .name('adom')
  .bin('adom')
  .version(version)
  .description("Traitement des plannings d'interventions de l'association Adom");

for (const enregistrer of COMMANDES) enregistrer(program);

// Les erreurs levées par les actions sont déjà gérées par `executer` (src/cli/options.js) :
// ce qui arrive ici vient de Caporal (commande inconnue, option manquante ou invalide…).
program.run().catch((erreur) => signalerErreur(erreur, { saisie: true }));

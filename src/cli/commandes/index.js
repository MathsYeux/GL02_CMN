/**
 * Liste des commandes de la CLI : chaque fichier exporte `enregistrer(program)`.
 */
import { enregistrer as conflits } from './conflits.js';
import { enregistrer as planningDomicile } from './planning-domicile.js';
import { enregistrer as planningIntervenant } from './planning-intervenant.js';
import { enregistrer as modifier } from './modifier.js';
import { enregistrer as importer } from './importer.js';
import { enregistrer as exporter } from './exporter.js';
import { enregistrer as statsJour } from './stats-jour.js';
import { enregistrer as statsSemaine } from './stats-semaine.js';

/** Fonctions d'enregistrement de toutes les commandes, dans l'ordre de l'aide. */
export const COMMANDES = [conflits, planningDomicile, planningIntervenant, modifier, importer, exporter, statsJour, statsSemaine];

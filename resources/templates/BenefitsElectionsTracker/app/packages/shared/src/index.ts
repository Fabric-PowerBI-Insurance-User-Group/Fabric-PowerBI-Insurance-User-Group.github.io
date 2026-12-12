/**
 * Entity map shared by the data registration package and typed browser client.
 *
 * It remains empty while the data service is disabled. Data capabilities add
 * entity keys here so every runtime consumes the same schema contract.
 */
export type UniversalAppSchema = Record<string, never>;

export { filterElections, isConfirmed, isPending, needsAttention, summarizeElections } from './benefits.js';
export type { BenefitsDataset, Election, ElectionFilters, Employee, Employer, PlanOffering, Source } from './benefits.js';

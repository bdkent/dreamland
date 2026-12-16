import { BuildCtx } from '../kit';
import { Block } from '../siteplan';
import { buildVenice } from './venice';
import {
  buildBathing, buildFlames, buildJapanese, buildGreatDivide, buildPikesPeak, buildPompeii, buildShows, buildSkating,
} from './eastside';
import { buildSwitzerland } from './switzerland';
import { buildElectricity, buildLilliputia, buildOffice, buildScenic } from './westside';
import { buildEndOfWorld } from './endworld';
import { buildBostock, buildBoysInBlue, buildIncubators } from './northrow';
import { buildBallroom, buildRestaurant } from './pier';
import { buildHellGate } from './hellgate';
import { buildCreation } from './creation';
import { buildSurfShops } from './surfshops';

// Detailed models for the promenade, Surf Avenue and pier buildings, by block id.
// Each builder reads its footprint from BLOCKS, so moving a block moves its model.
// A builder may return an update function for models that move.
export const BUILDERS: Record<string, (ctx: BuildCtx, b: Block) => void | { update(dt: number): void }> = {
  hellgate: buildHellGate,
  creation: buildCreation,
  'surf-shops': buildSurfShops,
  venice: buildVenice,
  switzerland: buildSwitzerland,
  flames: buildFlames,
  shows: buildShows,
  pompeii: buildPompeii,
  skating: buildSkating,
  bathing: buildBathing,
  japanese: buildJapanese,
  'great-divide': buildGreatDivide,
  'pikes-peak': buildPikesPeak,
  lilliputia: buildLilliputia,
  'end-of-world': buildEndOfWorld,
  electricity: buildElectricity,
  office: buildOffice,
  scenic: buildScenic,
  bostock: buildBostock,
  incubators: buildIncubators,
  'boys-in-blue': buildBoysInBlue,
  ballroom: buildBallroom,
  restaurant: buildRestaurant,
};

import { BuildCtx } from '../kit';
import { Block } from '../siteplan';
import { buildVenice } from './venice';
import {
  buildBathing, buildFlames, buildJapanese, buildPikesPeak, buildPompeii, buildShows, buildSkating, buildSwitzerland,
} from './eastside';
import { buildElectricity, buildEndOfWorld, buildLilliputia, buildOffice, buildScenic } from './westside';
import { buildBostock, buildBoysInBlue, buildIncubators } from './northrow';
import { buildBallroom, buildRestaurant } from './pier';

// Detailed models for the promenade, Surf Avenue and pier buildings, by block id.
// Each builder reads its footprint from BLOCKS, so moving a block moves its model.
export const BUILDERS: Record<string, (ctx: BuildCtx, b: Block) => void> = {
  venice: buildVenice,
  switzerland: buildSwitzerland,
  flames: buildFlames,
  shows: buildShows,
  pompeii: buildPompeii,
  skating: buildSkating,
  bathing: buildBathing,
  japanese: buildJapanese,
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

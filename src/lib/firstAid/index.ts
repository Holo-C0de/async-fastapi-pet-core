import type { AnimalGuide, GuideGroup } from './types';
import { PET_GUIDES } from './pets';
import { FARM_GUIDES } from './farm';
import { WILD_GUIDES } from './wild';

export type { AnimalGuide, AidScenario, GuideGroup, ScenarioKind } from './types';

export const ALL_GUIDES: AnimalGuide[] = [...PET_GUIDES, ...FARM_GUIDES, ...WILD_GUIDES];

export const GROUP_ORDER: GuideGroup[] = ['pets', 'farm', 'wild'];

export const GUIDES_BY_GROUP: Record<GuideGroup, AnimalGuide[]> = GROUP_ORDER.reduce(
  (acc, group) => {
    acc[group] = ALL_GUIDES.filter((guide) => guide.group === group);
    return acc;
  },
  {} as Record<GuideGroup, AnimalGuide[]>,
);

export function findGuide(id: string): AnimalGuide | undefined {
  return ALL_GUIDES.find((guide) => guide.id === id);
}

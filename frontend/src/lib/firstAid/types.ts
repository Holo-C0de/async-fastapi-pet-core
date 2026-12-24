export type ScenarioKind = 'catch' | 'trauma' | 'poison' | 'heat' | 'cold' | 'food';

export type GuideGroup = 'pets' | 'farm' | 'wild';

export interface AidScenario {
  kind: ScenarioKind;
  title: string;
  recognize?: string[];
  dos: string[];
  donts: string[];
}

export interface AnimalGuide {
  id: string;
  group: GuideGroup;
  exotics?: boolean;
  scenarios: AidScenario[];
}

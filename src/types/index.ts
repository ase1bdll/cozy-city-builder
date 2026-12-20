export type Cat = 'res' | 'com' | 'edu' | 'med' | 'inf' | 'pub' | 'trn' | 'dec';
export type Zone = 'res' | 'com' | 'pub' | 'ind' | 'park' | 'trn' | 'any';
export type IncomeKind = 'tax' | 'commerce' | 'business' | 'tourism' | 'transport' | 'other';
export type Svc = 'shop' | 'edu' | 'health' | 'green' | 'police' | 'fire' | 'power' | 'water' | 'transit' | 'waste';

export interface Art {
  k: string;
  wall?: string; roof?: string; trim?: string; door?: string; awning?: string; accent?: string;
  floors?: number; roofStyle?: 'gable' | 'hip' | 'flat' | 'mansard' | 'dome' | 'tower';
  sign?: string; chimney?: boolean; balcony?: boolean; flowers?: boolean; cols?: boolean;
  terrace?: boolean; seed?: number; stripes?: boolean; arch?: boolean; antenna?: boolean; clock?: boolean;
}

export interface BDef {
  id: string; name: string; cat: Cat; w: number; h: number; cost: number; lvl: number;
  desc: string; zone: Zone; art: Art;
  income?: number; ikind?: IncomeKind; upkeep?: number;
  residents?: number; jobs?: number; appeal?: number; tourists?: number;
  svc?: Partial<Record<Svc, number>>;
  maxLvl?: number; rot?: boolean; needWater?: boolean; sub?: string;
}

export type RoadType = 'street' | 'wide' | 'highway' | 'footpath' | 'bike' | 'bridge_s' | 'bridge_l' | 'bridge_p' | 'bridge_d' | 'rail';
export interface RoadDef { id: RoadType; name: string; cost: number; bridge: boolean; car: boolean; ped: boolean; lvl: number; desc: string; }

export interface Building { uid: number; id: string; x: number; y: number; lvl: number; flip: boolean; born: number; }

export type Cond =
  | { t: 'bcount'; id?: string; cat?: Cat; n: number }
  | { t: 'pop' | 'roads' | 'bridges' | 'trees' | 'decor' | 'lamps' | 'income' | 'happy' | 'money' | 'territories' | 'upgrades' | 'upgrades3' | 'tourists' | 'level' | 'day' | 'types' | 'quests' | 'jobs' | 'eco' | 'events'; n: number };

export type Reward =
  | { t: 'coins'; n: number }
  | { t: 'item'; id: string; n: number }
  | { t: 'land'; n: number }
  | { t: 'income'; n: number }
  | { t: 'upgrade'; n: number }
  | { t: 'rep'; n: number };

export interface Quest {
  id: string; kind: 'main' | 'side' | 'req'; title: string; desc: string; cond: Cond;
  coins: number; rep: number; lvl: number; gifts?: Reward[]; char?: string; after?: string; thanks?: string;
}

export interface LevelDef { n: number; name: string; blurb: string; rewards: Reward[]; choice?: Reward[][]; choiceLabels?: string[]; }

export interface Character { id: string; name: string; job: string; bio: string; trait: string; hair: string; skin: string; shirt: string; hat?: string; hairStyle: 'short' | 'long' | 'bun' | 'bald' | 'cap'; female: boolean; hello: string; }

export interface EventDef { id: string; name: string; desc: string; season?: number; mult: number; visitors: number; ped: number; deco: 'flags' | 'lanterns' | 'flowers' | 'snow' | 'balloons'; reward: number; days: number; }

export interface SaveData {
  v: number; savedAt: number; name: string; money: number; day: number; level: number; rep: number;
  pop: number; buildings: Building[]; roads: [number, number, RoadType][];
  zones: Record<string, string>; regions: number[]; questsDone: string[]; achDone: string[];
  inventory: Record<string, number>; upgrades: number; incomeBonus: number; landTokens: number;
  removedTrees: string[]; nextUid: number; tutorial: number; settings: Settings;
  pendingChoices: number[]; stats: Stats; eventLog: { id: string; day: number }[]; activeEvent: { id: string; end: number } | null;
  charsMet: string[]; lastGrant: number; levelGoalsSeen: number; history: { d: number; i: number; e: number }[];
}
export interface Settings { music: boolean; sound: boolean; daynight: boolean; quality: 'high' | 'low'; speed: number; autosaveSec: number; }
export interface Stats { totalEarned: number; built: number; demolished: number; eventsAttended: number; daysPlayed: number; }

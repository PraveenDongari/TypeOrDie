import type { Difficulty } from '../games/type-or-die/config/types';

export const BOSS_NAMES: string[] = [
  'IRON CURSOR',
  'KEYSTROKE WARDEN',
  'SYNTAX CRUSHER',
  'OVERFLOW TITAN',
  'REDLINE SENTINEL',
  'DEADLOCK BARON',
  'PHANTOM TYPER',
  'ZERO LATENCY',
];

export const BOSS_PHRASES_BY_DIFFICULTY: Record<Difficulty, string[]> = {
  beginner: [
    'type fast now',
    'keep your focus',
    'hit every key',
    'stay calm win',
    'do not stop',
    'speed is key',
    'you got this',
    'clear the line',
  ],
  easy: [
    'eyes on the falling words',
    'steady hands win the round',
    'breathe and keep your rhythm',
    'every keystroke counts right now',
    'speed comes from clean accuracy',
    'focus sharp and fingers moving',
    'break the shield with typing',
    'hold the danger line steady',
  ],
  normal: [
    'precision beats panic when the pace climbs',
    'find your rhythm and clear the skyline',
    'keep the combo alive under heavy pressure',
    'accuracy turns raw speed into real power',
    'do not chase mistakes move to the next',
    'fast fingers stay calm at the brink',
    'chain consecutive hits to multiply your score',
    'type every letter cleanly before impact',
  ],
  hard: [
    'disciplined keystrokes shatter every barrier ahead',
    'maintain absolute composure while velocity accelerates',
    'master the keyboard layout without looking downward',
    'consistent rhythm outlasts reckless bursts of speed',
    'anticipate the next phrase before the line falls',
    'transform hesitation into effortless mechanical flow',
    'clean execution under pressure unlocks higher multipliers',
    'sharp reaction time protects your remaining lives',
  ],
  expert: [
    'extraordinary velocity emerges naturally from relentless accuracy and calm repetition',
    'synchronizing perception with finger movement eliminates unnecessary cognitive latency',
    'every uncompromising keyboard master builds speed through deliberate error avoidance',
    'unflinching concentration during escalating boss encounters separates legends from novices',
    'precision typography at breakneck tempo demands effortless rhythm across every finger',
    'sustained excellence requires balancing aggressive pace against disciplined correction',
  ],
};

export const AI_GAUGE_NAMES = ['assist_easy', 'easy', 'normal', 'hard', 'ex_hard', 'hazard', 'class', 'ex_class', 'ex_hard_class'] as const

export const AI_OPTION_NAMES = ['off', 'mirror', 'random', 'r_random', 's_random', 'spiral', 'h_random', 'all_scratch', 'converge'] as const

export type AiGaugeName = (typeof AI_GAUGE_NAMES)[number]
export type AiOptionName = (typeof AI_OPTION_NAMES)[number]

export const AI_GAUGE_LABEL = {
    assist_easy: 'ASSIST EASY',
    easy: 'EASY',
    normal: 'NORMAL',
    hard: 'HARD',
    ex_hard: 'EX HARD',
    hazard: 'HAZARD',
    class: 'CLASS',
    ex_class: 'EX CLASS',
    ex_hard_class: 'EX HARD CLASS',
} satisfies Record<AiGaugeName, string>

export const AI_OPTION_LABEL = {
    off: 'OFF',
    mirror: 'MIRROR',
    random: 'RANDOM',
    r_random: 'R-RANDOM',
    s_random: 'S-RANDOM',
    spiral: 'SPIRAL',
    h_random: 'H-RANDOM',
    all_scratch: 'ALL-SCRATCH',
    converge: 'CONVERGE',
} satisfies Record<AiOptionName, string>

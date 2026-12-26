export const AI_PATTERN_TAGS = [
    'chord_2',
    'chord_3',
    'chord_4plus',
    'jack',
    'trill',
    'stair',
    'stream',
    'scratch_solo',
    'scratch_chord',
    'scratch_mixed',
    'with_scratch',
    'scratch_run',
    'ln_head',
    'ln_end',
    'ln_hold_hit',
    'ln_release_then_hit',
    'soflan',
    'dense',
    'mine_near',
] as const

export type AiPatternTag = (typeof AI_PATTERN_TAGS)[number]

export const AI_WEAKNESS_KINDS = [
    'tag',
    'solo',
    'combo',
    'lane',
    'hand',
    'timing',
    'bpm',
    'soflan',
    'fatigue',
    'density',
    'bp_context',
    'gauge_context',
] as const

export const AI_COMBO_TAGS = [
    'chord_2',
    'chord_3',
    'chord_4plus',
    'jack',
    'trill',
    'stair',
    'stream',
    'scratch_chord',
    'scratch_mixed',
    'with_scratch',
    'scratch_run',
    'ln_hold_hit',
    'ln_release_then_hit',
    'soflan',
    'dense',
] as const satisfies readonly AiPatternTag[]

export const AI_HAND_KEYS = ['left', 'shared', 'right', 'scratch'] as const

export const AI_LANE_NAMES = ['1', '2', '3', '4', '5', '6', '7', 'S'] as const

export const AI_SOFLAN_PHASES = ['after', 'settled'] as const

export const AI_DENSITY_PARTS = ['limit', 'sustained'] as const

export type AiWeaknessKind = (typeof AI_WEAKNESS_KINDS)[number]

export const AI_TRAINING_EDGE_KEYS = ['warmup', 'cooldown'] as const

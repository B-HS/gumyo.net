import { AI_PATTERN_TAGS, AI_TRAINING_EDGE_KEYS, AI_WEAKNESS_KINDS, type AiPatternTag, type AiWeaknessKind } from '@shared/rbms/constants/ai-weakness'

const WEAKNESS_KEY_SEPARATOR = ':'
const WEAKNESS_COMBO_SEPARATOR = '+'
const FATIGUE_WEAKNESS_KEY = 'fatigue'
const NO_VALUE = '—'
const PERCENT_SCALE = 100
const SIGNED_DECIMALS = 1
const LIFT_DECIMALS = 2

const RESIDUAL_GOAL_KINDS = [
    'tag',
    'solo',
    'combo',
    'lane',
    'hand',
    'bpm',
    'soflan',
    'fatigue',
    'density',
] as const satisfies readonly AiWeaknessKind[]
const POSITIONAL_WEAKNESS_KINDS = ['lane', 'hand'] as const satisfies readonly AiWeaknessKind[]

export const AI_DENSITY_LIMIT_KEY = 'density:limit'

const isOneOf = <Value extends string>(values: readonly Value[], value: string | undefined): value is Value => values.some((known) => known === value)

export const isAiPatternTag = (tag: string | undefined): tag is AiPatternTag => isOneOf(AI_PATTERN_TAGS, tag)

/** Whether a section is one of the two that warm up or cool down and so train no weakness. */
export const isAiTrainingEdgeKey = (key: string): key is (typeof AI_TRAINING_EDGE_KEYS)[number] => isOneOf(AI_TRAINING_EDGE_KEYS, key)

/** Splits a weakness key into its kind and what follows it, two tags for a pair. A key outside the grammar gives `null`. The server checks the key itself. */
export const splitAiWeaknessKey = (key: string): { kind: AiWeaknessKind; parts: string[] } | null => {
    if (key === FATIGUE_WEAKNESS_KEY) return { kind: 'fatigue', parts: [] }

    const separator = key.indexOf(WEAKNESS_KEY_SEPARATOR)
    const kind = key.slice(0, separator)
    if (separator < 0 || !isOneOf(AI_WEAKNESS_KINDS, kind)) return null

    const argument = key.slice(separator + 1)
    return { kind, parts: kind === 'combo' ? argument.split(WEAKNESS_COMBO_SEPARATOR) : [argument] }
}

/** The key of a tag pair. Give the earlier tag of the grid first. */
export const createAiComboKey = (first: AiPatternTag, second: AiPatternTag) => `combo:${first}${WEAKNESS_COMBO_SEPARATOR}${second}`

/** Whether a residual goal can aim at this key: its value is an EX ratio difference. The density limit is a goal of its own. */
export const isAiResidualGoalKey = (key: string) => key !== AI_DENSITY_LIMIT_KEY && isOneOf(RESIDUAL_GOAL_KINDS, splitAiWeaknessKey(key)?.kind)

/** Whether a chart on this key leans on a lane or a hand, which a RANDOM-family option moves to another lane. */
export const isAiTrainingPositionalKey = (key: string) => isOneOf(POSITIONAL_WEAKNESS_KINDS, splitAiWeaknessKey(key)?.kind)

const formatSigned = (value: number, decimals: number) => `${value > 0 ? '+' : ''}${value.toFixed(decimals)}`

/**
 * Writes a profile value: an EX ratio difference in percentage points, a timing in ms, a density in notes per second,
 * and a failure or gauge-drop context as how many times more often than among all notes.
 */
export const formatAiWeaknessValue = (key: string, unit: string, value: number | null) => {
    if (value === null) return NO_VALUE

    const kind = splitAiWeaknessKey(key)?.kind
    if (kind === 'bp_context' || kind === 'gauge_context') return `×${value.toFixed(LIFT_DECIMALS)}`
    if (unit === 'ms') return `${formatSigned(value, SIGNED_DECIMALS)} ms`
    if (unit === 'nps') return `${value} NPS`
    return `${formatSigned(value * PERCENT_SCALE, SIGNED_DECIMALS)}%p`
}

/** Writes a change between two profile values, signed like `formatAiWeaknessValue`. A density is signed too. */
export const formatAiWeaknessDelta = (key: string, unit: string, delta: number | null) =>
    delta !== null && unit === 'nps' ? `${formatSigned(delta, SIGNED_DECIMALS)} NPS` : formatAiWeaknessValue(key, unit, delta)

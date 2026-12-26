'use client'

import { useTranslations } from 'next-intl'
import { AI_DENSITY_PARTS, AI_HAND_KEYS, AI_SOFLAN_PHASES } from '@shared/rbms/constants/ai-weakness'
import { isAiPatternTag, isAiTrainingEdgeKey, splitAiWeaknessKey } from '@shared/rbms/lib/ai-weakness-key'

const SCRATCH_LANE = 'S'

const findValue = <Value extends string>(values: readonly Value[], value: string) => values.find((known) => known === value)

/** Returns a function that names a pattern tag. An unknown tag is shown as it is. */
export const useAiPatternTagLabel = () => {
    const t = useTranslations('pages.ai.patternTag')

    return (tag: string) => (isAiPatternTag(tag) ? t(tag) : tag)
}

/** Returns a function that names a weakness key. A key outside the grammar is shown as it is. */
export const useAiWeaknessLabel = () => {
    const t = useTranslations('pages.ai.weaknessKind')
    const getTagLabel = useAiPatternTagLabel()

    return (key: string) => {
        const split = splitAiWeaknessKey(key)
        if (split === null) return key

        const { kind, parts } = split
        const [first = '', second = ''] = parts
        const tag = getTagLabel(first)

        if (kind === 'tag') return tag
        if (kind === 'solo' || kind === 'timing' || kind === 'bp_context' || kind === 'gauge_context') return t(kind, { tag })
        if (kind === 'combo') return t('combo', { first: tag, second: getTagLabel(second) })
        if (kind === 'lane') return first === SCRATCH_LANE ? t('laneScratch') : t('lane', { lane: first })
        if (kind === 'bpm') return t('bpm', { band: first })
        if (kind === 'fatigue') return t('fatigue')
        if (kind === 'hand') {
            const hand = findValue(AI_HAND_KEYS, first)
            return hand === undefined ? key : t(`hand.${hand}`)
        }
        if (kind === 'soflan') {
            const phase = findValue(AI_SOFLAN_PHASES, first)
            return phase === undefined ? key : t(`soflan.${phase}`)
        }

        const part = findValue(AI_DENSITY_PARTS, first)
        return part === undefined ? key : t(`density.${part}`)
    }
}

/** Returns a function that names the focus key of a section: the warm-up and the cool-down by their own words, any other key like `useAiWeaknessLabel`. */
export const useAiTrainingFocusLabel = () => {
    const t = useTranslations('pages.ai.training.edge')
    const getWeaknessLabel = useAiWeaknessLabel()

    return (key: string) => (isAiTrainingEdgeKey(key) ? t(key) : getWeaknessLabel(key))
}

import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'

const NORMAL_NEXT_LAMP = {
    NO_PLAY: 'EASY',
    FAILED: 'EASY',
    ASSIST: 'EASY',
    EASY: 'CLEAR',
    CLEAR: 'NO_PLAY',
    HARD: 'HARD',
    EX_HARD: 'EX_HARD',
    FULL_COMBO: 'FULL_COMBO',
} as const
const HARD_NEXT_LAMP = {
    NO_PLAY: 'HARD',
    FAILED: 'HARD',
    ASSIST: 'HARD',
    EASY: 'HARD',
    CLEAR: 'HARD',
    HARD: 'EX_HARD',
    EX_HARD: 'NO_PLAY',
    FULL_COMBO: 'FULL_COMBO',
} as const
export const nextCheckerLamp = (lamp: ChartRecord['lamp'], mode: CheckerMode) => (mode === 'normal' ? NORMAL_NEXT_LAMP[lamp] : HARD_NEXT_LAMP[lamp])

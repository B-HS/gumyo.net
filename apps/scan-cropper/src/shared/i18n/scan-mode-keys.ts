import type { ScanMode } from '@shared/constants/scanner'
import type { TranslationKey } from '@shared/i18n/messages/en'

export const SCAN_MODE_KEY: Record<ScanMode, TranslationKey> = {
    color: 'mode.color',
    grayscale: 'mode.grayscale',
    bw: 'mode.bw',
}

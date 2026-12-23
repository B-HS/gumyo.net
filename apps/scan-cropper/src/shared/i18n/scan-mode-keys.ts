import type { ScanMode } from '@shared/constants/scanner'
import type { TranslationKey } from './messages/en'

export const SCAN_MODE_KEY: Record<ScanMode, TranslationKey> = {
    color: 'mode.color',
    grayscale: 'mode.grayscale',
    bw: 'mode.bw',
}

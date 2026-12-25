import { measureOgTextEm } from '@features/og/measure-og-text'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

const MIN_FONT_SIZE = 16
const ELLIPSIS = '…'

export const fitOgFactValue = (text: string, availableWidth: number) => {
    const fontSize = Math.min(OG_THEME.FACT_VALUE_FONT_SIZE, Math.floor(availableWidth / measureOgTextEm(text, 'mono')))
    if (fontSize >= MIN_FONT_SIZE) return { text, fontSize }

    const characters = [...text]
    const isFitting = (count: number) =>
        measureOgTextEm(`${characters.slice(0, count).join('')}${ELLIPSIS}`, 'mono') * MIN_FONT_SIZE <= availableWidth
    const visibleCount = characters.findLastIndex((_, index) => isFitting(index + 1)) + 1

    return { text: `${characters.slice(0, visibleCount).join('')}${ELLIPSIS}`, fontSize: MIN_FONT_SIZE }
}

import type { FC } from 'react'
import { getKeyboardBoundsU, KEY_UNIT_MM } from '@entities/keyboard-studio/kle/geometry'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { assignMatrix } from '@entities/keyboard-studio/pcb/matrix'
import { getUsableKeys } from '@entities/keyboard-studio/plate/generate'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { getKeyUnit } from '@shared/keyboard-studio/lib/get-key-unit'
import { CountText } from '@shared/ui/count-text'

export type StudioTab = 'keyboard' | 'plate' | 'pcb' | 'build'

export type TabStatsProps = { tab: StudioTab; keyboard: KleKeyboard }

const renderStats = (tab: StudioTab, { keys }: KleKeyboard) => {
    const usableCount = getUsableKeys(keys).length
    if (tab === 'keyboard' || tab === 'plate') {
        const { width, height } = getKeyboardBoundsU(keys)
        if (tab === 'keyboard') {
            return (
                <>
                    <CountText value={keys.length} unit={` ${getKeyUnit(keys.length)}`} />
                    <DimensionText width={width.toFixed(2)} height={height.toFixed(2)} unit='u' />
                </>
            )
        }
        return (
            <>
                <CountText value={usableCount} unit={usableCount === 1 ? ' cutout' : ' cutouts'} />
                <DimensionText width={(width * KEY_UNIT_MM).toFixed(1)} height={(height * KEY_UNIT_MM).toFixed(1)} unit='mm' />
            </>
        )
    }

    const { rows, cols } = assignMatrix(keys)
    const matrixSize = <DimensionText width={String(rows)} height={String(cols)} unit='matrix' />
    if (tab === 'pcb') {
        return (
            <>
                {matrixSize}
                <CountText value={usableCount} unit={` ${getKeyUnit(usableCount)}`} />
            </>
        )
    }
    return (
        <>
            <CountText value={keys.length} unit={` ${getKeyUnit(keys.length)}`} />
            {matrixSize}
        </>
    )
}

export const TabStats: FC<TabStatsProps> = ({ tab, keyboard }) => (
    <div data-slot='tab-stats' className='ms-auto flex shrink-0 items-center gap-3 px-3 max-sm:hidden'>
        {renderStats(tab, keyboard)}
    </div>
)

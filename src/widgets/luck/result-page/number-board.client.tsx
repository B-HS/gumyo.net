'use client'

import type { FC, ReactNode } from 'react'
import type { Draw } from '@entities/luck/draw'
import { useNumberSelection } from '@features/luck/number-selection/use-number-selection'
import { NumberSlip } from '@features/luck/number-slip/number-slip'
import { RecentDrawTable } from '@features/luck/recent-draw-table/recent-draw-table'
import { WinningNumbers } from '@features/luck/winning-numbers/winning-numbers'

export type NumberBoardProps = { draw: Draw; draws: readonly Draw[]; summary: ReactNode }

export const NumberBoard: FC<NumberBoardProps> = ({ draw, draws, summary }) => {
    const { mode, focusedNumber, myNumbers, setMode, toggleNumber, selectWinningNumber, clear } = useNumberSelection()

    return (
        <>
            <WinningNumbers
                numbers={draw.numbers}
                bonusNumber={draw.bonusNumber}
                focusedNumber={mode === 'winning' ? focusedNumber : null}
                onSelect={selectWinningNumber}
            />
            {summary}
            <div className='grid grid-cols-1 gap-px border-b border-border bg-border min-[1100px]:grid-cols-[360px_minmax(0,1fr)]'>
                <NumberSlip
                    draw={draw}
                    draws={draws}
                    mode={mode}
                    focusedNumber={focusedNumber}
                    myNumbers={myNumbers}
                    onModeChange={setMode}
                    onToggle={toggleNumber}
                    onClear={clear}
                />
                <RecentDrawTable draws={draws} mode={mode} focusedNumber={focusedNumber} myNumbers={myNumbers} onSelect={toggleNumber} />
            </div>
        </>
    )
}

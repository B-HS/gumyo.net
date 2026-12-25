import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { Draw } from '@entities/luck/draw'
import type { NumberMode } from '@features/luck/number-selection/use-number-selection'
import { NumberNote } from '@features/luck/number-slip/number-note'
import { LOTTO_NUMBERS, MY_NUMBER_COUNT } from '@shared/luck/constants/lotto'
import { SegmentedControl, type SegmentedOption } from '@shared/ui/segmented-control'

export type NumberSlipProps = {
    draw: Draw
    draws: readonly Draw[]
    mode: NumberMode
    focusedNumber: number | null
    myNumbers: readonly number[]
    onModeChange: (mode: NumberMode) => void
    onToggle: (number: number) => void
    onClear: () => void
}

const MODE_OPTIONS: readonly SegmentedOption<NumberMode>[] = [
    { value: 'winning', label: '당첨번호' },
    { value: 'mine', label: '내 번호' },
]

const BONUS_CLASS_NAME =
    'bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--sp-foreground)_16%,transparent)_0_1px,transparent_1px_5px)] font-semibold'

const getCellLabel = (number: number, isWinning: boolean, isBonus: boolean) => {
    if (isWinning) return `${number}번, 당첨번호`
    if (isBonus) return `${number}번, 보너스 번호`
    return `${number}번`
}

export const NumberSlip: FC<NumberSlipProps> = ({ draw, draws, mode, focusedNumber, myNumbers, onModeChange, onToggle, onClear }) => {
    const isMine = mode === 'mine'
    const isFull = myNumbers.length >= MY_NUMBER_COUNT

    return (
        <section id='frequency' aria-label='번호판' className='flex min-w-0 flex-col bg-background'>
            <div className='h-9 shrink-0 border-b border-border'>
                <SegmentedControl
                    variant='flush'
                    isFullWidth
                    isSelectedOnFocus
                    aria-label='용지에 표시할 것'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={onModeChange}
                    className='border-s-0'
                />
            </div>
            <ol
                aria-label='번호판 1부터 45'
                className='grid flex-1 auto-rows-[44px] grid-cols-7 border-b border-border bg-card sm:auto-rows-[minmax(52px,1fr)]'>
                {LOTTO_NUMBERS.map((number) => {
                    const isWinning = !isMine && draw.numbers.includes(number)
                    const isBonus = !isMine && draw.bonusNumber === number
                    const isMyNumber = isMine && myNumbers.includes(number)
                    const isFocused = !isMine && focusedNumber === number
                    const isBlocked = isMine && isFull && !isMyNumber
                    const isFilled = isWinning || isMyNumber

                    return (
                        <li key={number} className='min-w-0 border-e border-b border-border nth-[7n]:border-e-0 nth-[n+43]:border-b-0'>
                            <button
                                type='button'
                                aria-label={getCellLabel(number, isWinning, isBonus)}
                                aria-pressed={isMine ? isMyNumber : isFocused}
                                aria-disabled={isBlocked || undefined}
                                onClick={isBlocked ? undefined : () => onToggle(number)}
                                className={cn(
                                    'relative flex size-full items-center justify-center text-sm leading-none tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                    isFilled && 'bg-foreground font-semibold text-background',
                                    isBonus && BONUS_CLASS_NAME,
                                    isBlocked && 'cursor-default text-muted-foreground',
                                    !isFilled && !isBonus && !isBlocked && 'hover:bg-muted/60',
                                )}>
                                {isFocused ? <span aria-hidden='true' className='absolute start-1 top-1 size-1.5 bg-signal' /> : null}
                                {number}
                            </button>
                        </li>
                    )
                })}
            </ol>
            <NumberNote draws={draws} mode={mode} focusedNumber={focusedNumber} myNumbers={myNumbers} onClear={onClear} />
        </section>
    )
}

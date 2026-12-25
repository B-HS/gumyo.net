import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type WinningNumbersProps = {
    numbers: readonly number[]
    bonusNumber: number
    focusedNumber: number | null
    onSelect: (number: number) => void
}

export const WinningNumbers: FC<WinningNumbersProps> = ({ numbers, bonusNumber, focusedNumber, onSelect }) => (
    <ol aria-label='당첨번호' className='grid grid-cols-7 gap-px border-b border-border bg-border'>
        {[...numbers, bonusNumber].map((number) => {
            const isBonus = number === bonusNumber
            const isFocused = number === focusedNumber

            return (
                <li key={number} className='min-w-0'>
                    <button
                        type='button'
                        aria-label={isBonus ? `보너스 ${number}번` : `${number}번`}
                        aria-pressed={isFocused}
                        onClick={() => onSelect(number)}
                        className={cn(
                            'relative flex h-16 w-full items-center justify-center text-2xl leading-none font-semibold tracking-tight tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset sm:h-[clamp(72px,12vw,136px)]',
                            isBonus ? 'bg-card text-foreground' : 'bg-foreground text-background',
                        )}>
                        {isFocused ? <span aria-hidden='true' className='absolute start-2 top-2 size-1.5 bg-signal' /> : null}
                        {number}
                        {isBonus ? (
                            <span className='absolute inset-x-0 bottom-1 text-center text-2xs leading-normal font-normal tracking-normal text-muted-foreground sm:bottom-2'>
                                보너스
                            </span>
                        ) : null}
                    </button>
                </li>
            )
        })}
    </ol>
)

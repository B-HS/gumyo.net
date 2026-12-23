import type { FC } from 'react'
import { getNumberRange } from '@lib/number-range'
import { cn } from '@lib/utils'
import { NumberMarker } from '@ui/number-marker'

type WinningNumbersProps = { numbers: number[]; bonusNumber: number }

export const WinningNumbers: FC<WinningNumbersProps> = ({ numbers, bonusNumber }) => (
    <ol aria-label='당첨번호' className='grid grid-cols-7 border-b border-border'>
        {[...numbers, bonusNumber].map((number, index) => {
            const isBonus = index === numbers.length
            return (
                <li
                    key={number}
                    className={cn('min-w-0 border-e border-border p-1.5 pb-3 last:border-e-0 sm:p-3 sm:pb-5', isBonus ? 'bg-background' : 'bg-card')}>
                    <span className='flex h-4 items-center gap-1.5 text-2xs whitespace-nowrap text-muted-foreground'>
                        <NumberMarker number={number} />
                        {isBonus ? '보너스' : <span className='max-sm:hidden'>{getNumberRange(number).label}</span>}
                    </span>
                    <span className='mt-3 block text-[clamp(1.5rem,6vw,4.5rem)] leading-none font-medium tracking-tight tabular-nums sm:mt-7'>
                        {number}
                    </span>
                </li>
            )
        })}
    </ol>
)

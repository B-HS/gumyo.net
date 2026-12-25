'use client'

import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { Draw } from '@entities/luck/draw'
import { summarizeNumber } from '@entities/luck/number-summary'
import { getPrizeRank } from '@entities/luck/prize-rank'
import type { NumberMode } from '@features/luck/number-selection/use-number-selection'
import { MY_NUMBER_COUNT } from '@shared/luck/constants/lotto'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type NumberNoteProps = {
    draws: readonly Draw[]
    mode: NumberMode
    focusedNumber: number | null
    myNumbers: readonly number[]
    onClear: () => void
}

const NOTE_CLASS_NAME = 'flex min-h-14 shrink-0 items-center justify-between gap-3 px-3.5 py-2 text-xs leading-normal'

export const NumberNote: FC<NumberNoteProps> = ({ draws, mode, focusedNumber, myNumbers, onClear }) => {
    const clearButtonRef = useFocusHandoff((button) => {
        const cells = button.closest('section')?.querySelectorAll<HTMLElement>('ol button')
        return () => (focusedNumber === null ? null : cells?.[focusedNumber - 1])
    })

    if (mode === 'mine') {
        const missingCount = MY_NUMBER_COUNT - myNumbers.length
        const isEmpty = myNumbers.length === 0

        return (
            <div className={NOTE_CLASS_NAME}>
                <p aria-live='polite' className='min-w-0'>
                    {missingCount > 0 ? (
                        `번호를 ${missingCount}개 더 칠하세요`
                    ) : (
                        <>
                            최근 {draws.length}회 가운데 5등 이상{' '}
                            <strong className='font-semibold'>{draws.filter((draw) => getPrizeRank(draw, myNumbers) !== null).length}번</strong>
                        </>
                    )}
                </p>
                <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    aria-disabled={isEmpty || undefined}
                    onClick={isEmpty ? undefined : onClear}
                    className='aria-disabled:pointer-events-none aria-disabled:opacity-40'>
                    지우기
                </Button>
            </div>
        )
    }

    const summary = focusedNumber === null ? null : summarizeNumber(draws, focusedNumber)

    return (
        <div className={NOTE_CLASS_NAME}>
            <p aria-live='polite' className='min-w-0'>
                {summary ? (
                    <>
                        <strong className='font-semibold'>{focusedNumber}번</strong> 최근 {draws.length}회 중 {summary.count}번
                        {summary.lastEpisode === null ? '' : `, 마지막은 제 ${summary.lastEpisode}회`}
                        <span className='block text-muted-foreground'>
                            {summary.count > 0
                                ? `함께 많이 나온 번호 ${summary.companions.join(', ')}`
                                : `최근 ${draws.length}회에는 나오지 않았습니다`}
                        </span>
                    </>
                ) : (
                    <span className='text-muted-foreground'>번호를 누르면 언제 나왔는지 표에서 이어집니다</span>
                )}
            </p>
            {summary ? (
                <Button ref={clearButtonRef} type='button' variant='outline' size='sm' onClick={onClear}>
                    해제
                </Button>
            ) : null}
        </div>
    )
}

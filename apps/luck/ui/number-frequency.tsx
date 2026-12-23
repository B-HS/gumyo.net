import type { FC } from 'react'
import { countNumberFrequency } from '@lib/number-frequency'
import type { LottoResult } from '@services/lotto-service'

const MAX_FILL_OPACITY = 0.45

type NumberFrequencyProps = { results: LottoResult[] }

export const NumberFrequency: FC<NumberFrequencyProps> = ({ results }) => {
    const frequencies = countNumberFrequency(results)
    const maxCount = Math.max(...frequencies.map(({ count }) => count), 1)

    return (
        <ol className='-me-px -mb-px grid flex-1 auto-rows-[minmax(2.25rem,1fr)] grid-cols-5'>
            {frequencies.map(({ number, count }) => (
                <li
                    key={number}
                    className='relative flex justify-between border-e border-b border-border px-2 py-1.5 font-mono text-2xs tabular-nums'>
                    <span aria-hidden className='absolute inset-0 bg-signal' style={{ opacity: (count / maxCount) * MAX_FILL_OPACITY }} />
                    <span className='relative font-medium'>{number}</span>
                    <span className={count === 0 ? 'relative text-muted-foreground' : 'relative'}>
                        {count}
                        <span className='sr-only'>회</span>
                    </span>
                </li>
            ))}
        </ol>
    )
}

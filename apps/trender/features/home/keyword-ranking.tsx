import type { FC } from 'react'

type KeywordRankingProps = { keywords: { keyword: string; count: number }[] }

export const KeywordRanking: FC<KeywordRankingProps> = ({ keywords }) => {
    const maxCount = Math.max(...keywords.map(({ count }) => count), 1)

    return (
        <ol className='py-2'>
            {keywords.map(({ keyword, count }, index) => (
                <li key={keyword} className='grid h-7 grid-cols-[1.25rem_7rem_minmax(0,1fr)_2rem] items-center gap-2 px-3 text-xs'>
                    <span className='font-mono text-2xs text-muted-foreground tabular-nums'>{index + 1}</span>
                    <span className='truncate'>{keyword}</span>
                    <span aria-hidden className='h-2 bg-foreground/75' style={{ width: `${(count / maxCount) * 100}%` }} />
                    <span className='text-end font-mono tabular-nums'>{count}</span>
                </li>
            ))}
        </ol>
    )
}

'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { type FC, useId } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { drawDiagram } from '@features/memo/code/draw-diagram'
import { useDebounce } from '@shared/hooks/use-debounce'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const DELAY_MS = 400
const DARK = 'dark'

/** The picture that a Mermaid code describes. The last good one stays while the code has a mistake. */
export const DiagramView: FC<{ code: string }> = ({ code }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { resolvedTheme } = useTheme()
    const drawnCode = useDebounce(code.trim(), DELAY_MS)
    const isDark = resolvedTheme === DARK
    const { data, error, isPending } = useQuery({
        queryKey: MEMO_QUERY_KEY.DIAGRAM(drawnCode, isDark),
        queryFn: () => drawDiagram(`diagram-${id.replaceAll(/\W/g, '')}`, drawnCode, isDark),
        enabled: drawnCode !== '',
        networkMode: 'always',
        placeholderData: (previous) => previous,
        staleTime: Infinity,
        retry: false,
    })

    if (drawnCode === '') return null

    return (
        <div data-slot='diagram-view' className='flex min-h-16 flex-col items-center justify-center gap-2 p-3'>
            {isPending ? <Spinner className='size-4 text-muted-foreground' /> : null}
            {data === undefined ? null : (
                <div
                    role='img'
                    aria-label={t('code.diagram')}
                    className='memo-diagram w-full overflow-x-auto [&>svg]:mx-auto'
                    dangerouslySetInnerHTML={{ __html: data }}
                />
            )}
            {error === null ? null : (
                <p role='alert' className='w-full text-xs leading-5 wrap-anywhere text-muted-foreground'>
                    {t('code.diagramFailed')}
                </p>
            )}
        </div>
    )
}

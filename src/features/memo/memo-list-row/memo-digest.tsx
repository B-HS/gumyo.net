'use client'

import { ListChecks, Paperclip } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

type Digest = NonNullable<MemoPage['digest']>

const COUNT_CLASS =
    'flex shrink-0 items-center gap-1 font-mono text-2xs leading-normal text-muted-foreground tabular-nums [&>svg]:block [&>svg]:size-3'
const PICTURE_PX = 72

/** How many tasks of a memo are done, and how many files it has. */
export const DigestCounts: FC<{ digest: Digest }> = ({ digest: { taskCount, doneCount, fileCount } }) => {
    const t = useTranslations('memo')
    return (
        <>
            {taskCount === 0 ? null : (
                <span className={COUNT_CLASS}>
                    <ListChecks aria-hidden='true' />
                    <span aria-hidden='true'>
                        {doneCount}/{taskCount}
                    </span>
                    <span className='sr-only'>{t('digest.tasks', { count: taskCount, done: doneCount })}</span>
                </span>
            )}
            {fileCount === 0 ? null : (
                <span className={COUNT_CLASS}>
                    <Paperclip aria-hidden='true' />
                    <span aria-hidden='true'>{fileCount}</span>
                    <span className='sr-only'>{t('digest.files', { count: fileCount })}</span>
                </span>
            )}
        </>
    )
}

/** The first picture of a memo. It is read when the row comes onto the screen. */
export const DigestPicture: FC<{ imageId: string }> = ({ imageId }) => {
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { info, thumbnail, url } = useMemoFile(imageId, hasBeenSeen)
    const source = thumbnail ?? (info?.kind === 'image' ? url : null)

    return (
        <span ref={ref} data-slot='memo-picture' className='block size-9 shrink-0 self-center overflow-hidden border border-border bg-muted/30'>
            {source === null ? null : (
                <Image src={source} alt='' width={PICTURE_PX} height={PICTURE_PX} unoptimized draggable={false} className='size-full object-cover' />
            )}
        </span>
    )
}

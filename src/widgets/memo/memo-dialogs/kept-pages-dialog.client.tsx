'use client'

import { useQuery } from '@tanstack/react-query'
import { FileText, Folder, Table2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { listChosenPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase } from '@entities/memo/page/page-tree'
import { useKeptPages } from '@features/memo/memo-store/use-kept-pages'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { formatFileSize } from '@shared/lib/format-file-size'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListRow } from '@shared/ui/list-row'
import { SectionBar } from '@shared/ui/section-bar'

type KeptPagesDialogProps = { onOpenChange: (isOpen: boolean) => void }

const LOOK_AGAIN_MS = 5000

const getFallbackIcon = (page: MemoPage) => {
    if (page.kind === 'page') return FileText
    return isDatabase(page) ? Table2 : Folder
}

/** What the user wants on this device, and how much of it is there. It only asks this device. */
export const KeptPagesDialog: FC<KeptPagesDialogProps> = ({ onOpenChange }) => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const { pages, connection } = useMemoState()
    const { keptIds, release } = useKeptPages()
    const getName = usePageName()
    const { data: bodies } = useQuery({
        queryKey: MEMO_QUERY_KEY.KEPT_BODIES,
        queryFn: () => store.measureBodies(),
        networkMode: 'always',
        staleTime: 0,
        refetchInterval: LOOK_AGAIN_MS,
    })

    const hereIds = new Set(bodies?.map(({ pageId }) => pageId))
    const kept = keptIds.flatMap((id) => pages.get(id) ?? [])
    /** A memo that nobody has written into has no text to keep. */
    const isHere = (page: MemoPage) => hereIds.has(page.id) || (page.documentRevision ?? 0) === 0

    const describe = (page: MemoPage) => {
        if (bodies === undefined) return ''
        if (page.kind === 'page') return t(isHere(page) ? 'keep.isHere' : 'keep.isWaiting')
        const inside = listChosenPages(pages, [page.id])
        return t('keep.countHere', { total: inside.length, count: inside.filter(isHere).length })
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='kept-pages-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('keep.title')}</DialogTitle>
                    <DialogDescription>{t('keep.description')}</DialogDescription>
                </DialogHeader>
                <div className='flex min-h-0 flex-col overflow-y-auto'>
                    <SectionBar title={t('keep.chosen')} headingTag='h3' count={kept.length === 0 ? undefined : kept.length} />
                    {kept.length === 0 ? (
                        <p className='border-b border-border px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{t('keep.chosenEmpty')}</p>
                    ) : (
                        <ul aria-label={t('keep.chosen')}>
                            {kept.map((page) => (
                                <ListRow
                                    key={page.id}
                                    title={getName(page)}
                                    description={describe(page)}
                                    leading={<PageIcon icon={page.icon} fallback={getFallbackIcon(page)} className='size-4 text-muted-foreground' />}
                                    action={
                                        <BarIconButton label={`${getName(page)}: ${t('keep.take')}`} onClick={() => release(page.id)}>
                                            <X aria-hidden='true' />
                                        </BarIconButton>
                                    }
                                />
                            ))}
                        </ul>
                    )}
                    <dl className='flex items-center justify-between gap-3 border-b border-border px-3.5 py-3 text-xs leading-normal'>
                        <dt className='text-muted-foreground'>{t('keep.stored')}</dt>
                        <dd className='tabular-nums'>
                            {bodies === undefined
                                ? null
                                : t('keep.storedValue', {
                                      count: bodies.length,
                                      size: formatFileSize(bodies.reduce((sum, { size }) => sum + size, 0)),
                                  })}
                        </dd>
                    </dl>
                    <p className='px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{t('keep.rule')}</p>
                </div>
                <DialogFooter>
                    <Button type='button' variant='outline' size='sm' disabled={connection !== 'online'} onClick={() => void store.sync()}>
                        {t('keep.sync')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

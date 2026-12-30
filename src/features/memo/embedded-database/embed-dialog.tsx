'use client'

import type { Editor } from '@tiptap/core'
import { Plus, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { isDatabase, isListed } from '@entities/memo/page/page-tree'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useEmbedDatabase } from '@features/memo/embedded-database/use-embed-database'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type EmbedDialogProps = { editor: Editor; pageId: string; onOpenChange: (isOpen: boolean) => void }

/** Asks which database to show in the text, or for the name of a new one. */
export const EmbedDialog: FC<EmbedDialogProps> = ({ editor, pageId, onOpenChange }) => {
    const [isNew, setIsNew] = useState(false)
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { embedSource, embedNew } = useEmbedDatabase(editor, pageId)
    const getSourceName = useSourceName()

    const found = [...pages.values()].filter((page) => isDatabase(page) && isListed(page)).flatMap(({ id }) => listSources(sources, id))

    const choose = async (source: MemoSource) => {
        setIsPending(true)
        const isDone = await embedSource(source)
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    /** The text has the focus once something is in it. */
    const keepFocus = (event: Event) => event.preventDefault()

    if (isNew)
        return (
            <NameDialog
                open
                title={t('database.create')}
                label={t('database.name')}
                maxLength={TITLE_MAX_LENGTH}
                submitLabel={t('createFolderSubmit')}
                cancelLabel={t('cancel')}
                onSubmit={embedNew}
                onOpenChange={onOpenChange}
                onCloseAutoFocus={keepFocus}
            />
        )

    return (
        <Dialog open onOpenChange={(isOpen) => !isPending && onOpenChange(isOpen)}>
            <DialogContent data-slot='embed-dialog' aria-busy={isPending} onCloseAutoFocus={keepFocus}>
                <DialogHeader>
                    <DialogTitle>{t('blockName.database')}</DialogTitle>
                    <DialogDescription>{t('database.embedDescription')}</DialogDescription>
                </DialogHeader>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    disabled={isPending}
                    onClick={() => setIsNew(true)}
                    className='h-10 shrink-0 justify-start border-b border-border px-4'>
                    <Plus aria-hidden='true' />
                    {t('database.create')}
                </Button>
                <ScrollFrame>
                    <ul aria-label={t('database.sources')}>
                        {found.map((source) => (
                            <li key={source.id} className='flex border-b border-border'>
                                <button
                                    type='button'
                                    disabled={isPending}
                                    onClick={() => void choose(source)}
                                    className='flex h-10 min-w-0 flex-1 items-center gap-2 px-4 text-start text-xs outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-40'>
                                    <Table2 aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                    <span className='min-w-0 truncate leading-normal'>{getSourceName(source)}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </ScrollFrame>
            </DialogContent>
        </Dialog>
    )
}

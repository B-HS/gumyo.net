'use client'

import { Database } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { canEdit } from '@entities/memo/access/page-rights'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, isListed } from '@entities/memo/page/page-tree'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ChoiceList } from '@shared/ui/choice-list'

type MoveSourceDialogProps = { source: MemoSource; name: string; database: MemoPage; onOpenChange: (isOpen: boolean) => void }

/** Takes a table with all its rows to another database of the same owner. */
export const MoveSourceDialog: FC<MoveSourceDialogProps> = ({ source, name, database, onOpenChange }) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { moveSource } = useStructureCommands()
    const getName = usePageName()

    const words = text.trim().toLowerCase()
    const found = [...pages.values()].filter(
        (page) =>
            isDatabase(page) &&
            isListed(page) &&
            page.id !== database.id &&
            page.share?.spaceId === database.share?.spaceId &&
            !page.isReadOnly &&
            canEdit(page) &&
            getName(page).toLowerCase().includes(words),
    )

    const choose = async (databaseId: string) => {
        setIsPending(true)
        const moved = await moveSource(source.id, databaseId)
        setIsPending(false)
        if (moved === null) return
        const target = pages.get(databaseId)
        toast.success(t('database.sourceMoved', { name, target: target === undefined ? '' : getName(target) }))
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={(isOpen) => !isPending && onOpenChange(isOpen)}>
            <DialogContent data-slot='move-source-dialog' aria-busy={isPending}>
                <DialogHeader>
                    <DialogTitle>{t('database.sourceMoveOf', { name })}</DialogTitle>
                    <DialogDescription>{t('database.sourceMoveDescription')}</DialogDescription>
                </DialogHeader>
                <ChoiceList
                    label={t('database.sourceMoveSearch')}
                    text={text}
                    onTextChange={setText}
                    choices={found.map((page) => ({
                        id: page.id,
                        title: getName(page),
                        detail: t('database.sourceCount', { count: listSources(sources, page.id).length }),
                        icon: <Database aria-hidden='true' />,
                    }))}
                    isLoading={false}
                    emptyText={t('database.sourceMoveNone')}
                    isDisabled={isPending}
                    onChoose={(id) => void choose(id)}
                />
            </DialogContent>
        </Dialog>
    )
}

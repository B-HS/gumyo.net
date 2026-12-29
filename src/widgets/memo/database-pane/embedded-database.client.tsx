'use client'

import { Maximize2, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { canEdit, hasRole } from '@entities/memo/access/page-rights'
import { listEmbeddedViews } from '@entities/memo/database/database-parts'
import type { EmbeddedDatabasePlace } from '@features/memo/embedded-database/embedded-database-context'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { PeopleProvider } from '@features/memo/people/people-context'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { useShownView } from '@widgets/memo/database-pane/use-shown-view'
import { ViewBody } from '@widgets/memo/database-pane/view-body'
import { ViewFoot } from '@widgets/memo/database-pane/view-foot'
import { ViewToolbar } from '@widgets/memo/database-pane/view-toolbar'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type EmbeddedDatabaseProps = EmbeddedDatabasePlace & { onDialogOpen: (dialog: MemoDialog) => void }

/** The views of a database in the text of a memo. They are its own, so what is chosen here does not change the database. */
export const EmbeddedDatabase: FC<EmbeddedDatabaseProps> = ({ pageId, blockId, database, isEditable, fallback, onDialogOpen }) => {
    const [viewId, setViewId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { sources, views: allViews } = useMemoState()
    const getName = usePageName()

    const views = listEmbeddedViews(allViews, sources, pageId, blockId)
    const view = views.find(({ id }) => id === viewId) ?? views[0]
    const databaseId = sources.get(view?.sourceId ?? '')?.databaseId ?? database.id
    const state = useShownView({
        view,
        isLocked: !isEditable || database.isReadOnly || !canEdit(database),
        isReadOnly: !hasRole(database, 'content_editor'),
        rowId: null,
        getRowHref: (id) => createDatabaseHref(databaseId, null, id),
        onRowLeave: () => undefined,
    })

    if (view === undefined) return fallback
    const name = getName(database)

    return (
        <PeopleProvider page={database}>
            <section
                aria-label={name}
                data-slot='embedded-database'
                className='memo-apart flex min-w-0 flex-1 flex-col border border-border bg-background text-sm leading-normal whitespace-normal'>
                <header className='flex h-9 shrink-0 items-stretch bg-card'>
                    <MemoLink
                        href={createDatabaseHref(databaseId)}
                        className='flex min-w-0 flex-1 items-center gap-2 px-3 text-xs outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <Table2 aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                        <span className='min-w-0 truncate leading-normal font-semibold'>{name}</span>
                    </MemoLink>
                    <BarIconButton line='none' label={t('database.openWhole')} href={createDatabaseHref(databaseId)} linkComponent={MemoLink}>
                        <Maximize2 aria-hidden='true' />
                    </BarIconButton>
                </header>
                <ViewToolbar state={state} views={views} onViewSelect={setViewId} onDialogOpen={onDialogOpen} />
                <div className='-mb-px flex max-h-112 min-h-0 flex-col'>
                    <ViewBody state={state} onDialogOpen={onDialogOpen} className='min-h-0' />
                </div>
                <ViewFoot state={state} placement='section' onDialogOpen={onDialogOpen} />
            </section>
        </PeopleProvider>
    )
}

'use client'

import type { FC } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import type { JapaneseResumeSummary } from '@entities/japanese-resume/japanese-resume.schema'
import { SidebarFold } from '@features/app-shell/sidebar-fold'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { DOCUMENT_FILTERS, type DocumentFilter } from '@features/rirekisyo/document-list/document-filter'
import { DocumentRow } from '@features/rirekisyo/document-list/document-row'
import { isNavItemActive } from '@shared/lib/nav-active'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { LoadError } from '@shared/ui/load-error'

type DocumentListProps = {
    filter: DocumentFilter
    /** Stays `undefined` until the list has been read. */
    documents: JapaneseResumeSummary[] | undefined
    hasFailed: boolean
    isRetrying: boolean
    activePath: string
    onFilterChange: (filter: DocumentFilter) => void
    onRetry: () => Promise<unknown>
    onDelete: (id: number) => void
}

const { documents: listLabel, filterLabel, all, types, empty } = RIREKISYO_MESSAGES.shell
const { loading, loadFailed, retry } = RIREKISYO_MESSAGES.common
const FILTER_LABEL = { all, ...types } as const satisfies Record<DocumentFilter, string>

export const DocumentList: FC<DocumentListProps> = ({ filter, documents, hasFailed, isRetrying, activePath, onFilterChange, onRetry, onDelete }) => {
    const { isCollapsed } = useAppSidebar()

    const handleFilterChange = (value: string) => {
        const nextFilter = DOCUMENT_FILTERS.find((name) => name === value)
        if (nextFilter) onFilterChange(nextFilter)
    }

    const rows = (
        <ul aria-label={listLabel} className='flex flex-col'>
            {documents?.map((document) => (
                <DocumentRow
                    key={document.id}
                    document={document}
                    isActive={isNavItemActive(activePath, { href: `/resume/${document.id}`, shouldMatchPrefix: true })}
                    onDelete={() => onDelete(document.id)}
                />
            ))}
        </ul>
    )

    return (
        <Tabs asChild value={filter} onValueChange={handleFilterChange}>
            <nav aria-label={listLabel}>
                <SidebarFold isFolded={isCollapsed}>
                    <TabsList variant='fitted' aria-label={filterLabel} className='shrink-0 border-sidebar-border'>
                        {DOCUMENT_FILTERS.map((value) => (
                            <TabsTrigger key={value} value={value} className='border-sidebar-border px-2'>
                                {FILTER_LABEL[value]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </SidebarFold>
                <TabsContent value={filter} tabIndex={-1}>
                    {!isCollapsed && documents === undefined && !hasFailed ? (
                        <p role='status' className='px-3 py-2.5 text-xs text-muted-foreground'>
                            {loading}
                        </p>
                    ) : null}
                    {!isCollapsed && documents === undefined && hasFailed ? (
                        <LoadError title={loadFailed} retryLabel={retry} isRetrying={isRetrying} onRetry={onRetry} />
                    ) : null}
                    {!isCollapsed && documents?.length === 0 ? <p className='px-3 py-2.5 text-xs text-muted-foreground'>{empty}</p> : null}
                    {documents !== undefined && documents.length > 0 ? rows : null}
                </TabsContent>
            </nav>
        </Tabs>
    )
}

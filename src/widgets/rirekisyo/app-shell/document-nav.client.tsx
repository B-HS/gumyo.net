'use client'

import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { type FC, useState } from 'react'
import { japaneseResumeListQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { useDeleteDocument } from '@entities/rirekisyo/document/document.query'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import type { DocumentFilter } from '@features/rirekisyo/document-list/document-filter'
import { DocumentList } from '@features/rirekisyo/document-list/document-list'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { isNavItemActive } from '@shared/lib/nav-active'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { requestLeave } from '@shared/ui/request-leave'

type DocumentNavProps = { filter: DocumentFilter; onFilterChange: (filter: DocumentFilter) => void }

const HOME_PATH = '/'
const { title, description, cancel, confirm } = RIREKISYO_MESSAGES.shell.deletion

/** Deleting a document opens the home page. Unsaved input of another document is asked about first. */
export const DocumentNav: FC<DocumentNavProps> = ({ filter, onFilterChange }) => {
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const router = useRouter()
    const pathname = useSitePathname()
    const { closeMobile } = useAppSidebar()
    const { data, isError, isFetching, refetch } = useQuery(japaneseResumeListQueryOptions(filter === 'all' ? undefined : filter))

    const handleDeleted = (id: number) => {
        const goHome = () => router.push(HOME_PATH)
        closeMobile()
        if (isNavItemActive(pathname, { href: `/resume/${id}`, shouldMatchPrefix: true })) goHome()
        else requestLeave(goHome)
    }

    const { mutate } = useDeleteDocument({ onDeleted: handleDeleted })

    const handleConfirm = () => {
        if (deletingId !== null) mutate(deletingId)
    }

    return (
        <>
            <DocumentList
                filter={filter}
                documents={data}
                hasFailed={isError}
                isRetrying={isFetching}
                activePath={pathname}
                onFilterChange={onFilterChange}
                onRetry={() => refetch()}
                onDelete={setDeletingId}
            />
            <ConfirmDialog
                open={deletingId !== null}
                onOpenChange={() => setDeletingId(null)}
                title={title}
                description={description}
                cancelLabel={cancel}
                confirmLabel={confirm}
                onConfirm={handleConfirm}
            />
        </>
    )
}

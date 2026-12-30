'use client'

import { useQueryClient } from '@tanstack/react-query'
import { FileUser } from 'lucide-react'
import { type FC, useState } from 'react'
import type { z } from 'zod'
import { resumeListQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import type { AnyResumeSummary } from '@entities/gumyo/resume-document/resume-document.schema'
import { RESUME_TYPES } from '@entities/japanese-resume/own-resume.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { ROW_ICON_COLUMN_CLASS_NAME } from '@features/gumyo/resource-table/row-icon-column.constant'
import { RowRemoveButton } from '@features/gumyo/resource-table/row-remove-button'
import { useRowFocusReturn } from '@features/gumyo/resource-table/use-row-focus-return'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { RESUME_VISIBILITY_LABEL } from '@features/gumyo/resume-label/resume-visibility-label.constant'
import { createResumeTitleColumn, RESUME_COLUMN } from '@features/gumyo/resume-table/resume-columns'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useConsoleList } from '@shared/gumyo/hooks/use-console-list'
import { createDetailHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { AdminResumeDeleteDialog } from '@widgets/gumyo/resume-list/admin-resume-delete-dialog.client'
import type { adminResumeListSchema } from '@widgets/gumyo/resume-list/resume-list-query'
import { ResumeVisibilitySwitch } from '@widgets/gumyo/resume-list/resume-visibility-switch.client'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AdminResumeListProps = {
    query: z.output<typeof adminResumeListSchema>
    /** Whether the viewer has `resume:write`. */
    canWrite: boolean
    /** Whether the viewer has `resume:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/resumes'
const TYPE_OPTIONS = RESUME_TYPES.map((type) => ({ value: type, label: RESUME_TYPE_LABEL[type] }))
const VISIBILITY_OPTIONS = [
    { value: 'true', label: RESUME_VISIBILITY_LABEL.PUBLIC },
    { value: 'false', label: RESUME_VISIBILITY_LABEL.PRIVATE },
]

const getConditions = ({ type, isPublic }: AdminResumeListProps['query']): readonly ListCondition[] => [
    ...(type ? [{ name: '종류', value: RESUME_TYPE_LABEL[type], params: ['type'] }] : []),
    ...(isPublic === undefined
        ? []
        : [{ name: '공개', value: isPublic ? RESUME_VISIBILITY_LABEL.PUBLIC : RESUME_VISIBILITY_LABEL.PRIVATE, params: ['isPublic'] }]),
]

export const AdminResumeList: FC<AdminResumeListProps> = ({ query, canWrite, canDelete, canListUsers, canOpenUsers }) => {
    const [deleteTarget, setDeleteTarget] = useState<AnyResumeSummary | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { contentRef, returnFocusToRow } = useRowFocusReturn()
    const queryClient = useQueryClient()
    const address = { pathname: PATHNAME, query }
    const { firstRow, footer, table } = useConsoleList(resumeListQueryOptions('all', query), address)
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: firstRow?.userEmail,
    })

    const listSearch = createListSearch(query)

    const handleAskDelete = (resume: AnyResumeSummary) => {
        setDeleteTarget(resume)
        setIsDeleteOpen(true)
    }

    const handleDeleted = () => {
        void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL })
    }

    const handleDeleteCloseFocus = (event: Event) => returnFocusToRow(event, deleteTarget?.id)

    const visibilityColumn: ResourceTableColumn<AnyResumeSummary> = canWrite
        ? { ...RESUME_COLUMN.visibility, render: (resume) => <ResumeVisibilitySwitch resume={resume} /> }
        : RESUME_COLUMN.visibility
    const deleteColumn: ResourceTableColumn<AnyResumeSummary> = {
        key: 'delete',
        label: '삭제',
        isPriority: true,
        className: ROW_ICON_COLUMN_CLASS_NAME,
        render: (resume) => <RowRemoveButton label={`${resume.title} 삭제`} rowId={resume.id} onClick={() => handleAskDelete(resume)} />,
    }
    const columns: readonly ResourceTableColumn<AnyResumeSummary>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        createResumeTitleColumn(({ id }) => createDetailHref(`${PATHNAME}/${id}`, listSearch)),
        RESUME_COLUMN.type,
        visibilityColumn,
        RESUME_COLUMN.shownOnSite,
        RESUME_COLUMN.createdAt,
        RESUME_COLUMN.updatedAt,
        ...(canDelete ? [deleteColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='이력서'
                scrollKey={listSearch}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='이력서'
                        search={{ label: '제목', placeholder: '제목' }}
                        conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                        <ListSelect {...address} label='종류' param='type' allLabel='전체 종류' options={TYPE_OPTIONS} />
                        <ListToggleGroup {...address} label='공개 여부' param='isPublic' allLabel='전체' options={VISIBILITY_OPTIONS} />
                        <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...footer} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...table}
                        label='이력서 목록'
                        columns={columns}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ title }) => title}
                        empty={{ title: '이력서가 없습니다', icon: <FileUser /> }}
                    />
                </div>
            </ConsolePage>
            <AdminResumeDeleteDialog
                resume={deleteTarget}
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                onDeleted={handleDeleted}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}

'use client'

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileUser, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { RESUME_TYPES } from '@entities/gumyo/resume-document/resume-content.schema'
import { deleteAnyResumeAction } from '@entities/gumyo/resume-document/resume-document.action'
import { resumeListQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { type AnyResumeSummary, RESUME_ERROR_CODE } from '@entities/gumyo/resume-document/resume-document.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { RESUME_VISIBILITY_LABEL } from '@features/gumyo/resume-label/resume-visibility-label.constant'
import { createResumeTitleColumn, RESUME_COLUMN } from '@features/gumyo/resume-table/resume-columns'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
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
const DELETE_ERROR_MESSAGE = { [RESUME_ERROR_CODE.SHOWN_ON_SITE]: '그 사이에 사이트에 표시되었습니다. 다시 확인하세요.' }

const isShownOnSiteError = (error: unknown) => isApiError(error) && error.code === RESUME_ERROR_CODE.SHOWN_ON_SITE

const getConditions = ({ type, isPublic }: AdminResumeListProps['query']): readonly ListCondition[] => [
    ...(type ? [{ name: '종류', value: RESUME_TYPE_LABEL[type], params: ['type'] }] : []),
    ...(isPublic === undefined
        ? []
        : [{ name: '공개', value: isPublic ? RESUME_VISIBILITY_LABEL.PUBLIC : RESUME_VISIBILITY_LABEL.PRIVATE, params: ['isPublic'] }]),
]

export const AdminResumeList: FC<AdminResumeListProps> = ({ query, canWrite, canDelete, canListUsers, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [deleteTarget, setDeleteTarget] = useState<AnyResumeSummary | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const queryClient = useQueryClient()
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...resumeListQueryOptions('all', query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })
    const { mutateAsync: remove } = useConsoleMutation({
        mutationFn: async ({ id, type, isShownOnSite }: AnyResumeSummary) =>
            unwrapActionResult(await runServerAction(() => deleteAnyResumeAction(id, type, isShownOnSite))),
        invalidate: [CONSOLE_QUERY_KEY.RESUMES.ALL],
        successMessage: '이력서를 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '이력서를 삭제하지 못했습니다.', DELETE_ERROR_MESSAGE),
    })

    const address = { pathname: PATHNAME, query }
    const listSearch = createListSearch(query)

    const handleAskDelete = (resume: AnyResumeSummary) => {
        setDeleteTarget(resume)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        try {
            await remove(deleteTarget)
            return true
        } catch (error) {
            if (isShownOnSiteError(error)) {
                setDeleteTarget({ ...deleteTarget, isShownOnSite: true })
                void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL })
            }
            return isMissing(error)
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-resume-delete='${deleteTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const visibilityColumn: ResourceTableColumn<AnyResumeSummary> = canWrite
        ? { ...RESUME_COLUMN.visibility, render: (resume) => <ResumeVisibilitySwitch resume={resume} /> }
        : RESUME_COLUMN.visibility
    const deleteColumn: ResourceTableColumn<AnyResumeSummary> = {
        key: 'delete',
        label: '삭제',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (resume) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${resume.title} 삭제`}
                data-resume-delete={resume.id}
                onClick={() => handleAskDelete(resume)}
                className='w-10 text-muted-foreground hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </Button>
        ),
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
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='이력서 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ title }) => title}
                        empty={{ title: '이력서가 없습니다', icon: <FileUser /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${deleteTarget?.title ?? ''}' 이력서를 삭제할까요?`}
                description={
                    deleteTarget?.isShownOnSite
                        ? '사이트에 표시 중인 이력서입니다. 지우면 이력서 사이트의 내용이 바뀝니다. 되돌릴 수 없습니다.'
                        : `${deleteTarget?.userEmail ?? '사용자'}의 이력서입니다. 내용이 사라지고 되돌릴 수 없습니다.`
                }
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}

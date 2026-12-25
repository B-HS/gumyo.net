'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Paperclip, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { mailUploadListQueryOptions, mailUploadSummaryQueryOptions, useDeleteMailUpload } from '@entities/gumyo/mail-upload/mail-upload.query'
import type { MailUpload } from '@entities/gumyo/mail-upload/mail-upload.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import {
    MAIL_UPLOAD_LIST_PATH,
    MAIL_UPLOAD_OLD_DAYS,
    MAIL_UPLOAD_SEARCH_MAX_LENGTH,
    type mailUploadListSchema,
} from '@widgets/gumyo/mail-upload-list/mail-upload-list-query'

type MailUploadListProps = {
    query: z.output<typeof mailUploadListSchema>
    /** Whether the viewer has `mail:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const DEFAULT_SORT = { key: 'createdAt', order: 'desc' } as const
const OLD_LABEL = `${MAIL_UPLOAD_OLD_DAYS}일 지난 것`
const AGE_OPTIONS = [{ value: MAIL_UPLOAD_OLD_DAYS, label: OLD_LABEL }]

const getConditions = ({ olderThanDays }: MailUploadListProps['query']): readonly ListCondition[] =>
    olderThanDays ? [{ name: '올린 시각', value: OLD_LABEL, params: ['olderThanDays'] }] : []

const createDeleteDescription = ({ userEmail, sizeBytes }: MailUpload) =>
    `${userEmail} 님이 올린 파일이고 크기는 ${formatFileSize(sizeBytes)}입니다. 작성 중인 메일의 첨부가 빠질 수 있습니다. 되돌릴 수 없습니다.`

export const MailUploadList: FC<MailUploadListProps> = ({ query, canDelete, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [deleteTarget, setDeleteTarget] = useState<MailUpload | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...mailUploadListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const { data: summary } = useQuery(mailUploadSummaryQueryOptions(query))
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(MAIL_UPLOAD_LIST_PATH, query, { page }),
    })
    const { mutateAsync: remove } = useDeleteMailUpload()

    const address = { pathname: MAIL_UPLOAD_LIST_PATH, query }

    const handleAskDelete = (upload: MailUpload) => {
        setDeleteTarget(upload)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        try {
            await remove(deleteTarget.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-mail-upload-delete='${deleteTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const deleteColumn: ResourceTableColumn<MailUpload> = {
        key: 'delete',
        label: '삭제',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (upload) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${upload.filename} 삭제`}
                data-mail-upload-delete={upload.id}
                onClick={() => handleAskDelete(upload)}
                className='w-10 text-muted-foreground hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </Button>
        ),
    }
    const columns: readonly ResourceTableColumn<MailUpload>[] = [
        {
            key: 'filename',
            label: '파일 이름',
            isPriority: true,
            render: ({ filename }) => (
                <span title={filename} className='block max-w-36 truncate leading-normal font-medium md:max-w-96'>
                    {filename}
                </span>
            ),
        },
        {
            key: 'size',
            label: '크기',
            sortKey: 'size',
            firstOrder: 'desc',
            align: 'end',
            isPriority: true,
            className: 'font-mono text-2xs whitespace-nowrap tabular-nums',
            render: ({ sizeBytes }) => formatFileSize(sizeBytes),
        },
        {
            key: 'user',
            label: '올린 사람',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'createdAt',
            label: '올린 시각',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} />,
        },
        ...(canDelete ? [deleteColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='첨부'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='첨부'
                        search={{ label: '파일 이름', placeholder: '파일 이름', maxLength: MAIL_UPLOAD_SEARCH_MAX_LENGTH }}
                        conditions={getConditions(query)}>
                        <ListToggleGroup {...address} label='올린 시각' param='olderThanDays' allLabel='전체' options={AGE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={
                    <ListFooter
                        {...address}
                        pagination={data?.pagination}
                        hasFailed={isError}
                        note={summary ? `합계 ${formatFileSize(summary.totalBytes)}` : undefined}
                    />
                }>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='첨부 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ filename }) => filename}
                        defaultSort={DEFAULT_SORT}
                        empty={{ title: '올린 첨부가 없습니다', icon: <Paperclip /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${deleteTarget?.filename ?? ''}' 첨부를 삭제할까요?`}
                description={deleteTarget ? createDeleteDescription(deleteTarget) : ''}
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}

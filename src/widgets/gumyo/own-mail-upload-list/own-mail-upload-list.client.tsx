'use client'

import { Paperclip } from 'lucide-react'
import type { FC } from 'react'
import type { z } from 'zod'
import { ownMailUploadListQueryOptions } from '@entities/gumyo/mail-upload/mail-upload.query'
import type { OwnMailUpload } from '@entities/gumyo/mail-upload/mail-upload.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useConsoleList } from '@shared/gumyo/hooks/use-console-list'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import type { ownMailUploadListSchema } from '@widgets/gumyo/own-mail-upload-list/own-mail-upload-list-query'

type OwnMailUploadListProps = { query: z.output<typeof ownMailUploadListSchema> }

const PATHNAME = '/manage/mail/uploads'
const TITLE = '올린 첨부'

const COLUMNS: readonly ResourceTableColumn<OwnMailUpload>[] = [
    {
        key: 'filename',
        label: '파일 이름',
        isPriority: true,
        render: ({ filename, url }) => (
            <ExternalAnchor
                href={url}
                title={filename}
                newTabHint='(새 탭에서 열림)'
                className='inline-flex max-w-48 items-center gap-1.5 align-middle font-medium hover:underline md:max-w-96 [&>svg]:size-3 [&>svg]:shrink-0'>
                <span className='truncate leading-normal'>{filename}</span>
            </ExternalAnchor>
        ),
    },
    {
        key: 'size',
        label: '크기',
        align: 'end',
        isPriority: true,
        className: 'font-mono text-2xs whitespace-nowrap tabular-nums',
        render: ({ sizeBytes }) => formatFileSize(sizeBytes),
    },
    { key: 'use', label: '쓰임', render: ({ isInline }) => (isInline ? '본문 그림' : '첨부') },
    { key: 'mimeType', label: '형식', className: 'font-mono text-2xs', render: ({ mimeType }) => mimeType },
    { key: 'createdAt', label: '올린 시각', render: ({ createdAt }) => <Timestamp value={createdAt} /> },
]

/** Files that the viewer uploaded while writing a mail. */
export const OwnMailUploadList: FC<OwnMailUploadListProps> = ({ query }) => {
    const address = { pathname: PATHNAME, query }
    const { footer, table } = useConsoleList(ownMailUploadListQueryOptions(query), address)

    return (
        <ConsolePage title={TITLE} scrollKey={createListSearch(query)} bottom={<ListFooter {...footer} />}>
            <ResourceTable
                {...table}
                label='올린 첨부 목록'
                columns={COLUMNS}
                getRowId={({ id }) => id.toString()}
                getRowName={({ filename }) => filename}
                empty={{ title: '올린 첨부가 없습니다', icon: <Paperclip /> }}
            />
        </ConsolePage>
    )
}

'use client'

import { ImageIcon, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { ImageTile } from '@features/image-tile/image-tile'
import type { ListAddress } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { Timestamp } from '@shared/ui/timestamp'
import type { ImageItemHandlers, ImageListItem } from '@widgets/gumyo/image-list/image-list.type'
import { getFormatText, getResolutionText, getUsageText } from '@widgets/gumyo/image-list/image-text'

type ImageTableProps = ListAddress & ImageItemHandlers & { images: readonly ImageListItem[]; canOpenUsers: boolean }

const NUMBER_CLASS_NAME = 'font-mono text-2xs whitespace-nowrap tabular-nums'

export const ImageTable: FC<ImageTableProps> = ({ pathname, query, images, canOpenUsers, onOpen, onQuickView, onDelete }) => {
    const router = useRouter()

    const deleteColumns: readonly ResourceTableColumn<ImageListItem>[] = onDelete
        ? [
              {
                  key: 'delete',
                  label: '삭제',
                  isPriority: true,
                  className: 'w-10 px-0! text-center',
                  render: (image) => (
                      <Button
                          variant='ghost'
                          size='bar-icon'
                          aria-label={`${image.name} 삭제`}
                          data-image-actions={image.id}
                          onClick={() => onDelete(image)}
                          className='w-10 text-muted-foreground hover:text-destructive'>
                          <Trash2 aria-hidden='true' />
                      </Button>
                  ),
              },
          ]
        : []
    const columns: readonly ResourceTableColumn<ImageListItem>[] = [
        {
            key: 'image',
            label: '그림',
            isPriority: true,
            className: 'w-10 py-0! pe-0!',
            render: (image) => (
                <ImageTile
                    label={`${image.name} 크게 보기`}
                    source={image.thumbnail}
                    fallbackLabel=''
                    onClick={() => onOpen(image)}
                    className='size-7'
                />
            ),
        },
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: ({ name, r2Key }) => (
                <span title={r2Key} className='block max-w-28 truncate font-mono text-2xs leading-normal md:max-w-72'>
                    {name}
                </span>
            ),
        },
        { key: 'resolution', label: '해상도', align: 'end', className: NUMBER_CLASS_NAME, render: (image) => getResolutionText(image) },
        { key: 'size', label: '크기', align: 'end', className: NUMBER_CLASS_NAME, render: ({ sizeBytes }) => formatFileSize(sizeBytes) },
        { key: 'format', label: '형식', className: 'font-mono text-2xs', render: ({ mimeType }) => getFormatText(mimeType) },
        { key: 'usage', label: '쓰임', className: 'whitespace-nowrap', render: (image) => getUsageText(image) },
        {
            key: 'uploader',
            label: '올린 사람',
            render: ({ uploadedBy }) =>
                uploadedBy ? <UserCell userId={uploadedBy.id} email={uploadedBy.email} canOpenUsers={canOpenUsers} /> : null,
        },
        { key: 'createdAt', label: '올린 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        ...deleteColumns,
    ]

    return (
        <ResourceTable
            pathname={pathname}
            query={query}
            label='이미지 목록'
            columns={columns}
            rows={images}
            getRowId={({ id }) => id}
            getRowName={({ name }) => name}
            empty={{ title: '이미지가 없습니다', icon: <ImageIcon /> }}
            onRetry={() => router.refresh()}
            onQuickView={onQuickView}
        />
    )
}

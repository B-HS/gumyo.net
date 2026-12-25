import type { FC } from 'react'
import { getItemId } from '@entities/drive/drive.util'
import { FileListHead } from '@features/storage/file-list/file-list-head'
import { FileListRow } from '@features/storage/file-list/file-list-row'
import type { ItemViewProps } from '@features/storage/item-view/item-view.type'
import { RowList } from '@shared/ui/row-list'

export type FileListProps = ItemViewProps

export const FileList: FC<FileListProps> = ({ items, ...itemProps }) => (
    <div className='flex flex-col bg-card'>
        <FileListHead />
        <RowList hasClosingLine={false}>
            {items.map((item) => (
                <FileListRow key={getItemId(item)} item={item} {...itemProps} />
            ))}
        </RowList>
    </div>
)

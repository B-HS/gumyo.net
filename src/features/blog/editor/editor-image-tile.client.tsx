'use client'

import { Copy, FileInput, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { toast } from 'sonner'
import type { BlogImage } from '@entities/blog-image/blog-image.schema'
import { EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import { escapeMarkdownLabel } from '@features/blog/markdown-editor/escape-markdown-label'
import { ImageTile } from '@features/image-tile/image-tile'
import { copyText } from '@shared/lib/copy-text'
import { getImageSource } from '@shared/lib/image/get-image-source'
import { ActionMenu } from '@shared/ui/action-menu'

type EditorImageTileProps = {
    image: BlogImage
    onInsert: (markdown: string) => void
    onRequestDelete: () => void
}

const FILE_EXTENSION_PATTERN = /\.[^.]+$/
const TILE_IMAGE_SIZES = '(min-width: 640px) 96px, 33vw'

export const EditorImageTile: FC<EditorImageTileProps> = ({ image, onInsert, onRequestDelete }) => {
    const imageName = (image.r2Key.split('/').at(-1) ?? image.r2Key).replace(FILE_EXTENSION_PATTERN, '')
    const markdown = `![${escapeMarkdownLabel(imageName)}](${image.url})`

    const handleInsert = () => {
        onInsert(markdown)
        toast.success(EDITOR_TOAST.IMAGE_PLACED)
    }

    const handleCopy = () => {
        void copyText(markdown, { success: EDITOR_TOAST.IMAGE_MARKDOWN_COPIED, error: EDITOR_TOAST.IMAGE_COPY_FAILED })
    }

    return (
        <ActionMenu
            align='start'
            contentClassName='max-w-64'
            label={<span className='block truncate font-mono leading-normal normal-case'>{imageName}</span>}
            trigger={
                <ImageTile
                    label={`${imageName} 이미지 메뉴`}
                    source={getImageSource(image.url, { sizes: TILE_IMAGE_SIZES })}
                    fallbackLabel='불러오지 못함'
                />
            }
            items={[
                { key: 'insert', label: '본문에 넣기', icon: <FileInput />, onSelect: handleInsert },
                { key: 'copy', label: '마크다운 복사', icon: <Copy />, onSelect: handleCopy },
                { key: 'delete', label: '삭제', icon: <Trash2 />, isDestructive: true, onSelect: onRequestDelete },
            ]}
        />
    )
}

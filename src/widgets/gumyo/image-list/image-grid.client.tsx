'use client'

import { Copy, Ellipsis, PanelRight, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ImageTile } from '@features/image-tile/image-tile'
import { copyText } from '@shared/lib/copy-text'
import { ActionMenu } from '@shared/ui/action-menu'
import { LineGrid } from '@shared/ui/line-grid'
import { IMAGE_COPY_MESSAGES } from '@widgets/gumyo/image-list/image-copy.constant'
import type { ImageItemHandlers, ImageListItem } from '@widgets/gumyo/image-list/image-list.type'
import { getUsageText } from '@widgets/gumyo/image-list/image-text'

type ImageGridProps = ImageItemHandlers & { images: readonly ImageListItem[] }

export const ImageGrid: FC<ImageGridProps> = ({ images, onOpen, onQuickView, onDelete }) => (
    <LineGrid aria-label='이미지 목록' frameClassName='shrink-0 border-b border-border' className='grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]'>
        {images.map((image) => (
            <li key={image.id} className='flex min-w-0 flex-col bg-card'>
                <ImageTile label={`${image.name} 크게 보기`} source={image.thumbnail} fallbackLabel='불러오지 못함' onClick={() => onOpen(image)} />
                <div className='flex h-10 min-w-0 items-stretch border-t border-border'>
                    <div className='flex min-w-0 flex-1 flex-col justify-center ps-2.5'>
                        <span title={image.r2Key} className='truncate font-mono text-2xs leading-4'>
                            {image.name}
                        </span>
                        <span className='truncate text-2xs leading-4 text-muted-foreground'>{getUsageText(image)}</span>
                    </div>
                    <ActionMenu
                        trigger={
                            <Button
                                variant='ghost'
                                size='bar-icon'
                                aria-label={`${image.name} 메뉴`}
                                data-image-actions={image.id}
                                className='w-10 shrink-0 text-muted-foreground hover:text-foreground'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={[
                            { key: 'quick-view', label: '빠른 보기', icon: <PanelRight />, onSelect: () => onQuickView(image) },
                            { key: 'copy', label: '주소 복사', icon: <Copy />, onSelect: () => void copyText(image.url, IMAGE_COPY_MESSAGES) },
                            ...(onDelete
                                ? [{ key: 'delete', label: '삭제', icon: <Trash2 />, isDestructive: true, onSelect: () => onDelete(image) }]
                                : []),
                        ]}
                    />
                </div>
            </li>
        ))}
    </LineGrid>
)

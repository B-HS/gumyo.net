'use client'

import { ImageIcon } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Spinner } from '@sharpening/core/components/spinner'
import type { BlogImage } from '@entities/blog-image/blog-image.schema'
import type { ImageDeleteOutcome, ImageListState, UploadingImage } from '@features/blog/editor/editor.type'
import { EditorImageTile } from '@features/blog/editor/editor-image-tile.client'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'

export type ImageLibraryGridProps = {
    images: readonly BlogImage[]
    uploadingImages: readonly UploadingImage[]
    state: ImageListState
    onRetry: () => void
    onInsert: (markdown: string) => void
    onDelete: (imageId: string, options: { force: boolean }) => Promise<ImageDeleteOutcome>
}

const SKELETON_TILE_COUNT = 8
const MATRIX_CLASS_NAME = 'grid grid-cols-3 gap-2 p-3.5 sm:grid-cols-[repeat(auto-fill,minmax(4rem,1fr))]'
const CELL_CLASS_NAME = 'aspect-square overflow-hidden border border-border'
const DELETE_TEXT = {
    unused: {
        title: '이미지 삭제',
        description: '이 이미지를 삭제할까요? 본문에 넣은 마크다운은 남지만 이미지는 더 이상 보이지 않습니다.',
        confirmLabel: '삭제',
    },
    inUse: {
        title: '사용 중인 이미지 삭제',
        description: '저장된 글이나 로그에서 이 이미지를 쓰고 있습니다. 그래도 삭제하면 그곳에서 이미지가 보이지 않습니다.',
        confirmLabel: '그래도 삭제',
    },
} as const

export const ImageLibraryGrid: FC<ImageLibraryGridProps> = ({ images, uploadingImages, state, onRetry, onInsert, onDelete }) => {
    const rootRef = useRef<HTMLDivElement>(null)
    const [deletingImageId, setDeletingImageId] = useState<string | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [isInUse, setIsInUse] = useState(false)

    const isEmpty = images.length === 0 && uploadingImages.length === 0
    const deleteText = DELETE_TEXT[isInUse ? 'inUse' : 'unused']

    const requestDelete = (imageId: string) => {
        setDeletingImageId(imageId)
        setIsInUse(false)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deletingImageId === null) return true
        if ((await onDelete(deletingImageId, { force: isInUse })) !== 'inUse') return true

        setIsInUse(true)
        return false
    }

    return (
        <div ref={rootRef} tabIndex={-1} data-slot='image-library-grid' data-state={state} className='flex min-w-0 flex-1 flex-col outline-none'>
            {state === 'loading' ? (
                <LoadingRegion label='이미지 목록을 불러오는 중' className={MATRIX_CLASS_NAME}>
                    {Array.from({ length: SKELETON_TILE_COUNT }, (_, index) => (
                        <div key={index} className={CELL_CLASS_NAME}>
                            <Skeleton className='size-full' />
                        </div>
                    ))}
                </LoadingRegion>
            ) : null}
            {state === 'error' ? (
                <LoadError
                    title='이미지 목록을 불러오지 못했습니다'
                    description='올린 이미지는 그대로 있습니다. 다시 불러와 주세요.'
                    retryLabel='다시 시도'
                    nextFocusRef={rootRef}
                    onRetry={onRetry}
                />
            ) : null}
            {state === 'ready' && isEmpty ? (
                <EmptyState
                    size='section'
                    title='올린 이미지가 없습니다'
                    description='이미지 올리기로 파일을 고르면 여기에 모입니다.'
                    icon={<ImageIcon />}
                    className='flex-1'
                />
            ) : null}
            {state === 'ready' && !isEmpty ? (
                <ul aria-label='올린 이미지' className={MATRIX_CLASS_NAME}>
                    {uploadingImages.map(({ id, name }) => (
                        <li key={id} className={CELL_CLASS_NAME}>
                            <span className='flex size-full items-center justify-center bg-muted/40'>
                                <Spinner label={`${name} 올리는 중`} className='size-3.5' />
                            </span>
                        </li>
                    ))}
                    {images.map((image) => (
                        <li key={image.id} className={CELL_CLASS_NAME}>
                            <EditorImageTile image={image} onInsert={onInsert} onRequestDelete={() => requestDelete(image.id)} />
                        </li>
                    ))}
                </ul>
            ) : null}
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={deleteText.title}
                description={<span aria-live='polite'>{deleteText.description}</span>}
                cancelLabel='취소'
                confirmLabel={deleteText.confirmLabel}
                onConfirm={handleDelete}
            />
        </div>
    )
}

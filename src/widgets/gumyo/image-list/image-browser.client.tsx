'use client'

import { ImageIcon } from 'lucide-react'
import Link from 'next/link'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ImageLightbox } from '@sharpening/core/components/image-lightbox'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import type { Pagination } from '@shared/api/api-envelope'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { EmptyState } from '@shared/ui/empty-state'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { ImageDeleteDialog } from '@widgets/gumyo/image-list/image-delete-dialog.client'
import { ImageGrid } from '@widgets/gumyo/image-list/image-grid.client'
import { IMAGE_LIST_PATH, type ImageListQuery } from '@widgets/gumyo/image-list/image-list-query'
import type { ImageListItem } from '@widgets/gumyo/image-list/image-list.type'
import { ImageQuickView } from '@widgets/gumyo/image-list/image-quick-view.client'
import { ImageTable } from '@widgets/gumyo/image-list/image-table.client'

export type ImageBrowserProps = {
    query: ImageListQuery
    images: readonly ImageListItem[]
    pagination: Pagination
    canDelete: boolean
    canOpenUsers: boolean
}

const USAGE_LABEL = { post: '글', message: '기록', unused: '안 씀' } as const
const USAGE_OPTIONS = [
    { value: 'post', label: USAGE_LABEL.post },
    { value: 'message', label: USAGE_LABEL.message },
    { value: 'unused', label: USAGE_LABEL.unused },
]
const GRID_VIEW = 'grid'
const VIEW_OPTIONS = [
    { value: GRID_VIEW, label: '격자', view: undefined },
    { value: 'table', label: '표', view: 'table' },
]

const getConditions = ({ usage }: ImageListQuery): readonly ListCondition[] =>
    usage ? [{ name: '쓰임', value: USAGE_LABEL[usage], params: ['usage'] }] : []

export const ImageBrowser: FC<ImageBrowserProps> = ({ query, images, pagination, canDelete, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [openedId, setOpenedId] = useState<string | null>(null)
    const [quickViewImage, setQuickViewImage] = useState<ImageListItem | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<ImageListItem | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: pagination.totalPages,
        getHref: (page) => createListHref(IMAGE_LIST_PATH, query, { page }),
    })

    const address = { pathname: IMAGE_LIST_PATH, query }
    const hasConditions = query.q !== undefined || query.usage !== undefined
    const openedIndex = images.findIndex(({ id }) => id === openedId)

    const handleOpen = ({ id }: ImageListItem) => setOpenedId(id)

    const handleQuickView = (image: ImageListItem) => {
        setQuickViewImage(image)
        setIsQuickViewOpen(true)
    }

    const handleAskDelete = (image: ImageListItem) => {
        setDeleteTarget(image)
        setIsDeleteOpen(true)
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-image-actions='${deleteTarget?.id}']`)
        ;(button ?? contentRef.current)?.focus()
    }

    const handlers = { onOpen: handleOpen, onQuickView: handleQuickView, onDelete: canDelete ? handleAskDelete : undefined }

    const renderImages = () => {
        if (isPastEnd) return null
        if (images.length > 0)
            return query.view === 'table' ? (
                <ImageTable {...address} {...handlers} images={images} canOpenUsers={canOpenUsers} />
            ) : (
                <ImageGrid {...handlers} images={images} />
            )
        if (!hasConditions) return <EmptyState icon={<ImageIcon />} title='이미지가 없습니다' />

        return (
            <EmptyState
                icon={<ImageIcon />}
                title='조건에 맞는 항목이 없습니다'
                action={
                    <Button asChild variant='outline' size='sm'>
                        <Link href={createListHref(IMAGE_LIST_PATH, { view: query.view }, {})} scroll={false} prefetch={false}>
                            조건 초기화
                        </Link>
                    </Button>
                }
            />
        )
    }

    return (
        <>
            <ConsolePage
                title='이미지'
                scrollKey={createListSearch(query)}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='이미지'
                        search={{ label: '이름', placeholder: '이름' }}
                        conditions={getConditions(query)}
                        end={
                            <BarLinkGroup
                                label='보기'
                                value={query.view ?? GRID_VIEW}
                                items={VIEW_OPTIONS.map(({ value, label, view }) => ({
                                    value,
                                    label,
                                    href: createListHref(IMAGE_LIST_PATH, query, { view, page: query.page }),
                                }))}
                                className='border-s border-border'
                            />
                        }>
                        <ListToggleGroup {...address} label='쓰임' param='usage' allLabel='전체' options={USAGE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={pagination} />}>
                <div
                    ref={contentRef}
                    role='group'
                    tabIndex={-1}
                    aria-label='이미지 목록 영역'
                    className='flex min-w-0 grow flex-col focus-visible:-outline-offset-1'>
                    {renderImages()}
                </div>
            </ConsolePage>
            <ImageLightbox
                images={images.map(({ id, fullUrl, name }) => ({ id, url: fullUrl, alt: name, caption: name }))}
                initialIndex={Math.max(openedIndex, 0)}
                isOpen={openedIndex !== -1}
                onOpenChange={(isOpen) => !isOpen && setOpenedId(null)}
            />
            {quickViewImage ? (
                <ImageQuickView image={quickViewImage} isOpen={isQuickViewOpen} canOpenUsers={canOpenUsers} onOpenChange={setIsQuickViewOpen} />
            ) : null}
            {deleteTarget ? (
                <ImageDeleteDialog
                    image={deleteTarget}
                    isOpen={isDeleteOpen}
                    onOpenChange={setIsDeleteOpen}
                    onCloseAutoFocus={handleDeleteCloseFocus}
                />
            ) : null}
        </>
    )
}

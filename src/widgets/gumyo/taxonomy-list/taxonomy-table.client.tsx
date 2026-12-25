'use client'

import { ChevronDown, Ellipsis, Plus, Tags } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { CategoryDeleteDialog } from '@widgets/gumyo/taxonomy-list/category-delete-dialog.client'
import { CategoryHideSwitch } from '@widgets/gumyo/taxonomy-list/category-hide-switch.client'
import { TagDeleteDialog } from '@widgets/gumyo/taxonomy-list/tag-delete-dialog.client'
import { TaxonomyNameDialog } from '@widgets/gumyo/taxonomy-list/taxonomy-name-dialog.client'
import {
    getTaxonomyRowId,
    isCategoryRow,
    selectTaxonomyRows,
    TAXONOMY_KIND_LABEL,
    type TaxonomyListQuery,
    type TaxonomyRow,
} from '@widgets/gumyo/taxonomy-list/taxonomy-row'

type TaxonomyTableProps = { rows: readonly TaxonomyRow[]; query: TaxonomyListQuery; canWrite: boolean; canDelete: boolean }
type TaxonomyDialog = { action: 'create'; kind: TaxonomyRow['kind'] } | { action: 'rename' | 'delete'; row: TaxonomyRow }

const PATHNAME = '/admin/blog/taxonomy'
const POSTS_PATHNAME = '/admin/blog/posts'
const POST_PARAM = { category: 'categoryId', tag: 'tagId' } as const satisfies Record<TaxonomyRow['kind'], string>
const KIND_OPTIONS = [
    { value: 'category', label: TAXONOMY_KIND_LABEL.category },
    { value: 'tag', label: TAXONOMY_KIND_LABEL.tag },
]

export const TaxonomyTable: FC<TaxonomyTableProps> = ({ rows, query, canWrite, canDelete }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [dialog, setDialog] = useState<TaxonomyDialog | null>(null)
    const [dialogKey, setDialogKey] = useState(0)
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const router = useRouter()

    const address = { pathname: PATHNAME, query }
    const shownRows = selectTaxonomyRows(rows, query)
    const conditions = query.kind ? [{ name: '종류', value: TAXONOMY_KIND_LABEL[query.kind], params: ['kind'] }] : []

    const openDialog = (nextDialog: TaxonomyDialog) => {
        setDialog(nextDialog)
        setDialogKey((key) => key + 1)
        setIsDialogOpen(true)
    }

    const handleDeleteCloseFocus = (row: TaxonomyRow) => (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-taxonomy-menu='${getTaxonomyRowId(row)}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const menuColumn: ResourceTableColumn<TaxonomyRow> = {
        key: 'menu',
        label: '메뉴',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (row) => (
            <ActionMenu
                trigger={
                    <Button
                        variant='ghost'
                        size='bar-icon'
                        aria-label={`${row.name} ${TAXONOMY_KIND_LABEL[row.kind]} 메뉴`}
                        data-taxonomy-menu={getTaxonomyRowId(row)}
                        className='w-10 text-muted-foreground hover:text-foreground'>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
                items={[
                    ...(canWrite ? [{ key: 'rename', label: '이름 바꾸기', onSelect: () => openDialog({ action: 'rename', row }) }] : []),
                    ...(canDelete
                        ? [{ key: 'delete', label: '삭제', isDestructive: true, onSelect: () => openDialog({ action: 'delete', row }) }]
                        : []),
                ]}
            />
        ),
    }
    const columns: readonly ResourceTableColumn<TaxonomyRow>[] = [
        {
            key: 'name',
            label: '이름',
            sortKey: 'name',
            isPriority: true,
            render: ({ name }) => (
                <span title={name} className='block max-w-32 truncate leading-normal font-medium md:max-w-80'>
                    {name}
                </span>
            ),
        },
        { key: 'kind', label: '종류', isPriority: true, render: ({ kind }) => TAXONOMY_KIND_LABEL[kind] },
        {
            key: 'postCount',
            label: '글 수',
            sortKey: 'postCount',
            firstOrder: 'desc',
            align: 'end',
            isPriority: true,
            render: ({ kind, id, name, postCount }) => (
                <Link
                    href={`${POSTS_PATHNAME}${createListSearch({ [POST_PARAM[kind]]: id })}`}
                    prefetch={false}
                    aria-label={`${name} 글 ${postCount}개 보기`}
                    className='underline-offset-4 hover:underline'>
                    <CountText value={postCount} />
                </Link>
            ),
        },
        {
            key: 'totalPostCount',
            label: '전체 글 수',
            sortKey: 'totalPostCount',
            firstOrder: 'desc',
            align: 'end',
            render: (row) => (isCategoryRow(row) ? <CountText value={row.totalPostCount} /> : null),
        },
        {
            key: 'isHide',
            label: '숨김 (숨겨도 글은 계속 공개됩니다.)',
            render: (row) => {
                if (!isCategoryRow(row)) return null
                if (canWrite) return <CategoryHideSwitch category={row} />
                return row.isHide ? <StatusBadge tone='neutral' label='숨김' /> : null
            },
        },
        ...(canWrite || canDelete ? [menuColumn] : []),
    ]

    const renderDialog = () => {
        if (dialog === null) return null

        const dialogProps = { open: isDialogOpen, onOpenChange: setIsDialogOpen }
        if (dialog.action === 'create') return <TaxonomyNameDialog key={dialogKey} {...dialogProps} kind={dialog.kind} rows={rows} />

        const { action, row } = dialog
        if (action === 'rename') return <TaxonomyNameDialog key={dialogKey} {...dialogProps} kind={row.kind} row={row} rows={rows} />

        const deleteProps = { ...dialogProps, onCloseAutoFocus: handleDeleteCloseFocus(row) }
        return isCategoryRow(row) ? (
            <CategoryDeleteDialog key={dialogKey} {...deleteProps} category={row} categories={rows.filter(isCategoryRow)} />
        ) : (
            <TagDeleteDialog key={dialogKey} {...deleteProps} tag={row} />
        )
    }

    return (
        <>
            <ConsolePage
                title='분류'
                scrollKey={createListSearch(query)}
                end={
                    canWrite ? (
                        <ActionMenu
                            trigger={<BarButton label='추가' icon={<Plus />} trailing={<ChevronDown />} tone='primary' />}
                            items={[
                                { key: 'category', label: '카테고리 추가', onSelect: () => openDialog({ action: 'create', kind: 'category' }) },
                                { key: 'tag', label: '태그 추가', onSelect: () => openDialog({ action: 'create', kind: 'tag' }) },
                            ]}
                        />
                    ) : null
                }
                toolbar={
                    <ListToolbar {...address} label='분류' search={{ label: '이름', placeholder: '이름' }} conditions={conditions}>
                        <ListToggleGroup {...address} label='종류' param='kind' allLabel='전체' options={KIND_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={{ total: shownRows.length }} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='카테고리와 태그 목록'
                        columns={columns}
                        rows={shownRows}
                        getRowId={getTaxonomyRowId}
                        getRowName={({ name }) => name}
                        empty={{ title: '카테고리와 태그가 없습니다', icon: <Tags /> }}
                        onRetry={() => router.refresh()}
                    />
                </div>
            </ConsolePage>
            {renderDialog()}
        </>
    )
}

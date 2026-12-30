'use client'

import { ClipboardList } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type DashboardRow, getDashboard, listDashboardRows } from '@entities/memo/database/dashboard'
import type { PublicSource, PublicView } from '@entities/memo/publication/public-database.schema'
import { useViewName } from '@features/memo/database/use-view-name'
import { ViewIcon } from '@features/memo/database-view/view-icon'
import { createFormHref } from '@shared/memo/lib/public-address'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { BarStrip } from '@shared/ui/bar-strip'
import { ListSkeleton } from '@shared/ui/list-skeleton'

type PublicDatabaseProps = {
    slug: string
    /** The ones to choose from. */
    views: readonly PublicView[]
    /** Also those that stand on dashboards. */
    all: readonly PublicView[]
    sources: readonly PublicSource[]
    /** Stands in a text instead of filling the screen. */
    isInText?: boolean
}

/** What draws the rows is a part of the app, and most published memos have none. */
const PublicRows = dynamic(() => import('@widgets/memo/public-page/public-rows.client').then((module) => module.PublicRows), {
    loading: () => <ListSkeleton label='' />,
})

const WIDTH_CLASS = [
    '',
    'md:col-span-1',
    'md:col-span-2',
    'md:col-span-3',
    'md:col-span-4',
    'md:col-span-5',
    'md:col-span-6',
    'md:col-span-7',
    'md:col-span-8',
    'md:col-span-9',
    'md:col-span-10',
    'md:col-span-11',
    'md:col-span-12',
] as const
const HEIGHT_CLASS = { small: 'h-72', medium: 'h-108', large: 'h-150' } as const satisfies Record<DashboardRow['height'], string>

/** The views of a published database. Visitors go from one to another and change nothing. */
export const PublicDatabase: FC<PublicDatabaseProps> = ({ slug, views, all, sources, isInText = false }) => {
    const [viewId, setViewId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const getViewName = useViewName()

    const selected = views.find(({ id }) => id === viewId) ?? views[0]
    if (selected === undefined) return null

    const renderRows = (view: PublicView) => {
        const source = sources.find(({ id }) => id === view.sourceId)
        return source === undefined ? null : <PublicRows key={view.id} slug={slug} view={view} source={source} />
    }

    const renderDashboard = (dashboard: PublicView) => {
        const widgets = all.filter(({ blockId }) => blockId === dashboard.id)
        const rows = listDashboardRows(
            getDashboard(dashboard),
            widgets.map(({ id }) => id),
        )
        return (
            <div className='flex flex-col gap-3 p-3 md:p-4'>
                {rows.map(({ height, widgets: placed }) => (
                    <div key={placed[0]?.viewId} className='grid grid-cols-1 gap-3 md:grid-cols-12'>
                        {placed.map(({ viewId: id, width }) => {
                            const view = widgets.find((widget) => widget.id === id)
                            if (view === undefined) return null
                            const name = getViewName(view)
                            return (
                                <section
                                    key={id}
                                    aria-label={name}
                                    className={cn('flex min-w-0 flex-col border border-border bg-card', WIDTH_CLASS[width], HEIGHT_CLASS[height])}>
                                    <h2 className='flex h-9 shrink-0 items-center gap-1.5 border-b border-border px-3 text-xs font-semibold [&_svg]:size-3.5'>
                                        <ViewIcon type={view.type} />
                                        <span className='min-w-0 truncate leading-normal'>{name}</span>
                                    </h2>
                                    <div className='flex min-h-0 flex-1 flex-col'>{renderRows(view)}</div>
                                </section>
                            )
                        })}
                    </div>
                ))}
            </div>
        )
    }

    const renderView = () => {
        if (selected.type === 'dashboard') return renderDashboard(selected)
        if (selected.type === 'form')
            return (
                <a
                    href={createFormHref(selected.id)}
                    className='m-4 flex min-h-9 items-center gap-2 self-start border border-border bg-card px-3 py-1.5 text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring'>
                    <ClipboardList aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                    {t('publicFormOpen')}
                </a>
            )
        return renderRows(selected)
    }

    return (
        <section
            aria-label={t('database.views')}
            data-slot='public-database'
            className={cn(
                'memo-apart flex min-w-0 flex-1 flex-col bg-background text-sm leading-normal',
                isInText ? 'border border-border whitespace-normal' : 'border-t border-border',
            )}>
            <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/35 print:hidden'>
                <BarStrip className='flex-1'>
                    {views.map((view) => {
                        const isSelected = view === selected
                        return (
                            <button
                                key={view.id}
                                type='button'
                                aria-pressed={isSelected}
                                onClick={() => setViewId(view.id)}
                                className={cn(
                                    'flex shrink-0 items-center gap-1.5 border-e border-border px-3.5 text-xs leading-none font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                    isSelected ? 'bg-card font-semibold text-foreground' : BAR_CELL_STATE_CLASS.IDLE,
                                )}>
                                <ViewIcon type={view.type} />
                                {getViewName(view)}
                            </button>
                        )
                    })}
                </BarStrip>
            </div>
            <div className={cn('flex min-w-0 flex-1 flex-col', isInText && 'max-h-112 min-h-0')}>{renderView()}</div>
        </section>
    )
}

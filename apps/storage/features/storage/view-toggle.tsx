'use client'

import type { FC } from 'react'
import {
    ArrowsDownUpIcon,
    FunnelIcon,
    ListIcon,
    MagnifyingGlassMinusIcon,
    MagnifyingGlassPlusIcon,
    SquaresFourIcon,
    UploadSimpleIcon,
} from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '@sharpening/core/components/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore, type ZoomLevel } from '@shared/store/storage-store'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { cn } from '@shared/util/utils'

type ViewToggleProps = {
    onUploadClick: () => void
}

const BAR_CELL_CLASS = 'border-s border-border'
const VIEW_MODE_CELL_CLASS = 'md:w-10 md:px-0'
const MIN_ZOOM_LEVEL = 1
const MAX_ZOOM_LEVEL = 5
const MIME_FILTER_ALL_VALUE = 'all'

const MIME_FILTERS = [
    { value: MIME_FILTER_ALL_VALUE, labelKey: 'filterAll' },
    { value: 'image/', labelKey: 'filterImages' },
    { value: 'application/', labelKey: 'filterDocuments' },
    { value: 'video/', labelKey: 'filterVideo' },
    { value: 'audio/', labelKey: 'filterAudio' },
] as const

const ViewToggle: FC<ViewToggleProps> = ({ onUploadClick }) => {
    const { viewMode, setViewMode, zoomLevel, setZoomLevel, sortField, sortOrder, setSortField, setSortOrder, mimeFilter, setMimeFilter } =
        useStorageStore()
    const { t } = useT()

    const isMinZoom = zoomLevel <= MIN_ZOOM_LEVEL
    const isMaxZoom = zoomLevel >= MAX_ZOOM_LEVEL
    const activeFilter = MIME_FILTERS.find((filter) => filter.value === mimeFilter)
    const filterLabel = activeFilter ? `${t.filter}: ${t[activeFilter.labelKey]}` : t.filter

    const handleZoomIn = () => {
        if (!isMaxZoom) setZoomLevel((zoomLevel + 1) as ZoomLevel)
    }
    const handleZoomOut = () => {
        if (!isMinZoom) setZoomLevel((zoomLevel - 1) as ZoomLevel)
    }

    return (
        <>
            <ToggleGroup
                type='single'
                variant='flush'
                value={viewMode}
                onValueChange={(value) => (value === 'grid' || value === 'list') && setViewMode(value)}>
                <ToggleGroupItem value='grid' aria-label={t.gridView} className={VIEW_MODE_CELL_CLASS}>
                    <SquaresFourIcon aria-hidden='true' />
                </ToggleGroupItem>
                <ToggleGroupItem value='list' aria-label={t.listView} className={VIEW_MODE_CELL_CLASS}>
                    <ListIcon aria-hidden='true' />
                </ToggleGroupItem>
            </ToggleGroup>

            {viewMode === 'grid' && (
                <>
                    <BarIconButton
                        label={t.zoomOut}
                        icon={<MagnifyingGlassMinusIcon aria-hidden='true' />}
                        onClick={handleZoomOut}
                        isDisabled={isMinZoom}
                    />
                    <BarIconButton
                        label={t.zoomIn}
                        icon={<MagnifyingGlassPlusIcon aria-hidden='true' />}
                        onClick={handleZoomIn}
                        isDisabled={isMaxZoom}
                    />
                </>
            )}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type='button' variant='ghost' size='bar-icon' aria-label={t.sort} className={BAR_CELL_CLASS}>
                        <ArrowsDownUpIcon aria-hidden='true' />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                    <DropdownMenuRadioGroup
                        value={sortField}
                        onValueChange={(value) => (value === 'name' || value === 'created' || value === 'size') && setSortField(value)}>
                        <DropdownMenuRadioItem value='name'>{t.sortByName}</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value='created'>{t.sortByDate}</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value='size'>{t.sortBySize}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup value={sortOrder} onValueChange={(value) => (value === 'asc' || value === 'desc') && setSortOrder(value)}>
                        <DropdownMenuRadioItem value='asc'>{t.ascending}</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value='desc'>{t.descending}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        type='button'
                        variant='ghost'
                        size='bar-icon'
                        aria-label={filterLabel}
                        className={cn(BAR_CELL_CLASS, activeFilter && 'bg-muted')}>
                        <FunnelIcon aria-hidden='true' weight={activeFilter ? 'fill' : 'regular'} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                    <DropdownMenuRadioGroup
                        value={mimeFilter ?? MIME_FILTER_ALL_VALUE}
                        onValueChange={(value) => setMimeFilter(value === MIME_FILTER_ALL_VALUE ? null : value)}>
                        {MIME_FILTERS.map((filter) => (
                            <DropdownMenuRadioItem key={filter.value} value={filter.value}>
                                {t[filter.labelKey]}
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        type='button'
                        variant='ghost'
                        size='bar'
                        aria-label={t.upload}
                        onClick={onUploadClick}
                        className={cn(BAR_CELL_CLASS, 'min-w-10 px-2 @3xl/content:min-w-20')}>
                        <UploadSimpleIcon aria-hidden='true' />
                        <span className='hidden @3xl/content:inline'>{t.upload}</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{t.upload}</TooltipContent>
            </Tooltip>
        </>
    )
}

export { ViewToggle }

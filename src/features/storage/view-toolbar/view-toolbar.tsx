'use client'

import { LayoutGrid, List, Upload, ZoomIn, ZoomOut } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import type { ViewMode } from '@features/storage/store/storage-store'
import { KindFilterMenu, type KindFilterMenuProps } from '@features/storage/view-toolbar/kind-filter-menu'
import { SortMenu, type SortMenuProps } from '@features/storage/view-toolbar/sort-menu'
import { WIDE_CELL_CLASS, WIDE_TEXT_CLASS } from '@features/storage/view-toolbar/value-cell-class'
import { useZoomLevel, type ZoomLevel } from '@features/storage/zoom-level/use-zoom-level'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { SegmentedControl } from '@shared/ui/segmented-control'

type ViewToolbarProps = SortMenuProps &
    KindFilterMenuProps & {
        viewMode: ViewMode
        onViewModeChange: (viewMode: ViewMode) => void
        onSelectFiles: (files: readonly File[]) => void
    }

const ZOOM_LEVELS = [1, 2, 3, 4, 5] as const satisfies readonly ZoomLevel[]

/** Cells for how the files are shown, and the upload. Place it inside an `@container/content` element, whose width decides whether the cells show text. */
export const ViewToolbar: FC<ViewToolbarProps> = ({
    viewMode,
    sortField,
    sortOrder,
    kindFilter,
    isTextHidden,
    onViewModeChange,
    onSortChange,
    onKindFilterChange,
    onSelectFiles,
}) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const t = useTranslations()
    const { zoomLevel, setZoomLevel, isMin, isMax } = useZoomLevel()

    const handleZoom = (step: 1 | -1) => {
        const nextLevel = ZOOM_LEVELS.find((level) => level === zoomLevel + step)
        if (nextLevel) setZoomLevel(nextLevel)
    }

    return (
        <>
            <SegmentedControl
                variant='flush'
                value={viewMode}
                options={[
                    { value: 'grid', label: <LayoutGrid aria-hidden='true' />, ariaLabel: t('gridView') },
                    { value: 'list', label: <List aria-hidden='true' />, ariaLabel: t('listView') },
                ]}
                onChange={onViewModeChange}
                itemClassName='md:w-10 md:px-0'
            />
            {viewMode === 'grid' ? (
                <>
                    <BarIconButton label={t('zoomOut')} aria-disabled={isMin || undefined} onClick={() => handleZoom(-1)}>
                        <ZoomOut aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton label={t('zoomIn')} aria-disabled={isMax || undefined} onClick={() => handleZoom(1)}>
                        <ZoomIn aria-hidden='true' />
                    </BarIconButton>
                </>
            ) : null}
            <SortMenu sortField={sortField} sortOrder={sortOrder} isTextHidden={isTextHidden} onSortChange={onSortChange} />
            <KindFilterMenu kindFilter={kindFilter} isTextHidden={isTextHidden} onKindFilterChange={onKindFilterChange} />
            <BarIconButton
                label={t('upload')}
                text={<span className={WIDE_TEXT_CLASS}>{t('upload')}</span>}
                hasTooltip={false}
                onClick={() => inputRef.current?.click()}
                className={WIDE_CELL_CLASS}>
                <Upload aria-hidden='true' />
            </BarIconButton>
            <FilePickerInput ref={inputRef} multiple onSelect={onSelectFiles} />
        </>
    )
}

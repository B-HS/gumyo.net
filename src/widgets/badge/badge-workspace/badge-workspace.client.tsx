'use client'

import { Copy, RotateCcw } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { downloadBadgeImage } from '@entities/badge/badge-image/badge-image.query'
import type { ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import { describeImageError } from '@entities/badge/badge-image/describe-image-error'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { applySizeToAll, createBadge, duplicateBadge, moveBadge, removeBadge, updateBadge } from '@entities/badge/badge-set/badge-set'
import { buildBadgeOutput, DEFAULT_OUTPUT_FORMAT, type OutputFormat } from '@entities/badge/badge-set/build-badge-output'
import { getBadgeLabel } from '@entities/badge/badge-set/get-badge-label'
import { useBadgeSet } from '@entities/badge/badge-set/use-badge-set'
import { BadgeEditor } from '@features/badge/badge-editor/badge-editor'
import { BadgeOutput } from '@features/badge/badge-output/badge-output'
import { fitBadgeWidth } from '@features/badge/fit-badge-width/fit-badge-width'
import { IconLibrary } from '@features/badge/icon-library/icon-library'
import { PreviewStage } from '@features/badge/preview-stage/preview-stage'
import { ReadmePreview } from '@features/badge/readme-preview/readme-preview'
import { copyText } from '@shared/lib/copy-text'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { CountText } from '@shared/ui/count-text'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SiteMain } from '@shared/ui/site-main'
import { BadgePicture } from '@widgets/badge/badge-picture/badge-picture.client'
import { BadgeSiteHeader } from '@widgets/badge/site-header/site-header'

const README_DESCRIPTION = {
    markdown: 'Shown at half size. These links show twice as large',
    html: 'Shown at half size, as in a real README',
    url: 'Shown at half size. These links show twice as large',
} as const satisfies Record<OutputFormat, string>

const GRID_CLASS = [
    "grid flex-1 grid-cols-1 [grid-template-areas:'library'_'stage'_'editor']",
    "min-[680px]:grid-cols-[minmax(0,1fr)_18rem] min-[680px]:grid-rows-[auto_1fr] min-[680px]:[grid-template-areas:'stage_editor'_'library_editor']",
    "min-[1100px]:grid-cols-[var(--spacing-rail)_minmax(0,1fr)_var(--spacing-context-panel)] min-[1100px]:grid-rows-1 min-[1100px]:[grid-template-areas:'library_stage_editor']",
].join(' ')

const getCountUnit = (count: number) => (count === 1 ? ' badge' : ' badges')

export const BadgeWorkspace: FC = () => {
    const searchRef = useRef<HTMLInputElement>(null)
    const startOverRef = useRef<HTMLButtonElement>(null)
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [outputFormat, setOutputFormat] = useState<OutputFormat>(DEFAULT_OUTPUT_FORMAT)
    const [imageFormat, setImageFormat] = useState<ImageFormat>('svg')
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const { badges, isReady, isStarter, changeBadges, startOver } = useBadgeSet()

    const selected = badges.find(({ id }) => id === selectedId) ?? badges[0] ?? null
    const selectedIndex = selected ? badges.indexOf(selected) : -1

    const handleAdd = (icon: string) => {
        const badge = createBadge(icon, 1, selected ?? undefined)
        changeBadges((current) => [...current, { ...badge, width: fitBadgeWidth(badge) }])
        setSelectedId(badge.id)
    }

    const handleChange = (id: string, changes: Partial<Omit<Badge, 'id'>>) => changeBadges((current) => updateBadge(current, id, changes))

    const handleMove = (id: string, step: -1 | 1) => {
        setSelectedId(id)
        changeBadges((current) => moveBadge(current, id, step))
    }

    const handleDuplicate = (id: string) => {
        const copyId = crypto.randomUUID()
        changeBadges((current) => duplicateBadge(current, id, copyId))
        setSelectedId(copyId)
    }

    const handleDelete = (id: string) => {
        const index = badges.findIndex((badge) => badge.id === id)
        const neighbor = badges[index + 1] ?? badges[index - 1]
        setSelectedId(neighbor?.id ?? null)
        changeBadges((current) => removeBadge(current, id))
        if (!neighbor) searchRef.current?.focus()
    }

    const handleApplyToAll = (id: string) => changeBadges((current) => applySizeToAll(current, id))

    const handleDownload = async (id: string) => {
        const badge = badges.find((item) => item.id === id)
        if (!badge) return

        try {
            await downloadBadgeImage(badge, imageFormat)
        } catch (error) {
            const { title, description } = describeImageError(error)
            toast.error(title, { description })
        }
    }

    const handleStartOver = () => {
        setSelectedId(null)
        startOver()
    }

    const handleCopyAll = () =>
        copyText(buildBadgeOutput(badges, { outputFormat, imageFormat }), {
            success: `Copied ${badges.length}${getCountUnit(badges.length)}`,
            error: 'Could not copy the badges',
        })

    return (
        <>
            <BadgeSiteHeader
                isHeading
                end={
                    <>
                        <BarButton
                            ref={startOverRef}
                            label='Start over'
                            icon={<RotateCcw />}
                            isCollapsible
                            disabled={!isReady}
                            onClick={isStarter ? handleStartOver : () => setIsConfirmOpen(true)}
                        />
                        <BarButton
                            label='Copy all'
                            icon={<Copy />}
                            isCollapsible
                            disabled={!isReady || badges.length === 0}
                            onClick={handleCopyAll}
                        />
                    </>
                }>
                <p aria-live='polite' className='flex shrink-0 items-center px-3.5'>
                    {isReady ? <CountText value={badges.length} unit={getCountUnit(badges.length)} /> : null}
                </p>
            </BadgeSiteHeader>
            <SiteMain>
                <div className={GRID_CLASS}>
                    <div className='min-w-0 border-border bg-card [grid-area:library] max-[680px]:border-b min-[680px]:max-[1100px]:border-t min-[1100px]:border-e'>
                        <IconLibrary searchRef={searchRef} onAdd={handleAdd} />
                    </div>
                    <div className='flex min-w-0 flex-col divide-y divide-border [grid-area:stage]'>
                        <ReadmePreview
                            items={badges.map((badge) => ({
                                id: badge.id,
                                label: getBadgeLabel(badge),
                                picture: <BadgePicture badge={badge} imageFormat={imageFormat} variant='inline' />,
                            }))}
                            selectedId={selected?.id ?? null}
                            description={README_DESCRIPTION[outputFormat]}
                            isReady={isReady}
                            onSelect={setSelectedId}
                        />
                        <PreviewStage
                            picture={
                                isReady ? (
                                    selected && <BadgePicture key={selected.id} badge={selected} imageFormat={imageFormat} variant='stage' />
                                ) : (
                                    <Skeleton className='h-15 w-75 max-w-full' />
                                )
                            }
                        />
                        <BadgeOutput
                            badges={isReady ? badges : []}
                            outputFormat={outputFormat}
                            imageFormat={imageFormat}
                            onOutputFormatChange={setOutputFormat}
                            onImageFormatChange={setImageFormat}
                        />
                    </div>
                    <div className='min-w-0 border-border bg-card [grid-area:editor] max-[680px]:border-t min-[680px]:border-s'>
                        {isReady ? (
                            <BadgeEditor
                                badge={selected}
                                imageFormat={imageFormat}
                                canMoveBackward={selectedIndex > 0}
                                canMoveForward={selectedIndex < badges.length - 1}
                                onChange={handleChange}
                                onMove={handleMove}
                                onDuplicate={handleDuplicate}
                                onDelete={handleDelete}
                                onApplyToAll={handleApplyToAll}
                                onDownload={handleDownload}
                            />
                        ) : (
                            <LoadingRegion label='Loading your badges' className='flex flex-col gap-3 p-3.5'>
                                <Skeleton className='h-9' />
                                <Skeleton className='h-78' />
                                <Skeleton className='h-76' />
                            </LoadingRegion>
                        )}
                    </div>
                </div>
            </SiteMain>
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title='Start over?'
                description='Your badges are replaced with the starter set. This cannot be undone.'
                cancelLabel='Cancel'
                confirmLabel='Start over'
                onConfirm={handleStartOver}
                onCloseAutoFocus={(event) => {
                    event.preventDefault()
                    startOverRef.current?.focus()
                }}
            />
        </>
    )
}

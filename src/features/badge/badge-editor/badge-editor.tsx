'use client'

import { Download } from 'lucide-react'
import { type FC, useTransition } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { BadgeEditorActions } from '@features/badge/badge-editor/badge-editor-actions'
import { BadgeEditorForm } from '@features/badge/badge-editor/badge-editor-form'
import { BadgeFacts } from '@features/badge/badge-facts/badge-facts'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionBar } from '@shared/ui/section-bar'

type BadgeEditorProps = {
    badge: Badge | null
    imageFormat: ImageFormat
    canMoveBackward: boolean
    canMoveForward: boolean
    onChange: (id: string, changes: Partial<Omit<Badge, 'id'>>) => void
    onMove: (id: string, step: -1 | 1) => void
    onDuplicate: (id: string) => void
    onDelete: (id: string) => void
    onApplyToAll: (id: string) => void
    onDownload: (id: string) => Promise<void>
}

export const BadgeEditor: FC<BadgeEditorProps> = ({
    badge,
    imageFormat,
    canMoveBackward,
    canMoveForward,
    onChange,
    onMove,
    onDuplicate,
    onDelete,
    onApplyToAll,
    onDownload,
}) => {
    const [isDownloading, startDownload] = useTransition()

    if (!badge) {
        return (
            <section aria-label='Selected badge'>
                <SectionBar title='Selected badge' />
                <EmptyState size='section' title='Nothing selected' />
            </section>
        )
    }

    return (
        <section aria-label='Selected badge'>
            <SectionBar
                title='Selected badge'
                meta={
                    <span className='ms-auto shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                        {badge.width} × {badge.height} px
                    </span>
                }
            />
            <BadgeEditorActions
                canMoveBackward={canMoveBackward}
                canMoveForward={canMoveForward}
                onMove={(step) => onMove(badge.id, step)}
                onDuplicate={() => onDuplicate(badge.id)}
                onDelete={() => onDelete(badge.id)}
            />
            <BadgeEditorForm key={badge.id} badge={badge} onChange={(changes) => onChange(badge.id, changes)}>
                <BadgeFacts badge={badge} imageFormat={imageFormat} />
                <div className='flex flex-col gap-2 border-y border-border p-3.5'>
                    <Button type='button' variant='secondary' size='sm' onClick={() => onApplyToAll(badge.id)}>
                        Use this size and corner for every badge
                    </Button>
                    <BusyButton
                        type='button'
                        variant='outline'
                        icon={<Download aria-hidden='true' />}
                        isBusy={isDownloading}
                        busyLabel='Downloading'
                        onClick={() => startDownload(() => onDownload(badge.id))}>
                        Download PNG
                    </BusyButton>
                </div>
            </BadgeEditorForm>
        </section>
    )
}

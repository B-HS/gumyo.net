'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { FilePlus, GripVertical, PencilLine, RotateCw, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { OpenedPdf } from '@entities/memo/file/open-pdf'
import type { PdfPageDraft } from '@features/memo/pdf/pdf-pages'
import { PdfPageView } from '@features/memo/pdf/pdf-page-view'

type PdfPageTileProps = {
    pdf: OpenedPdf
    draft: PdfPageDraft
    /** How the page stands in the file itself. */
    ownTurn: number
    /** The place in the new order, counted from 1. */
    place: number
    isOnly: boolean
    onDraw: () => void
    onTurn: () => void
    onInsert: () => void
    onRemove: () => void
}

/** A page among the others, with what can be done to it. */
export const PdfPageTile: FC<PdfPageTileProps> = ({ pdf, draft, ownTurn, place, isOnly, onDraw, onTurn, onInsert, onRemove }) => {
    const t = useTranslations('memo')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: draft.id })

    const name = t('pdfPage', { page: place })
    const actions = [
        { key: 'draw', label: t('pdfDraw', { name }), icon: <PencilLine aria-hidden='true' />, onClick: onDraw },
        { key: 'turn', label: t('pdfTurn', { name }), icon: <RotateCw aria-hidden='true' />, onClick: onTurn },
        { key: 'insert', label: t('pdfInsert', { name }), icon: <FilePlus aria-hidden='true' />, onClick: onInsert },
        { key: 'remove', label: t('pdfRemove', { name }), icon: <Trash2 aria-hidden='true' />, onClick: onRemove, isDisabled: isOnly },
    ]

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('flex min-w-0 flex-col border border-border bg-card', isDragging && 'relative z-10 opacity-80')}>
            <div className='grid h-52 place-items-center overflow-hidden bg-muted/30 p-3 [container-type:size]'>
                <div
                    style={{
                        width: `min(100cqw, calc(100cqh * ${draft.turn % 180 === 0 ? draft.width / draft.height : draft.height / draft.width}))`,
                    }}>
                    <PdfPageView
                        label={name}
                        pdf={pdf}
                        source={draft.source}
                        width={draft.width}
                        height={draft.height}
                        turn={draft.turn}
                        ownTurn={ownTurn}
                        marks={draft.marks}
                    />
                </div>
            </div>
            <div className='flex items-center border-t border-border'>
                <Button
                    ref={setActivatorNodeRef}
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('database.drag', { name })}
                    className='cursor-grab touch-none text-muted-foreground'
                    {...attributes}
                    {...listeners}>
                    <GripVertical aria-hidden='true' />
                </Button>
                <span className='flex-1 font-mono text-2xs leading-normal text-muted-foreground tabular-nums'>{place}</span>
                {actions.map(({ key, label, icon, onClick, isDisabled }) => (
                    <Button
                        key={key}
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={label}
                        title={label}
                        disabled={isDisabled}
                        onClick={onClick}>
                        {icon}
                    </Button>
                ))}
            </div>
        </li>
    )
}

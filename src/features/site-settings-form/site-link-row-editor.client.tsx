'use client'

import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, Trash2, Undo2 } from 'lucide-react'
import type { FC } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { SITE_LINK_LIMIT, type SiteLinkSection } from '@entities/site-settings/site-link.schema'
import { SiteLinkIconSelect } from '@features/site-settings-form/site-link-icon-select.client'
import { SiteLinkTextField } from '@features/site-settings-form/site-link-text-field.client'
import type { SiteSettingsErrorLabels, SiteSettingsFormValues } from '@features/site-settings-form/site-settings-form.schema'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type SiteLinkRowLabels = {
    name: string
    moveUp: string
    moveDown: string
    icon: string
    label: string
    labelPlaceholder: string
    href: string
    hide: string
    show: string
    remove: string
    removeText: string
    restore: string
    restoreText: string
    removed: string
    /** Name of the cell that opens `detailHref`. */
    detail?: string
}

export type SiteLinkRowEditorProps = {
    control: Control<SiteSettingsFormValues>
    section: SiteLinkSection
    sectionTitle: string
    index: number
    isFirst: boolean
    isLast: boolean
    labels: SiteLinkRowLabels
    errorLabels: SiteSettingsErrorLabels
    detailHref?: string
    onMove: (to: number) => void
}

const HREF_PLACEHOLDER = 'https://'
const MUTED_BUTTON_CLASS = 'text-muted-foreground hover:text-foreground'
const ORDER_BUTTON_CLASS = 'aria-disabled:pointer-events-none aria-disabled:opacity-40'

/**
 * One link of a section. The labels are templates: `name` gets `{section}` and `{index}`, and every button and field name gets that text as `{row}`.
 * The order buttons use `aria-disabled` at the ends, so a row moved there keeps the focus.
 */
export const SiteLinkRowEditor: FC<SiteLinkRowEditorProps> = ({
    control,
    section,
    sectionTitle,
    index,
    isFirst,
    isLast,
    labels,
    errorLabels,
    detailHref,
    onMove,
}) => {
    const icon = useController({ control, name: `${section}.${index}.icon` })
    const hide = useController({ control, name: `${section}.${index}.isHide` })
    const removal = useController({ control, name: `${section}.${index}.isRemoved` })

    const isRemoved = removal.field.value
    const isHidden = hide.field.value
    const row = formatLabel(labels.name, { section: sectionTitle, index: index + 1 })
    const inputClassName = cn(isRemoved && 'line-through', isHidden && 'text-muted-foreground')

    return (
        <li
            data-slot='site-link-row-editor'
            data-removed={isRemoved || undefined}
            data-hidden={isHidden || undefined}
            className='col-span-full grid grid-cols-subgrid border-b border-border bg-card'>
            <div className='flex min-w-0 flex-col @3xl/settings:flex-row'>
                <div className='flex min-w-0 @3xl/settings:shrink-0'>
                    <div className='flex w-36 shrink-0 items-center gap-1 border-e border-border px-2 py-1.5 @3xl/settings:w-rail pointer-coarse:w-42 pointer-coarse:ps-2.5'>
                        <div className='flex items-center gap-1 pointer-coarse:me-1.5 pointer-coarse:gap-5'>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                aria-label={formatLabel(labels.moveUp, { row })}
                                aria-disabled={isFirst || undefined}
                                onClick={isFirst ? undefined : () => onMove(index - 1)}
                                className={cn(MUTED_BUTTON_CLASS, ORDER_BUTTON_CLASS)}>
                                <ArrowUp aria-hidden='true' />
                            </Button>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                aria-label={formatLabel(labels.moveDown, { row })}
                                aria-disabled={isLast || undefined}
                                onClick={isLast ? undefined : () => onMove(index + 1)}
                                className={cn(MUTED_BUTTON_CLASS, ORDER_BUTTON_CLASS)}>
                                <ArrowDown aria-hidden='true' />
                            </Button>
                        </div>
                        {isRemoved ? (
                            <Badge variant='destructive' className='ms-1 min-w-0'>
                                <span className='truncate leading-normal'>{labels.removed}</span>
                            </Badge>
                        ) : (
                            <SiteLinkIconSelect value={icon.field.value} label={formatLabel(labels.icon, { row })} onChange={icon.field.onChange} />
                        )}
                    </div>
                    <div className='min-w-0 flex-1 px-2 py-1.5 @3xl/settings:w-bar-cell @3xl/settings:flex-none'>
                        <SiteLinkTextField
                            control={control}
                            name={`${section}.${index}.label`}
                            max={SITE_LINK_LIMIT.LABEL_MAX}
                            errorLabels={errorLabels}
                            disabled={isRemoved}
                            placeholder={labels.labelPlaceholder}
                            aria-label={formatLabel(labels.label, { row })}
                            className={inputClassName}
                        />
                    </div>
                </div>
                <div className='min-w-0 flex-1 border-t border-border px-2 py-1.5 @3xl/settings:border-t-0'>
                    <SiteLinkTextField
                        control={control}
                        name={`${section}.${index}.href`}
                        max={SITE_LINK_LIMIT.HREF_MAX}
                        errorLabels={errorLabels}
                        type='url'
                        inputMode='url'
                        spellCheck={false}
                        disabled={isRemoved}
                        placeholder={HREF_PLACEHOLDER}
                        aria-label={formatLabel(labels.href, { row })}
                        className={cn('font-mono', inputClassName)}
                    />
                </div>
            </div>
            <div className='flex items-stretch'>
                <BarIconButton
                    label={formatLabel(isHidden ? labels.show : labels.hide, { row })}
                    isWide
                    disabled={isRemoved}
                    onClick={() => hide.field.onChange(!isHidden)}>
                    {isHidden ? <EyeOff aria-hidden='true' /> : <Eye aria-hidden='true' />}
                </BarIconButton>
            </div>
            <div className='flex w-full min-w-10 items-stretch border-s border-border sm:min-w-20'>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    aria-label={formatLabel(isRemoved ? labels.restore : labels.remove, { row })}
                    onClick={() => removal.field.onChange(!isRemoved)}
                    className={cn('w-full max-sm:px-0', MUTED_BUTTON_CLASS, !isRemoved && 'hover:text-destructive')}>
                    {isRemoved ? <Undo2 aria-hidden='true' /> : <Trash2 aria-hidden='true' />}
                    <span className='max-sm:hidden'>{isRemoved ? labels.restoreText : labels.removeText}</span>
                </Button>
            </div>
            {detailHref ? (
                <div className='flex items-stretch'>
                    <BarIconButton label={formatLabel(labels.detail ?? '{row}', { row })} href={detailHref} isWide>
                        <ChevronRight aria-hidden='true' />
                    </BarIconButton>
                </div>
            ) : null}
        </li>
    )
}

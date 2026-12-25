'use client'

import type { FC, ReactNode } from 'react'
import { RotateCcw, X } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LinkPending } from '@shared/ui/link-pending'
import { listNearControls } from '@shared/ui/list-near-controls'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type ConditionBarItem = { id: string; label: string; name: string; isMono?: boolean } & ({ removeHref: string } | { onRemove: () => void })

export type ConditionBarProps = {
    labels: { eyebrow?: string; list: string; remove: string; reset: string }
    items: readonly ConditionBarItem[]
    result?: ReactNode
    linkComponent?: LinkComponentType
    className?: string
} & ({ resetHref: string } | { onReset: () => void })

const FILTER_LINK_PROPS = { scroll: false, prefetch: false, rel: 'nofollow' } as const

const REMOVE_CLASS_NAME = cn(
    'relative inline-flex size-3.5 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-foreground',
    COARSE_POINTER_TOUCH_TARGET,
)

/**
 * Conditions of a filtered list, each with a control that removes it. The keyboard focus moves from a removed condition to the next one.
 * Without any condition left the bar is not drawn, so after the last one or the reset the caller moves the focus, for example to the list.
 */
export const ConditionBar: FC<ConditionBarProps> = ({ labels, items, result, linkComponent: LinkComponent = Link, className, ...reset }) => {
    const handoffRef = useFocusHandoff((leaving) => {
        const nearControls = listNearControls(leaving, 'a, button')
        return () => nearControls.find(({ isConnected }) => isConnected)
    })

    if (items.length === 0) return null

    return (
        <div data-slot='condition-bar' className={cn('shrink-0 border-b border-border bg-card', className)}>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2 bg-muted/20 px-3.5 py-2 pointer-coarse:gap-y-6'>
                {labels.eyebrow ? (
                    <Typography asChild variant='eyebrow' className='font-mono'>
                        <span>{labels.eyebrow}</span>
                    </Typography>
                ) : null}
                <ul
                    aria-label={labels.list}
                    className='order-last flex min-w-0 basis-full flex-wrap items-center gap-1.5 sm:order-none sm:flex-1 sm:basis-auto pointer-coarse:gap-x-5 pointer-coarse:gap-y-6'>
                    {items.map((item) => (
                        <li key={item.id} className='flex min-w-0'>
                            <Badge variant='secondary' className='min-w-0 gap-1 pe-1'>
                                <span className={cn('truncate leading-normal', item.isMono && 'font-mono')}>{item.label}</span>
                                {'removeHref' in item ? (
                                    <LinkComponent
                                        {...FILTER_LINK_PROPS}
                                        ref={handoffRef}
                                        href={item.removeHref}
                                        aria-label={formatLabel(labels.remove, { name: item.name })}
                                        className={REMOVE_CLASS_NAME}>
                                        <X aria-hidden='true' className='size-2.5' />
                                        <LinkPending />
                                    </LinkComponent>
                                ) : (
                                    <button
                                        ref={handoffRef}
                                        type='button'
                                        aria-label={formatLabel(labels.remove, { name: item.name })}
                                        onClick={item.onRemove}
                                        className={REMOVE_CLASS_NAME}>
                                        <X aria-hidden='true' className='size-2.5' />
                                    </button>
                                )}
                            </Badge>
                        </li>
                    ))}
                </ul>
                <div className='ms-auto flex shrink-0 items-center gap-2'>
                    {result ? <div className='text-2xs leading-none whitespace-nowrap text-muted-foreground'>{result}</div> : null}
                    <Button
                        asChild
                        variant='ghost'
                        size='xs'
                        className={cn('relative text-muted-foreground hover:text-foreground', COARSE_POINTER_TOUCH_TARGET)}>
                        {'resetHref' in reset ? (
                            <LinkComponent {...FILTER_LINK_PROPS} href={reset.resetHref}>
                                <RotateCcw aria-hidden='true' />
                                {labels.reset}
                                <LinkPending />
                            </LinkComponent>
                        ) : (
                            <button type='button' onClick={reset.onReset}>
                                <RotateCcw aria-hidden='true' />
                                {labels.reset}
                            </button>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}

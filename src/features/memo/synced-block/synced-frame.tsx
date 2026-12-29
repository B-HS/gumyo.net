'use client'

import { Ellipsis, Repeat2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'

type SyncedFrameProps = PropsWithChildren<{ name: ReactNode; items: readonly ActionMenuItem[] }>

/** The frame of a synced block, so that one can see where the shared content begins and ends. */
export const SyncedFrame: FC<SyncedFrameProps> = ({ name, items, children }) => {
    const t = useTranslations('memo')

    return (
        <div className='flex w-full flex-col border border-border'>
            <div
                contentEditable={false}
                className='flex h-7 items-stretch justify-between gap-2 border-b border-border bg-muted/30 text-2xs text-muted-foreground select-none'>
                <span className='flex min-w-0 items-center gap-1.5 ps-3'>
                    <Repeat2 aria-hidden='true' className='size-3 shrink-0' />
                    {name}
                </span>
                <ActionMenu
                    trigger={
                        <Button
                            type='button'
                            size='icon-xs'
                            variant='ghost'
                            aria-label={t('synced.menu')}
                            className='h-auto w-7 rounded-none print:hidden'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                    items={items}
                />
            </div>
            <div className='min-w-0 px-3 py-2'>{children}</div>
        </div>
    )
}

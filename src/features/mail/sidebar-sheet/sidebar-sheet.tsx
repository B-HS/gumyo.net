'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, type FC, type ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@sharpening/core/components/sheet'
import { ScrollThumb } from '@shared/mail/ui/scroll-thumb'

type SidebarSheetProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    footer: ReactNode
    children: ReactNode
}

export const SidebarSheet: FC<SidebarSheetProps> = ({ open, onOpenChange, footer, children }) => {
    const scrollRef = useRef<HTMLElement>(null)
    const t = useTranslations()

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side='left'
                hasCloseButton={false}
                className='w-72 border-sidebar-border bg-sidebar p-0 pt-[env(safe-area-inset-top)] text-sidebar-foreground lg:hidden'>
                <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 border-b border-sidebar-border py-0 ps-3 pe-0'>
                    <SheetTitle className='min-w-0 truncate leading-normal'>{t('mail.accounts')}</SheetTitle>
                    <SheetDescription className='sr-only'>{t('mail.sidebarDescription')}</SheetDescription>
                    <SheetClose asChild>
                        <Button variant='ghost' size='bar-icon' aria-label={t('common.close')} className='border-s border-sidebar-border'>
                            <X aria-hidden='true' />
                        </Button>
                    </SheetClose>
                </SheetHeader>
                <div className='relative min-h-0 flex-1'>
                    <nav ref={scrollRef} aria-label={t('mail.accounts')} className='relative h-full overflow-x-hidden overflow-y-auto scrollbar-none'>
                        {children}
                    </nav>
                    <ScrollThumb containerRef={scrollRef} />
                </div>
                <div className='shrink-0 border-t border-sidebar-border pb-[env(safe-area-inset-bottom)]'>
                    <div className='flex h-sub-bar items-stretch'>{footer}</div>
                </div>
            </SheetContent>
        </Sheet>
    )
}

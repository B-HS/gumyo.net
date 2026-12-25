'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DialogClose } from '@sharpening/core/components/dialog'

export const DialogCloseButton: FC = () => {
    const t = useTranslations('common')

    return (
        <DialogClose asChild>
            <Button
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label={t('close')}
                className='absolute inset-e-3 top-3 text-muted-foreground hover:text-foreground'>
                <X aria-hidden='true' />
            </Button>
        </DialogClose>
    )
}

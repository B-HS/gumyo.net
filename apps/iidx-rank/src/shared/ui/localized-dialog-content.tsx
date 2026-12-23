import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DialogClose, DialogContent } from '@sharpening/core/components/dialog'

type LocalizedDialogContentProps = Omit<ComponentProps<typeof DialogContent>, 'hasCloseButton'>

export const LocalizedDialogContent: FC<LocalizedDialogContentProps> = ({ children, ...props }) => {
    const t = useTranslations('common')

    return (
        <DialogContent {...props} hasCloseButton={false} data-has-close-button={true}>
            {children}
            <DialogClose asChild>
                <Button variant='ghost' size='icon-xs' aria-label={t('close')} className='absolute inset-e-3 top-3 text-muted-foreground'>
                    <X />
                </Button>
            </DialogClose>
        </DialogContent>
    )
}

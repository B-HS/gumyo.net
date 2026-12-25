'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'
import { buttonVariants } from '@sharpening/core/components/button'

type ExternalLinkDialogProps = {
    url: string | null
    onClose: () => void
}

const OPENABLE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:']

const openExternalUrl = (url: string) => {
    const protocol = URL.parse(url)?.protocol
    if (protocol && OPENABLE_PROTOCOLS.includes(protocol)) window.open(url, '_blank', 'noopener,noreferrer')
}

/** Shows the address of a link from a message or an AI answer before it opens in a new tab. It is open while `url` is set. Only web, mail and phone addresses open. */
export const ExternalLinkDialog: FC<ExternalLinkDialogProps> = ({ url, onClose }) => {
    const t = useTranslations()

    const handleOpen = () => {
        if (url) openExternalUrl(url)
    }

    return (
        <AlertDialog open={url !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <AlertDialogContent data-slot='external-link-dialog'>
                <AlertDialogHeader className='border-b-0'>
                    <AlertDialogTitle className='inline-flex items-center gap-1.5 leading-none [&_svg]:block [&_svg]:shrink-0'>
                        <ExternalLink aria-hidden='true' className='size-3.5' />
                        {t('mail.externalLink.title')}
                    </AlertDialogTitle>
                    <AlertDialogDescription className='wrap-anywhere'>{url}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                    <AlertDialogAction className={buttonVariants({ variant: 'default', size: 'sm' })} onClick={handleOpen}>
                        {t('mail.externalLink.open')}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

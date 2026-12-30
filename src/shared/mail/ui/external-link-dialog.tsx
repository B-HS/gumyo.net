'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type ExternalLinkDialogProps = {
    url: string | null
    onClose: () => void
}

/** Shows the address of a link from a message or an AI answer before it opens in a new tab. It is open while `url` is set. Only web, mail and phone addresses open. */
export const ExternalLinkDialog: FC<ExternalLinkDialogProps> = ({ url, onClose }) => {
    const t = useTranslations()

    const handleOpen = () => {
        if (url && isSafeLinkUrl(url)) window.open(url, '_blank', 'noopener,noreferrer')
    }

    return (
        <ConfirmDialog
            open={url !== null}
            onOpenChange={(isOpen) => !isOpen && onClose()}
            title={t('mail.externalLink.title')}
            description={<span className='wrap-anywhere'>{url}</span>}
            cancelLabel={t('common.cancel')}
            confirmLabel={t('mail.externalLink.open')}
            isDestructive={false}
            onConfirm={handleOpen}
        />
    )
}

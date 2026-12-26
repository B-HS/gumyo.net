'use client'

import { Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { copyText } from '@shared/lib/copy-text'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type TableUrlBarButtonProps = { tableUrl: string }

/** Copies the address of the table on a phone, where the sidebar with the same button is closed. */
export const TableUrlBarButton: FC<TableUrlBarButtonProps> = ({ tableUrl }) => {
    const t = useTranslations()

    const handleCopy = () => copyText(tableUrl, { success: t('browse.table.copiedTableUrl'), error: t('pages.copyButton.failed') })

    return (
        <BarIconButton label={t('browse.table.copyTableUrl')} onClick={handleCopy} className='md:hidden'>
            <Copy aria-hidden='true' />
        </BarIconButton>
    )
}

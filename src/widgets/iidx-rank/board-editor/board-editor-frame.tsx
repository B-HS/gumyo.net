'use client'

import type { FC, PropsWithChildren } from 'react'
import { useTranslations } from 'next-intl'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'

type BoardEditorFrameProps = PropsWithChildren<{ title: string }>

export const BoardEditorFrame: FC<BoardEditorFrameProps> = ({ title, children }) => {
    const t = useTranslations('board')

    return (
        <PageFrame title={title} back={{ href: '/board', label: t('backToList') }} linkComponent={Link}>
            {children}
        </PageFrame>
    )
}

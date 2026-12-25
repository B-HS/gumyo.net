'use client'

import { PenLine } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Link } from '@shared/i18n/navigation'
import { BarButton } from '@shared/ui/bar-button'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'

type BoardWriteButtonProps = {
    isSignedIn: boolean
}

const WRITE_PATHNAME = '/board/new'

export const BoardWriteButton: FC<BoardWriteButtonProps> = ({ isSignedIn }) => {
    const t = useTranslations('board')
    const buttonProps = { label: t('write'), icon: <PenLine /> }

    if (isSignedIn) return <BarButton {...buttonProps} href={WRITE_PATHNAME} linkComponent={Link} />

    return (
        <AuthDialog>
            <BarButton {...buttonProps} />
        </AuthDialog>
    )
}

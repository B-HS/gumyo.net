'use client'
import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { AuthDialogWidget } from '@features/auth-dialog/auth-dialog'

export const BoardSignInPrompt: FC = () => {
    const t = useTranslations()

    return (
        <Empty
            className='min-h-64 flex-1 bg-transparent'
            title={t('board.signInTitle')}
            description={t('board.signInDescription')}
            action={
                <AuthDialogWidget>
                    <Button variant='outline' size='sm'>
                        {t('navigation.signIn')}
                    </Button>
                </AuthDialogWidget>
            }
        />
    )
}

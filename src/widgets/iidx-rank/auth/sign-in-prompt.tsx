'use client'

import { LogIn } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { EmptyState } from '@shared/ui/empty-state'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'

type SignInPromptProps = { title: string; description: string }

export const SignInPrompt: FC<SignInPromptProps> = ({ title, description }) => {
    const t = useTranslations('navigation')

    return (
        <EmptyState
            title={title}
            description={description}
            icon={<LogIn />}
            action={
                <AuthDialog>
                    <Button variant='outline' size='sm'>
                        <LogIn aria-hidden='true' />
                        {t('signIn')}
                    </Button>
                </AuthDialog>
            }
        />
    )
}

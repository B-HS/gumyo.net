import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { CONTACT_EMAIL } from '@shared/iidx-rank/constants/site'

type AccountHelpProps = { messageKey: 'help' | 'linkedHelp'; className?: string }

/** Tells whom to ask when nobody can get into an account on their own. */
export const AccountHelp: FC<AccountHelpProps> = ({ messageKey, className }) => {
    const t = useTranslations('account')

    return (
        <Typography variant='muted' className={cn('wrap-anywhere', className)}>
            {t(messageKey)}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className='text-foreground underline underline-offset-2'>
                {CONTACT_EMAIL}
            </a>
        </Typography>
    )
}

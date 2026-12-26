import { BookOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { Link } from '@shared/i18n/navigation'
import { GUIDE_PATH } from '@shared/rbms/constants/route'

const GUIDE_ACCOUNT_PATH = `${GUIDE_PATH}#account`

/** Tells below the menu of the sidebar where the folders show in the game. */
export const FolderGuidePanel: FC = () => {
    const titleId = useId()
    const t = useTranslations('pages.folder.guide')

    return (
        <section aria-labelledby={titleId} className='flex flex-col gap-2 px-3.5 py-3'>
            <Typography asChild variant='eyebrow'>
                <h2 id={titleId}>{t('title')}</h2>
            </Typography>
            <p className='text-2xs leading-relaxed text-muted-foreground'>{t('body')}</p>
            <Link href={GUIDE_ACCOUNT_PATH} className='flex w-fit items-center gap-1.5 text-2xs font-medium text-foreground hover:underline'>
                <BookOpen aria-hidden='true' className='size-3.5' />
                {t('link')}
            </Link>
        </section>
    )
}

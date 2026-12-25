import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { SiteFooter } from '@features/site-footer/site-footer'
import { OWNER } from '@shared/constants/site'
import { Link } from '@shared/i18n/navigation'
import { DEVELOPERS_PATH } from '@shared/trip/constants/route'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteMain } from '@shared/ui/site-main'
import { TripSiteHeader } from '@widgets/trip/site-header/trip-site-header'

export const PublicShell: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations()

    return (
        <div className='surface-public flex min-h-dvh flex-col'>
            <TripSiteHeader />
            <SiteMain>{children}</SiteMain>
            <SiteFooter
                owner={OWNER.name}
                tagline={t('common.footer.tagline')}
                navLabel={t('common.footer.navigation')}
                links={[{ href: DEVELOPERS_PATH, label: t('common.nav.developers') }]}
                linkComponent={Link}
            />
            <GoToTopRail />
            <PageScrollTools goToTopLabel={t('ui.goToTop')} />
        </div>
    )
}

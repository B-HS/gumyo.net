import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { NotFoundFrame } from '@features/app-shell/not-found-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { TABLES_PATH } from '@shared/rbms/constants/route'

export const generateMetadata = async () => {
    const t = await getTranslations('browse.table.detail')

    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

const TableNotFound = () => {
    const t = useTranslations('browse.table.detail')

    return (
        <NotFoundFrame
            pageTitle={t('pageTitle')}
            title={t('notFoundTitle')}
            description={t('notFoundDescription')}
            action={
                <Button asChild>
                    <Link href={TABLES_PATH}>{t('notFoundAction')}</Link>
                </Button>
            }
        />
    )
}

export default TableNotFound

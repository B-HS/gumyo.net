import { useTranslations } from 'next-intl'
import type { PageNavLabels } from '@shared/ui/page-nav'

export const usePageNavLabels = (): PageNavLabels => {
    const t = useTranslations('pages.pagination')

    return {
        nav: t('navigation'),
        previous: t('previous'),
        previousShort: t('previousShort'),
        next: t('next'),
        nextShort: t('nextShort'),
        page: t.raw('page'),
    }
}

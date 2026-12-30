import { useTranslations } from 'next-intl'
import type { PageNavLabels } from '@shared/ui/page-nav'

export const usePageNavLabels = (): PageNavLabels => {
    const t = useTranslations('pages.pagination')
    const tUi = useTranslations('ui')

    return {
        nav: t('navigation'),
        previous: t('previous'),
        previousShort: t('previousShort'),
        next: t('next'),
        nextShort: tUi('next'),
        page: t.raw('page'),
    }
}

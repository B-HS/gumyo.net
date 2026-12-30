import type { Locale } from '@shared/i18n/locale'
import type { PageNavLabels } from '@shared/ui/page-nav'

/** Words of `PageNav` in every language. A screen with two of them passes its own `nav`. */
export const PAGE_NAV_TEXT = {
    ko: {
        nav: '페이지 이동',
        first: '첫 페이지',
        previous: '이전 페이지',
        previousShort: '이전',
        next: '다음 페이지',
        nextShort: '다음',
        nextDisabled: '다음 페이지 없음',
        last: '마지막 페이지',
        page: '{page}페이지',
        unit: '페이지',
    },
    ja: {
        nav: 'ページ移動',
        first: '最初のページ',
        previous: '前のページ',
        previousShort: '前へ',
        next: '次のページ',
        nextShort: '次へ',
        nextDisabled: '次のページはありません',
        last: '最後のページ',
        page: '{page}ページ',
        unit: 'ページ',
    },
    en: {
        nav: 'Pagination',
        first: 'First page',
        previous: 'Previous page',
        previousShort: 'Previous',
        next: 'Next page',
        nextShort: 'Next',
        nextDisabled: 'No next page',
        last: 'Last page',
        page: 'Page {page}',
        unit: 'pages',
    },
} as const satisfies Record<Locale, PageNavLabels>

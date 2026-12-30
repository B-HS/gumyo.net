export const ARTICLE_LIST_PAGE_BAR = { EYEBROW: 'ARCHIVE', TITLE: '글', COUNT_UNIT: '편' } as const

export const ARTICLE_LIST_LEDGER_LABEL = '글 목록'

export const ARTICLE_LIST_FRAME_CLASS = 'group/article-list has-data-[slot=page-nav]:mb-0'

export const ARTICLE_LIST_RESULT_AREA_CLASS =
    '@container/ledger flex flex-1 flex-col bg-background transition-opacity duration-150 ease-standard group-has-[[data-nav-pending]]/article-list:opacity-60 group-has-[[aria-busy=true]]/article-list:opacity-60'

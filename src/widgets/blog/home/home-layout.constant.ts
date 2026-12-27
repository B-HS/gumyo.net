export const HOME_NOTICE_LIMIT = 3
export const HOME_TAG_LIMIT = 20
export const HOME_LOG_LIMIT = 5
export const HOME_LOG_MAX_LIMIT = 10
export const HOME_TOPIC_BASE_COUNT = 7

export const HOME_LOG_REVEAL_STEPS = [
    { fromIndex: HOME_LOG_LIMIT, className: 'max-xl:hidden 4xl:hidden' },
    { fromIndex: 7, className: 'max-xl:hidden 3xl:hidden' },
] as const

export const HOME_ROWS_CLASS = 'xl:grid-rows-[--spacing(9)_repeat(7,auto)_minmax(0,1fr)] xl:gap-y-0'
export const HOME_SHARED_ROWS_CLASS = 'xl:grid xl:grid-rows-subgrid'
export const HOME_LEAD_ROWS_CLASS = 'xl:row-span-2 xl:row-start-1'
export const HOME_CARD_ROWS_CLASS = 'xl:-row-end-1 xl:row-start-2'
export const HOME_REST_ROWS_CLASS = 'xl:-row-end-1 xl:row-start-3'

export const HOME_LATEST_COLUMNS_CLASS = 'grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5'

export const HOME_LATEST_REVEAL_STEPS = [
    { fromIndex: 6, className: 'max-md:hidden' },
    { fromIndex: 12, className: 'max-xl:hidden' },
    { fromIndex: 14, className: 'max-2xl:hidden' },
    { fromIndex: 21, className: 'max-3xl:hidden' },
    { fromIndex: 28, className: 'max-4xl:hidden' },
] as const

export const HOME_LATEST_LIMIT = 35

export const HOME_SECTION_CLASS = 'flex min-w-0 flex-col bg-card'

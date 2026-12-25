export const TRENDER_CACHE_TAG = {
    ARTICLES: 'articles',
    REPORTS: 'reports',
    ARTICLE: (articleId: number) => `trender:article:${articleId}`,
    REPORT: (reportId: number) => `trender:report:${reportId}`,
} as const

import 'server-only'
import { cache } from 'react'
import { reportDetailApiSchema, reportListApiSchema } from '@entities/trender/report/report.schema'
import { TRENDER_CACHE_TAG } from '@entities/trender/trender-cache-tag.constant'
import { fetchPublic, fetchPublicOrNull } from '@shared/api/hub-server-fetch'
import type { Lang } from '@shared/trender/constants/article-filter'
import type { ReportKind } from '@shared/trender/constants/report'

type ReportListFilter = { scope?: 'general' | 'vendor'; kind?: ReportKind; lang?: Lang }

const REPORT_LIST_LIMIT = 60
const LIST_REVALIDATE_SECONDS = 60
const DETAIL_REVALIDATE_SECONDS = 600

/** Lists the newest reports. The scope `vendor` covers the reports of every company, and the default covers only the others. */
export const getReportList = async ({ scope, kind, lang }: ReportListFilter) => {
    const { data } = await fetchPublic('/api/trender/reports', reportListApiSchema, {
        query: { scope, kind, lang, limit: REPORT_LIST_LIMIT },
        tags: [TRENDER_CACHE_TAG.REPORTS],
        revalidate: LIST_REVALIDATE_SECONDS,
    })
    return data
}

export const getReport = cache(async (reportId: number) =>
    fetchPublicOrNull(`/api/trender/reports/${reportId}`, reportDetailApiSchema, {
        tags: [TRENDER_CACHE_TAG.REPORT(reportId)],
        revalidate: DETAIL_REVALIDATE_SECONDS,
    }),
)

'use client'

import { AI_REPORT_API_PATH } from '@entities/rbms/ai-report/ai-report.query-options'
import { aiReportSchema } from '@entities/rbms/ai-report/ai-report.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiReport = () =>
    useAiInterpretation<Record<string, never>, ReturnType<typeof aiReportSchema.shape.ai.unwrap>>({
        createPath: () => AI_REPORT_API_PATH,
        schema: aiReportSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.REPORT,
    })

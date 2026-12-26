'use client'

import { AI_GAUGE_ADVICE_API_PATH } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.query-options'
import { aiGaugeAdviceSchema } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiGaugeAdvice = () =>
    useAiInterpretation<Record<string, never>, ReturnType<typeof aiGaugeAdviceSchema.shape.ai.unwrap>>({
        createPath: () => AI_GAUGE_ADVICE_API_PATH,
        schema: aiGaugeAdviceSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.GAUGE_ADVICE,
    })

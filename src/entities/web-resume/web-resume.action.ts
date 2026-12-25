'use server'

import { z } from 'zod'
import { WEB_RESUME_CACHE_TAG } from '@entities/web-resume/web-resume.server'
import { webResumeUpdateSchema } from '@entities/web-resume/web-resume.type'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

export const updateWebResumeAction = async (input: unknown) =>
    runHubAction({
        input,
        inputSchema: webResumeUpdateSchema,
        request: (body) => ({ path: '/api/resume/web', method: 'PATCH', body }),
        responseSchema: createApiDataSchema(z.object({ success: z.literal(true) })),
        invalidate: () => [WEB_RESUME_CACHE_TAG],
    })

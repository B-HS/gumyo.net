import 'server-only'
import { updateTag } from 'next/cache'
import type { z } from 'zod'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { requestAsViewer } from '@shared/api/hub-server-fetch'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { runAction } from '@shared/api/run-action'

type HubActionRequest = { path: string; method: Exclude<ApiRequestInit['method'], 'GET' | undefined> } & Pick<ApiRequestInit, 'body'>

type HubAction<InputSchema extends z.ZodType, ResponseSchema extends z.ZodType> = {
    input: unknown
    inputSchema: InputSchema
    request: (input: z.output<InputSchema>) => HubActionRequest
    responseSchema: ResponseSchema
    invalidate: (input: z.output<InputSchema>, data: z.output<ResponseSchema>) => readonly string[]
}

/**
 * Checks the input, sends it to the hub as the current visitor, checks the response and then expires the given cache tags.
 */
export const runHubAction = <InputSchema extends z.ZodType, ResponseSchema extends z.ZodType>({
    input,
    inputSchema,
    request,
    responseSchema,
    invalidate,
}: HubAction<InputSchema, ResponseSchema>) =>
    runAction(async () => {
        const parsedInput = inputSchema.parse(input)
        const { path, ...init } = request(parsedInput)
        const data = await parseApiResponse(await requestAsViewer(path, init), responseSchema)
        invalidate(parsedInput, data).forEach((tag) => updateTag(tag))

        return data
    })

import { z } from 'zod'

const HOST = 'api.openai.com'
const MODEL = { answer: 'mock-model', proposal: 'mock-proposal', failure: 'mock-failure' } as const
const ECHO_LENGTH = 120
const PROPOSAL_START = '{"changes"'

const questionSchema = z.object({ model: z.string(), input: z.array(z.object({ content: z.array(z.object({ text: z.string() })) })) })

const createText = (model: string, prompt: string) => {
    const proposalStart = prompt.lastIndexOf(PROPOSAL_START)
    return model === MODEL.proposal && proposalStart >= 0 ? prompt.slice(proposalStart) : `Mock response: ${prompt.slice(-ECHO_LENGTH)}`
}

/** Stands in for OpenAI. It repeats the end of the question, and `mock-proposal` answers with the changes that the question holds. Resolves to `null` for other addresses. */
export const answerAiProvider = async (request: Request, host: string, path: string) => {
    if (host !== HOST) return null
    if (path === '/v1/models') return Response.json({ data: Object.values(MODEL).map((id) => ({ id })) })
    if (path !== '/v1/responses') return null

    const { model, input } = questionSchema.parse(await request.json())
    if (model === MODEL.failure) return new Response(null, { status: 503 })
    const prompt = input.flatMap(({ content }) => content.map(({ text }) => text)).join('\n')
    return Response.json({
        output: [
            {
                type: 'message',
                id: 'message-1',
                role: 'assistant',
                content: [{ type: 'output_text', text: createText(model, prompt), annotations: [] }],
            },
        ],
        usage: { input_tokens: 0, output_tokens: 0 },
    })
}

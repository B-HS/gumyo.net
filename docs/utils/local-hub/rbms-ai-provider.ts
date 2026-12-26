import { z } from 'zod'

const SLOW_ANSWER_MS = 70_000
const RETRY_AFTER_SECONDS = 30
const MODEL = {
    /** Answers in the form that was asked for. */
    answer: 'mock-answer',
    /** Does the same after more than the 60 seconds that a proxy waits by default. */
    slow: 'mock-slow',
    /** Does the same with text that is hard to show. */
    odd: 'mock-odd',
    /** Leaves out what was asked for. */
    invalid: 'mock-invalid',
    /** Answers that it has too much to do. */
    busy: 'mock-busy',
    failure: 'mock-failure',
} as const
const MODELS = Object.values(MODEL)
/** A key with one of these words in it is refused in that way. */
const REFUSED_KEYS = { 'no-money': 402, 'forbidden': 403, 'invalid': 401 }
const USAGE = { input: 1800, output: 420, cached: 600 }
const SHOWN_KEY_COUNT = 3
/** A longer one makes the hub refuse the whole training plan. */
const INTENT_LENGTH = 100

const SENTENCES = {
    Korean: '확인용 답이다. 손의 힘을 빼고 박자를 먼저 맞춘다.',
    English: 'This is a stand-in answer. Relax the hands and keep the beat first.',
    Japanese: '確認用の答えです。手の力を抜いて、まず拍を合わせます。',
} as const
const DIRECTION_OVERRIDE = String.fromCodePoint(0x202e)
const JOINER = String.fromCodePoint(0x200d)
/** `JSON.stringify` writes it as an escape, like a model that was cut off in the middle of a character. */
const HALF_CHARACTER = String.fromCharCode(0xd83d)
const ODD_TEXT = ` <b>**굵게**</b> ${DIRECTION_OVERRIDE}abc "\\" ${JOINER}&amp; ${HALF_CHARACTER} ${'Unbroken'.repeat(14)} `

const digestSchema = z.looseObject({})
type Digest = z.infer<typeof digestSchema>
type Question = { model: string; system: string; input: string }
type Writer = (digest: Digest, sentence: string) => Record<string, unknown>

const listValues = (value: unknown, name: string): string[] => {
    if (Array.isArray(value)) return value.flatMap((item) => listValues(item, name))
    if (typeof value !== 'object' || value === null) return []
    return Object.entries(value).flatMap(([key, item]) => (key === name && typeof item === 'string' ? [item] : listValues(item, name)))
}
const listUnique = (value: unknown, name: string) => [...new Set(listValues(value, name))]

const candidateSchema = z.looseObject({ md5: z.string(), focus_keys: z.array(z.string()).optional() })
const readCandidates = (digest: Digest) => z.array(candidateSchema).catch([]).parse(digest.candidates)

const createInsights = (items: unknown, sentence: string, tone: string) =>
    listUnique(items, 'key')
        .slice(0, SHOWN_KEY_COUNT)
        .map((key) => ({ key, title: key, body: sentence, tone }))

/** One writer for each feature, found by a field that only its answer has. */
const WRITERS: Record<string, Writer> = {
    picks: (digest, sentence) => ({
        summary: sentence,
        picks: readCandidates(digest)
            .slice(0, 5)
            .map(({ md5, focus_keys: [focusKey] = [] }) => ({
                md5,
                reason: sentence,
                focus_key: focusKey ?? listUnique(digest.candidates, 'key')[0],
            })),
    }),
    name_suffix: (digest, sentence) => ({
        name_suffix: '확인용 묶음',
        description: sentence,
        items: readCandidates(digest)
            .slice(0, 8)
            .map(({ md5 }, index) => ({ md5, memo: index % 2 === 0 ? sentence : '' })),
    }),
    steps: (digest, sentence) => ({
        summary: sentence,
        steps: [1, 2, 3].map((week) => ({
            week_index: week,
            focus: sentence,
            chart_md5s: listUnique(digest, 'md5').slice(week - 1, week + 1),
            check_key: listUnique(digest, 'key')[0],
        })),
    }),
    highlights: (digest, sentence) => ({ headline: sentence, highlights: createInsights(digest, sentence, 'neutral'), next_week: sentence }),
    practice_focus: (digest, sentence) => ({
        headline: sentence,
        strengths: createInsights(digest.strengths, sentence, 'strength'),
        weaknesses: createInsights(digest.weaknesses, sentence, 'weakness'),
        habits: createInsights(digest.options, sentence, 'neutral'),
        practice_focus: listUnique(digest.weaknesses, 'key')
            .slice(0, 2)
            .map((key) => ({ key, action: sentence })),
        caveats: [sentence],
    }),
    segments: (digest, sentence) => ({
        summary: sentence,
        segments: listUnique(digest, 'segment_id').map((id) => ({ segment_id: id, diagnosis: sentence, advice: sentence })),
        next_try: sentence,
    }),
    gaps: (digest, sentence) => ({
        summary: sentence,
        gaps: listUnique(digest, 'segment_id').map((id) => ({ segment_id: id, explanation: sentence })),
        takeaway: sentence,
    }),
    offset_direction: (digest, sentence) => ({
        ...{ summary: sentence, offset_direction: 'keep', offset_reasoning: sentence, green_direction: 'keep', green_reasoning: sentence },
        notes: createInsights(digest, sentence, 'neutral'),
    }),
    gauge_advice: (digest, sentence) => ({
        summary: sentence,
        gauge_advice: listUnique(digest, 'gauge')
            .slice(0, 2)
            .map((gauge) => ({ gauge, reasoning: sentence })),
        option_advice: listUnique(digest, 'option')
            .slice(0, 2)
            .map((option) => ({ option, reasoning: sentence })),
    }),
    filters: (_digest, sentence) => ({
        filters: [{ field: 'ex_rate', op: 'gte', value: '70' }],
        ...{ sort_field: 'played_at', sort_dir: 'desc', limit: 20, explanation: sentence },
    }),
    base_bpm: (digest, sentence) => ({
        ...{ description: sentence, base_bpm: 160, level: 0.6, shape: 'rising', advice: sentence },
        sections: (['stream', 'trill', 'stair', 'chord_stream'] as const).map((kind, index) => ({
            ...{ focus_key: listUnique(digest.weaknesses, 'key')[0], kind, weight: 1 + index },
            ...{ lane_hint: 'all', chord_size: 2, scratch_ratio: 0.1, ln_ratio: 0, bpm_ratio: 1, intent: sentence.slice(0, INTENT_LENGTH) },
        })),
    }),
}

const write = ({ model, system, input }: Question, fields: string[]) => {
    const [, writer] = Object.entries(WRITERS).find(([field]) => fields.includes(field)) ?? []
    if (writer === undefined) throw new Error(`모르는 답의 형식이다: ${fields.join(', ')}`)
    if (model === MODEL.invalid) return JSON.stringify({ unknown: true })
    const language = (['Korean', 'English', 'Japanese'] as const).find((name) => system.includes(name)) ?? 'Korean'
    return JSON.stringify(writer(digestSchema.parse(JSON.parse(input)), `${SENTENCES[language]}${model === MODEL.odd ? ODD_TEXT : ''}`))
}

const answerQuestion = async (question: Question, fields: string[], wrap: (text: string) => object) => {
    if (question.model === MODEL.failure) return new Response(null, { status: 503 })
    if (question.model === MODEL.busy) return new Response('{}', { status: 429, headers: { 'retry-after': String(RETRY_AFTER_SECONDS) } })
    if (question.model === MODEL.slow) await Bun.sleep(SLOW_ANSWER_MS)
    return Response.json(wrap(write(question, fields)))
}

const formSchema = z.object({ properties: z.record(z.string(), z.unknown()) })
const anthropicSchema = z.object({
    model: z.string(),
    system: z.string(),
    messages: z.tuple([z.object({ content: z.string() })]),
    output_config: z.object({ format: z.object({ schema: formSchema }) }),
})
const openaiSchema = z.object({
    model: z.string(),
    instructions: z.string(),
    input: z.string(),
    text: z.object({ format: z.object({ schema: formSchema }) }),
})
const ollamaSchema = z.object({ model: z.string(), messages: z.tuple([z.object({ content: z.string() }), z.object({ content: z.string() })]) })
const OLLAMA_FORM_START = '\n\n{"type":"object"'

const answerAnthropic = async (request: Request, path: string) => {
    if (path.startsWith('/v1/models')) return Response.json({ data: MODELS.map((id) => ({ id, display_name: `${id} (Claude)` })) })
    const { model, system, messages, output_config: config } = anthropicSchema.parse(await request.json())
    return answerQuestion({ model, system, input: messages[0].content }, Object.keys(config.format.schema.properties), (text) => ({
        stop_reason: 'end_turn',
        content: [{ type: 'text', text }],
        usage: { input_tokens: USAGE.input - USAGE.cached, output_tokens: USAGE.output, cache_read_input_tokens: USAGE.cached },
    }))
}

const answerOpenai = async (request: Request, path: string) => {
    if (path === '/v1/models') return Response.json({ data: MODELS.map((id) => ({ id })) })
    const { model, instructions, input, text: form } = openaiSchema.parse(await request.json())
    return answerQuestion({ model, system: instructions, input }, Object.keys(form.format.schema.properties), (text) => ({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text }] }],
        usage: { input_tokens: USAGE.input, output_tokens: USAGE.output, input_tokens_details: { cached_tokens: USAGE.cached } },
    }))
}

const answerOllama = async (request: Request, path: string) => {
    if (path === '/api/balance') return Response.json({ balance: 1 })
    if (path === '/api/tags') return Response.json({ models: MODELS.map((name) => ({ name })) })
    const { model, messages } = ollamaSchema.parse(await request.json())
    const [{ content: system }, { content: input }] = messages
    const form = formSchema.parse(JSON.parse(system.slice(system.lastIndexOf(OLLAMA_FORM_START)).trim()))
    return answerQuestion({ model, system, input }, Object.keys(form.properties), (text) => ({
        ...{ message: { content: text }, done: true, done_reason: 'stop' },
        ...{ prompt_eval_count: USAGE.input, prompt_eval_cached_count: USAGE.cached, eval_count: USAGE.output },
    }))
}

const PROVIDERS: Record<string, (request: Request, path: string) => Promise<Response>> = {
    'api.anthropic.com': answerAnthropic,
    'api.openai.com': answerOpenai,
    'ollama.com': answerOllama,
}

/** Stands in for the three AI services of rbms. The model decides how it answers. Resolves to `null` for other addresses. */
export const answerRbmsAiProvider = async (request: Request, host: string, path: string) => {
    const provider = PROVIDERS[host]
    if (provider === undefined) return null
    const key = request.headers.get('x-api-key') ?? request.headers.get('authorization') ?? ''
    const [, refusal] = Object.entries(REFUSED_KEYS).find(([word]) => key.includes(word)) ?? []
    return refusal === undefined ? provider(request, path) : new Response('{}', { status: refusal })
}

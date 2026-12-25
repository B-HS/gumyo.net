import { z } from 'zod'
import { SITE_IDS } from '@shared/constants/site'
import { aiApi } from './ai'
import { calendarApi } from './calendar'
import { answerUpload, driveApi, UPLOAD_PATH } from './drive'
import { respondError } from './mock-route'
import { accountStates, answerSession, readSwitches } from './session'

const APIS = [calendarApi, aiApi, driveApi]
const AUTH_ROUTE_NAMES = [[/^\/api\/auth\/get-session$/, 'session']] as const
const STREAM_ROUTE_NAME = 'ai-stream'
const MAX_LOG_LENGTH = 5000
const DEFAULT_LOG_LIMIT = 200
const IDLE_TIMEOUT_SECONDS = 255
const LOG_PATH = '/__mock/requests'
const RESET_PATH = '/__mock/reset'
const HEALTH_PATH = '/__mock/health'

const { MOCK_PORT: port, APP_PORT: appPort } = z.object({ MOCK_PORT: z.coerce.number(), APP_PORT: z.coerce.number() }).parse(process.env)
const allowedOrigins = SITE_IDS.map((site) => `http://${site}.localhost:${appPort}`)

type LogEntry = { at: string; scope: string; method: string; path: string; search: string; body: unknown; status: number | null }

const log: LogEntry[] = []

const findRouteName = (path: string) =>
    [...AUTH_ROUTE_NAMES, ...APIS.flatMap(({ routeNames }) => routeNames)].find(([pattern]) => pattern.test(path))?.[1]

const readBody = async (request: Request): Promise<unknown> => {
    const text = await request.text()
    if (text === '') return null
    try {
        return JSON.parse(text)
    } catch {
        return text
    }
}

const answerControl = ({ method }: Request, { pathname, searchParams }: URL) => {
    if (pathname === HEALTH_PATH) return Response.json({ isReady: true, port, requests: log.length })
    if (pathname === RESET_PATH && method === 'POST') {
        ;[...APIS, accountStates].forEach(({ reset }) => reset(searchParams.get('scope')))
        return Response.json({ isReset: true })
    }
    if (pathname !== LOG_PATH) return null

    const [scope, path, wantedMethod] = ['scope', 'path', 'method'].map((name) => searchParams.get(name))
    const requests = log.filter(
        (entry) => (!scope || entry.scope === scope) && (!path || entry.path.includes(path)) && (!wantedMethod || entry.method === wantedMethod),
    )
    return Response.json({ requests: requests.slice(-Number(searchParams.get('limit') ?? DEFAULT_LOG_LIMIT)) })
}

const addToLog = (entry: Omit<LogEntry, 'at' | 'status'>) => {
    const logged: LogEntry = { ...entry, at: new Date().toISOString(), status: null }
    log.push(logged)
    if (log.length > MAX_LOG_LENGTH) log.shift()
    return logged
}

const logUpload = async (request: Request, { pathname: path, search }: URL) => {
    const entry = addToLog({ scope: '', method: request.method, path, search, body: null })
    const { scope, response } = await answerUpload(request)
    Object.assign(entry, { scope: scope ?? '', status: response.status })
    return response
}

const answerApi = async (request: Request, url: URL) => {
    const { method } = request
    const { pathname: path, search, searchParams: query } = url
    const switches = readSwitches(request)
    const body = method === 'GET' ? null : await readBody(request)
    const entry = addToLog({ scope: switches.scope, method, path, search, body })

    const name = findRouteName(path)
    const isListed = (names: readonly string[]) => name !== undefined && names.includes(name)
    if (switches.delay > 0 && isListed(switches.delayed)) await Bun.sleep(switches.delay)

    const answer = () => {
        if (isListed(switches.failed) && name !== STREAM_ROUTE_NAME) return respondError(500, 'MOCK_FAIL')
        if (isListed(switches.unauthorized)) return respondError(401, 'UNAUTHORIZED')
        const session = answerSession(path, switches, body)
        if (session !== null) return session
        if (!switches.isSignedIn) return respondError(401, 'UNAUTHORIZED')

        for (const api of APIS) {
            const response = api.answer({ method, path, query, body, switches })
            if (response !== null) return response
        }
        return respondError(404, 'NOT_FOUND')
    }

    const response = answer()
    entry.status = response.status
    return response
}

const withCors = (request: Request, response: Response) => {
    const origin = request.headers.get('origin')
    if (origin === null || !allowedOrigins.includes(origin)) return response

    const headers = {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE',
        'Access-Control-Allow-Headers': request.headers.get('access-control-request-headers') ?? 'Content-Type',
        'Vary': 'Origin',
    }
    Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value))
    return response
}

const handle = async (request: Request) => {
    const url = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204 })
    if (url.pathname === UPLOAD_PATH && request.method === 'POST') return logUpload(request, url)
    return answerControl(request, url) ?? answerApi(request, url)
}

Bun.serve({ port, hostname: 'localhost', idleTimeout: IDLE_TIMEOUT_SECONDS, fetch: async (request) => withCors(request, await handle(request)) })
console.log(`모의 API: http://localhost:${port}`)

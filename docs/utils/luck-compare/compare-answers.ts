const USAGE = '사용법: bun --no-env-file docs/utils/luck-compare/compare-answers.ts <한 앱의 주소> <다른 앱의 주소>'
const [firstOrigin, secondOrigin] = Bun.argv.slice(2)
if (firstOrigin === undefined || secondOrigin === undefined) throw new Error(USAGE)

const REQUEST_TIMEOUT_MS = 60_000
const HEADER_NAMES = [
    'access-control-allow-credentials',
    'access-control-allow-headers',
    'access-control-allow-methods',
    'access-control-allow-origin',
    'cache-control',
    'content-security-policy',
    'content-type',
    'location',
    'retry-after',
    'set-cookie',
    'vary',
]
const SCRIPTS = /<script[\s\S]*?<\/script>/g
const BUILT_FILES = /\/_next\/static\/[^"']+/g
const REACT_MARKERS = /<!--[\s\S]*?-->/g
const STYLE_PRELOADS = /<link rel="preload" [^>]*as="style"[^>]*>/g
const META_TAGS = /<meta [^>]*>/g

const EPISODES = [
    '1240',
    '01240',
    '1e3',
    '1.24e3',
    '0x4d8',
    '%201240',
    '1240.0',
    '+1240',
    '1',
    '3',
    '1230',
    '1245',
    '1250',
    '1253',
    '1254',
    '1255',
    '1256',
]
const WRONG_EPISODES = ['0', '-1', '10000', '9999', 'abc', '1.5', 'NaN', 'Infinity', '1_240', '1240abc', '%00', '12%2F40', '%EC%9D%BC']
const SEARCHES = [
    '',
    '?limit=1',
    '?limit=100',
    '?limit=0',
    '?limit=-3',
    '?limit=999',
    '?limit=abc',
    '?limit=',
    '?limit=1.5',
    '?limit=1e1',
    '?limit=0x10',
    '?limit=Infinity',
    '?limit=5&limit=7',
    '?limit=%205',
    '?offset=0.5',
    '?offset=-1',
    '?offset=abc',
    '?offset=1250',
    '?offset=10000',
    '?offset=99999',
    '?limit=2&offset=3',
    '?unknown=1',
]
const METHODS = ['HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']

const PATHS = [
    ...[...EPISODES, ...WRONG_EPISODES].map((episode) => `/api/lotto/${episode}`),
    ...SEARCHES.map((search) => `/api/episodes${search}`),
    ...['/api', '/api/', '/api/nope', '/api/lotto', '/api/lotto/1240/x', '/api/episodes/x', '/robots.txt', '/nope', '/og', '/og/1240/x'],
    ...['1240', '01240', '1254', '3', '1230', '0', 'abc', '10000'].map((episode) => `/og/${episode}`),
    ...['/', ...[...EPISODES, ...WRONG_EPISODES].map((episode) => `/episode/${episode}`)],
]
const REQUESTS = [
    ...PATHS.map((path) => ({ method: 'GET', path })),
    ...['/api/lotto/1240', '/api/lotto/abc', '/api/episodes', '/api', '/api/nope', '/og/1240', '/og/abc'].flatMap((path) =>
        METHODS.map((method) => ({ method, path })),
    ),
]

const createVisitor = () => `10.${[...crypto.getRandomValues(new Uint8Array(3))].join('.')}`

const readBody = async (response: Response) => {
    const body = Buffer.from(await response.arrayBuffer())
    if (!response.headers.get('content-type')?.startsWith('text/html')) return body.toString('base64')
    const html = body.toString().replaceAll(SCRIPTS, '').replaceAll(STYLE_PRELOADS, '').replaceAll(BUILT_FILES, '').replaceAll(REACT_MARKERS, '')
    return [html.replaceAll(META_TAGS, ''), ...(html.match(META_TAGS) ?? []).toSorted()].join('\n')
}

const ask = async (origin: string, { method, path }: (typeof REQUESTS)[number]) => {
    const response = await fetch(`${origin}${path}`, {
        method,
        redirect: 'manual',
        headers: { 'origin': 'https://example.com', 'x-forwarded-for': createVisitor() },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return {
        status: response.status,
        headers: HEADER_NAMES.map((name) => `${name}: ${response.headers.get(name)?.replaceAll(origin, '')}`),
        body: await readBody(response),
    }
}

const differences: string[] = []
const statuses = new Map<number, number>()
for (const request of REQUESTS) {
    const first = await ask(firstOrigin, request)
    const second = await ask(secondOrigin, request)
    statuses.set(first.status, (statuses.get(first.status) ?? 0) + 1)
    if (Bun.deepEquals(first, second)) continue
    const parts = [
        ...(first.status === second.status ? [] : [`상태 ${first.status} -> ${second.status}`]),
        ...first.headers.flatMap((header, index) => (header === second.headers[index] ? [] : [`${header} -> ${second.headers[index]}`])),
        ...(first.body === second.body ? [] : ['본문']),
    ]
    differences.push(`${request.method} ${request.path}: ${parts.join(', ')}`)
}

console.log(`요청 ${REQUESTS.length}개, 상태 ${[...statuses].map(([status, count]) => `${status} ${count}개`).join(', ')}`)
console.log(differences.length === 0 ? '차이 없음' : differences.join('\n'))
process.exit(differences.length === 0 ? 0 : 1)

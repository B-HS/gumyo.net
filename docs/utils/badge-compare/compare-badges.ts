import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import { z } from 'zod'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'
import { isDrawable } from '@shared/badge/constants/image-rule'

const USAGE = '사용법: bun --no-env-file docs/utils/badge-compare/compare-badges.ts <옛 앱의 주소> <새 앱의 주소> [--only <이름의 일부>]'
const HTTP_OK = 200
const HTTP_BAD_REQUEST = 400
const COMPLETE = 'public, max-age=31536000, immutable'
const INCOMPLETE = 'public, max-age=300'
const NOT_STORED = 'no-store'
const MAX_EDGE_GAP = 1
const COLOR_THRESHOLD = 48
const OPAQUE = 255
const CHANNELS = 4
const PERCENT = 100
const RUNNING_AT_ONCE = 4
const VISITORS_AT_ONCE = 8
const STORED_REQUESTS = 20
const REQUEST_TIMEOUT_MS = 60_000
const PNG_SCALES = [1, 2, 3]
const ICON_PARAMETERS = ['icon', 'iconUrl', 'cIcon']

const samplesSchema = z.array(
    z.strictObject({
        name: z.string(),
        query: z.string(),
        oldStatus: z.number().default(HTTP_OK),
        newStatus: z.number().default(HTTP_OK),
        isComplete: z.boolean().optional(),
        distinct: z.string().optional(),
        difference: z.string().optional(),
    }),
)
type Sample = z.infer<typeof samplesSchema>[number]

const { values, positionals } = parseArgs({ args: Bun.argv.slice(2), allowPositionals: true, options: { only: { type: 'string', default: '' } } })
const [oldOrigin, newOrigin] = positionals
if (oldOrigin === undefined || newOrigin === undefined) throw new Error(USAGE)

const createVisitor = () => `10.${[...crypto.getRandomValues(new Uint8Array(3))].join('.')}`

const ask = async (origin: string, query: string, path = '/api/image') => {
    const response = await fetch(`${origin}${path}?${query}`, {
        headers: { 'x-forwarded-for': createVisitor() },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) }
}
type Answer = Awaited<ReturnType<typeof ask>>

const readPicture = async (body: Buffer) => {
    const { data, info } = await sharp(body).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    return { data, width: info.width, height: info.height }
}
type Picture = Awaited<ReturnType<typeof readPicture>>

const measureDistance = (first: Buffer, firstOffset: number, second: Buffer, secondOffset: number) =>
    [0, 1, 2, 3].reduce((sum, channel) => sum + Math.abs(first[firstOffset + channel] - second[secondOffset + channel]), 0)

const listOffsets = ({ data }: Picture) => Array.from({ length: data.length / CHANNELS }, (_, index) => index * CHANNELS)

const findBackground = (picture: Picture) => {
    const counts = new Map<number, number>()
    listOffsets(picture)
        .filter((offset) => picture.data[offset + 3] === OPAQUE)
        .forEach((offset) => {
            const color = picture.data.readUInt32BE(offset)
            counts.set(color, (counts.get(color) ?? 0) + 1)
        })
    const [color] = [...counts].reduce((most, next) => (next[1] > most[1] ? next : most), [0, 0])
    const background = Buffer.alloc(CHANNELS)
    background.writeUInt32BE(color)
    return background
}

const findEdges = (picture: Picture) => {
    const { data, width, height } = picture
    const background = findBackground(picture)
    return listOffsets(picture)
        .filter((offset) => data[offset + 3] === OPAQUE && measureDistance(data, offset, background, 0) > COLOR_THRESHOLD)
        .reduce(
            ([left, top, right, bottom], offset) => {
                const index = offset / CHANNELS
                const [x, y] = [index % width, Math.floor(index / width)]
                return [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
            },
            [width, height, -1, -1],
        )
}

const measureChange = (before: Picture, after: Picture) => {
    const offsets = listOffsets(before)
    const changed = offsets.filter((offset) => measureDistance(before.data, offset, after.data, offset) > COLOR_THRESHOLD)
    return (changed.length / offsets.length) * PERCENT
}

const listIcons = (query: string) => {
    const params = new URLSearchParams(query)
    return ICON_PARAMETERS.filter((name) => params.get(name))
}

const removeIcon = (query: string) => {
    const params = new URLSearchParams(query)
    ICON_PARAMETERS.forEach((name) => params.delete(name))
    return params.toString()
}

const checkIcon = async (label: string, origin: string, query: string, { body }: Answer) => {
    const withoutIcon = await ask(origin, removeIcon(query))
    return withoutIcon.body.equals(body) ? [`${label}: 아이콘을 뺀 그림과 같다`] : []
}

const checkVector = async (query: string, { width, height }: Picture) => {
    const { status, headers, body } = await ask(newOrigin, query, '/api/image.svg')
    const type = headers.get('content-type')
    const root = /<svg[^>]*>/.exec(body.toString())?.[0] ?? ''
    const isDrawn = status === HTTP_OK && type?.startsWith('image/svg+xml')
    return isDrawn && root.includes(` width="${width}"`) && root.includes(` height="${height}"`) ? [] : [`SVG: ${status} ${type} ${root}`]
}

const checkScale = async (query: string, { width, height }: Picture, scale: number) => {
    const params = new URLSearchParams(query)
    const readSize = (name: string) => Number.parseInt(params.get(name) ?? '', 10) || null
    const size = { width, height, fontSize: readSize('fontSize'), iconSize: readSize('iconSize'), hasIcon: listIcons(query).length > 0 }
    const { status, body } = await ask(newOrigin, `${query}&scale=${scale}`)
    const expected = isDrawable(size, scale) ? HTTP_OK : HTTP_BAD_REQUEST
    if (status !== expected) return [`${scale}배: ${status}`]
    if (status !== HTTP_OK) return []
    const picture = await sharp(body).metadata()
    return picture.width === width * scale && picture.height === height * scale ? [] : [`${scale}배: ${picture.width} × ${picture.height}`]
}

const comparePictures = (before: Picture, after: Picture) => {
    if (before.width !== after.width || before.height !== after.height) {
        return { changed: PERCENT, differences: [`크기 ${before.width} × ${before.height} -> ${after.width} × ${after.height}`] }
    }
    const [oldEdges, newEdges] = [findEdges(before), findEdges(after)]
    const hasMoved = oldEdges.some((edge, index) => Math.abs(edge - newEdges[index]) > MAX_EDGE_GAP)
    return {
        changed: measureChange(before, after),
        differences: hasMoved ? [`왼쪽, 위, 오른쪽, 아래 경계 ${oldEdges.join(', ')} -> ${newEdges.join(', ')}`] : [],
    }
}

const compareRefusals = ({ oldStatus, newStatus }: Sample, before: Answer, after: Answer) => {
    const [oldBody, newBody] = [before.body.toString(), after.body.toString()]
    const isSame = oldStatus !== newStatus || Bun.deepEquals(JSON.parse(oldBody), JSON.parse(newBody))
    return isSame ? [] : [`본문 ${oldBody} -> ${newBody}`]
}

const getExpectedCache = ({ newStatus, isComplete }: Sample) => {
    if (newStatus !== HTTP_OK) return NOT_STORED
    return isComplete ? COMPLETE : INCOMPLETE
}

const compareSample = async (sample: Sample) => {
    const { query, oldStatus, newStatus, isComplete } = sample
    const [before, after] = await Promise.all([ask(oldOrigin, query), ask(newOrigin, query)])
    const cache = after.headers.get('cache-control')
    const problems = [
        ...(before.status === oldStatus ? [] : [`옛 앱: ${before.status}`]),
        ...(after.status === newStatus ? [] : [`새 앱: ${after.status}`]),
        ...(cache === getExpectedCache(sample) ? [] : [`Cache-Control: ${cache}`]),
    ]
    if (before.status !== oldStatus || after.status !== newStatus) return { sample, problems, differences: [], changed: null, body: null }
    if (newStatus !== HTTP_OK) return { sample, problems, differences: compareRefusals(sample, before, after), changed: null, body: null }

    const types = [before, after].map(({ headers }) => headers.get('content-type'))
    if (types.some((type) => type !== 'image/png')) problems.push(`형식: ${types.join(' -> ')}`)

    const [oldPicture, newPicture] = await Promise.all([readPicture(before.body), readPicture(after.body)])
    const needsIcon = isComplete === true && listIcons(query).length > 0
    const pictureProblems = await Promise.all([
        needsIcon ? checkIcon('옛 앱', oldOrigin, query, before) : [],
        needsIcon ? checkIcon('새 앱', newOrigin, query, after) : [],
        checkVector(query, newPicture),
        ...PNG_SCALES.map((scale) => checkScale(query, newPicture, scale)),
    ])
    return { sample, problems: [...problems, ...pictureProblems.flat()], ...comparePictures(oldPicture, newPicture), body: after.body }
}
type Result = Awaited<ReturnType<typeof compareSample>>

const hasFailed = ({ sample, problems, differences }: Result) => problems.length > 0 || (differences.length > 0 && sample.difference === undefined)

const describeResult = (result: Result) => {
    const { sample, problems, differences, changed } = result
    const share = changed === null ? '' : ` (다른 픽셀 ${changed.toFixed(1)}%)`
    const reasons = differences.length > 0 && sample.difference !== undefined ? [`이유: ${sample.difference}`] : []
    return [`${hasFailed(result) ? '실패' : '통과'} ${sample.name}${share}`, ...problems, ...differences, ...reasons].join('\n    ')
}

const findRepeats = (results: Result[]) =>
    Object.entries(Object.groupBy(results, ({ sample }) => sample.distinct ?? '')).flatMap(([name, members = []]) => {
        const pictures = new Set(members.map(({ body }) => body?.toString('base64')))
        return name === '' || pictures.size === members.length
            ? []
            : [`${name}: 서로 달라야 하는 그림 ${members.length}개 가운데 ${pictures.size}개만 다르다`]
    })

const checkSharedDrawing = async () => {
    const query = `width=250&height=50&text=${crypto.randomUUID().slice(0, 8)}&font=Inter&icon=ts`
    const answers = await Promise.all(Array.from({ length: VISITORS_AT_ONCE }, () => ask(newOrigin, query)))
    const drawnCount = answers.filter(({ headers }) => headers.get('x-cache') === 'MISS').length

    const times: number[] = []
    for (let count = 0; count < STORED_REQUESTS; count += 1) {
        const startedAt = performance.now()
        await ask(newOrigin, query)
        times.push(performance.now() - startedAt)
    }
    const median = times.toSorted((first, second) => first - second)[STORED_REQUESTS / 2]
    console.log(`같은 주소를 ${VISITORS_AT_ONCE}번 함께 요청해 ${drawnCount}번 그렸다. 저장된 그림의 응답은 ${median.toFixed(1)}ms(중앙값)`)
    return drawnCount === 1 && answers.every(({ status }) => status === HTTP_OK) ? [] : [`함께 온 요청에 ${drawnCount}번 그렸다`]
}

const samples = samplesSchema.parse(await Bun.file(resolve(import.meta.dir, 'samples.json')).json())
const missingIcons = ICON_OPTIONS.filter(({ value }) => !samples.some(({ query }) => new URLSearchParams(query).get('icon') === value))
const chosen = samples.filter(({ name }) => name.includes(values.only))
if (chosen.length === 0) throw new Error('이름이 맞는 표본이 없다')

const results: Result[] = []
for (let start = 0; start < chosen.length; start += RUNNING_AT_ONCE) {
    results.push(...(await Promise.all(chosen.slice(start, start + RUNNING_AT_ONCE).map(compareSample))))
}
results.forEach((result) => console.log(describeResult(result)))

const otherProblems = [...missingIcons.map(({ value }) => `표본에 없는 아이콘: ${value}`), ...findRepeats(results), ...(await checkSharedDrawing())]
otherProblems.forEach((problem) => console.log(`실패 ${problem}`))

const failedCount = results.filter(hasFailed).length + otherProblems.length
console.log(`표본 ${chosen.length}개, 실패 ${failedCount}개`)
process.exitCode = failedCount === 0 ? 0 : 1

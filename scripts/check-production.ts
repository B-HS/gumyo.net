import { connect } from 'node:tls'
import { SITE_IDS, type SiteId, SITES } from '@shared/constants/site'

type Probe = {
    request: (url: string) => Promise<Pick<Response, 'ok' | 'status'>>
    readCertificateEnd: (host: string) => Promise<Date>
    wait: () => Promise<unknown>
    now: Date
}

const HEALTH_URLS = [`${SITES.gumyo.origin}/api/health`, 'https://api.gumyo.net/api/health/ready']
const ATTEMPTS = 3
const RETRY_DELAY_MS = 15_000
const TIMEOUT_MS = 20_000
const HTTPS_PORT = 443
const CERTIFICATE_DAYS = 10
const DAY_MS = 24 * 60 * 60 * 1000

/** Sites whose domain does not lead to the app yet. Take a site out once its address opens. */
export const SITES_NOT_OPEN: readonly SiteId[] = ['memo']

/** The first page of every open site that has one, and the addresses that tell whether the servers behind them work. */
export const PRODUCTION_URLS = [
    ...SITE_IDS.filter((site) => site !== 'gumyo' && !SITES_NOT_OPEN.includes(site)).map((site) => `${SITES[site].origin}/`),
    ...HEALTH_URLS,
]

const toMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

const findAnswerProblem = async (url: string, { request }: Probe) => {
    try {
        const { ok, status } = await request(url)
        return ok ? null : `응답 ${status}`
    } catch (error) {
        return toMessage(error)
    }
}

const findCertificateProblem = async (url: string, { readCertificateEnd, now }: Probe) => {
    try {
        const daysLeft = Math.floor(((await readCertificateEnd(new URL(url).hostname)).getTime() - now.getTime()) / DAY_MS)
        return daysLeft >= CERTIFICATE_DAYS ? null : `인증서가 ${daysLeft}일 뒤에 끝난다`
    } catch (error) {
        return toMessage(error)
    }
}

/** Returns one message per address that does not answer or whose certificate ends soon. An address gets three chances. */
export const findProductionProblems = async (urls: readonly string[], probe: Probe, attempt = 1): Promise<string[]> => {
    const results = await Promise.all(
        urls.map(async (url) => ({ url, problem: (await findAnswerProblem(url, probe)) ?? (await findCertificateProblem(url, probe)) })),
    )
    const failed = results.filter(({ problem }) => problem !== null)
    if (failed.length === 0) return []
    if (attempt === ATTEMPTS) return failed.map(({ url, problem }) => `${url}: ${problem}`)

    await probe.wait()
    return findProductionProblems(
        failed.map(({ url }) => url),
        probe,
        attempt + 1,
    )
}

const readCertificateEnd = (host: string) =>
    new Promise<Date>((resolve, reject) => {
        const socket = connect({ host, port: HTTPS_PORT, servername: host, timeout: TIMEOUT_MS }, () => {
            resolve(new Date(socket.getPeerCertificate().valid_to))
            socket.end()
        })
        socket.once('timeout', () => socket.destroy(new Error('인증서를 읽지 못했다')))
        socket.once('error', reject)
    })

if (import.meta.main) {
    const problems = await findProductionProblems(PRODUCTION_URLS, {
        request: (url) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'gumyo-check' } }),
        readCertificateEnd,
        wait: () => Bun.sleep(RETRY_DELAY_MS),
        now: new Date(),
    })
    if (problems.length > 0) {
        process.stderr.write(`${problems.join('\n')}\n`)
        process.exit(1)
    }
    process.stdout.write(`운영을 확인했다: 주소 ${PRODUCTION_URLS.length}개\n`)
}

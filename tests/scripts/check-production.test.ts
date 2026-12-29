import { expect, test } from 'bun:test'
import { findProductionProblems, PRODUCTION_URLS, SITES_NOT_OPEN } from '@scripts/check-production'
import { SITE_IDS, SITES } from '@shared/constants/site'

const NOW = new Date('2027-01-01T00:00:00Z')
const URL_A = 'https://a.example.test/'
const URL_B = 'https://b.example.test/'

const createProbe = (answers: Record<string, (number | Error)[]>, certificateEnd = '2027-03-01T00:00:00Z') => {
    const waits: number[] = []
    const requests: string[] = []
    return {
        waits,
        requests,
        now: NOW,
        request: async (url: string) => {
            const count = requests.filter((requested) => requested === url).length
            requests.push(url)
            const answer = answers[url]?.[count] ?? 200
            if (answer instanceof Error) throw answer
            return { ok: answer < 400, status: answer }
        },
        readCertificateEnd: async () => new Date(certificateEnd),
        wait: async () => waits.push(1),
    }
}

test('열린 사이트 가운데 첫 화면이 있는 것과 상태 주소를 모두 본다', () => {
    const origins = SITE_IDS.filter((site) => !SITES_NOT_OPEN.includes(site)).map((site) => SITES[site].origin)

    expect(PRODUCTION_URLS).toHaveLength(origins.length + 1)
    for (const origin of origins) expect(PRODUCTION_URLS.some((url) => url.startsWith(`${origin}/`))).toBe(true)
})

test('모두 정상이면 한 번만 묻는다', async () => {
    const probe = createProbe({})

    expect(await findProductionProblems([URL_A, URL_B], probe)).toEqual([])
    expect(probe.requests).toEqual([URL_A, URL_B])
    expect(probe.waits).toHaveLength(0)
})

test('잠깐 실패한 주소는 알리지 않고 그 주소만 다시 묻는다', async () => {
    const probe = createProbe({ [URL_A]: [503, new Error('연결이 끊겼다')] })

    expect(await findProductionProblems([URL_A, URL_B], probe)).toEqual([])
    expect(probe.requests).toEqual([URL_A, URL_B, URL_A, URL_A])
})

test('세 번 모두 실패한 주소를 이유와 함께 알린다', async () => {
    const probe = createProbe({ [URL_A]: [503, 503, 503], [URL_B]: [404, 404, new Error('연결이 끊겼다')] })

    expect(await findProductionProblems([URL_A, URL_B], probe)).toEqual([`${URL_A}: 응답 503`, `${URL_B}: 연결이 끊겼다`])
    expect(probe.waits).toHaveLength(2)
})

test('곧 끝나는 인증서를 알린다', async () => {
    expect(await findProductionProblems([URL_A], createProbe({}, '2027-01-11T00:00:00Z'))).toEqual([])
    expect(await findProductionProblems([URL_A], createProbe({}, '2027-01-06T12:00:00Z'))).toEqual([`${URL_A}: 인증서가 5일 뒤에 끝난다`])
})

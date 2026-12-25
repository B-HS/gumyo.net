import { describe, expect, test } from 'bun:test'
import { setUpFakeHub } from '@tests/support/fake-hub'

const { getReport, getReportList } = await import('@entities/trender/report/report')

const hub = setUpFakeHub()

const REPORT = { id: 5, kind: 'weekly', vendor: null, title: 'A &amp; B', periodStart: '2026-10-27', periodEnd: '2026-11-02' }

describe('리포트', () => {
    test('목록은 60개를 받아 60초 저장한다', async () => {
        hub.answerPage([REPORT])

        expect(await getReportList({ kind: 'weekly', lang: 'ja' })).toMatchObject([{ id: 5, title: 'A & B' }])
        await getReportList({ scope: 'vendor', kind: 'daily' })
        expect(hub.requests.map(({ url }) => url)).toEqual([
            '/api/trender/reports?kind=weekly&lang=ja&limit=60',
            '/api/trender/reports?scope=vendor&kind=daily&limit=60',
        ])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['reports'], revalidate: 60 } })
    })

    test('상세는 인용을 주고 자기 태그만 붙인다', async () => {
        const citations = [{ number: 1, articleId: 101 }]
        hub.answer({ ...REPORT, markdown: '소식 [#1]', citations })

        expect(await getReport(5)).toMatchObject({ markdown: '소식 [#1]', citations })
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['trender:report:5'], revalidate: 600 } })
    })

    test('없는 리포트는 null 이다', async () => {
        hub.reject('TRENDER_REPORT_NOT_FOUND', 404)

        expect(await getReport(6)).toBeNull()
    })
})

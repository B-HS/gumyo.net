import { afterEach, expect, mock, test } from 'bun:test'
import { listMetricsFields } from '@entities/gumyo/metrics-log/metrics-field'
import { getMetricsSeries, listMetricsLogs } from '@entities/gumyo/metrics-log/metrics-log.api'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const LOG = { deviceId: 'mac', tokenAlias: 'demo', hostname: null, agentVersion: null, payload: { load: 1 }, receivedAt: '2026-12-25T00:30:00.000Z' }

afterEach(() => mock.restore())

test('쪽을 건너뛸 수로 바꾸고, 같은 때에 받은 기록도 자리로 가린다', async () => {
    const pagination = { page: 2, limit: 30, total: 32, totalPages: 2 }
    const calls = stubHub(() => Response.json({ success: true, data: [LOG, LOG], pagination }))
    const { data } = await listMetricsLogs({ deviceId: 'mac', from: '2026-12-25', page: 2 })

    expect(data.map(({ position }) => position)).toEqual([30, 31])
    expect(calls.map(({ path }) => path)).toEqual([
        `/api/metrics/logs?deviceId=mac&from=${encodeURIComponent('2026-12-25T00:00:00+09:00')}&limit=30&offset=30`,
    ])
})

test('추이는 잰 시각과 값의 배열로 읽는다', async () => {
    const calls = stubHub(() => createDataResponse({ points: [{ t: LOG.receivedAt, v: 1.5 }] }))

    expect(await getMetricsSeries({ deviceId: 'mac', field: 'cpu.usage' })).toEqual([{ measuredAt: LOG.receivedAt, value: 1.5 }])
    expect(calls.map(({ path }) => path)).toEqual(['/api/metrics/series?deviceId=mac&field=cpu.usage'])
})

test('hub 가 찾을 수 있는 수의 길만 고른다', () => {
    const payload = { 'cpu': { 'cores': [{ usage: 3 }, { usage: 4 }], 'name': 'M4', 'a.b': 1 }, 'load': 0, 'disk free': 2, 'none': null }

    expect(listMetricsFields(payload)).toEqual(['cpu.cores.0.usage', 'cpu.cores.1.usage', 'load'])
})

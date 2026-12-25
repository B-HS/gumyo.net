import { describe, expect, test } from 'bun:test'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import { DEFAULT_SCHEDULE_KINDS } from '@shared/trip/constants/trip'
import { parseTripTemplateJson } from '@shared/trip/lib/trip-template'

const JSON_INDENT = 4

describe('parseTripTemplateJson', () => {
    test('내보낸 형식의 JSON 을 템플릿으로 파싱한다', () => {
        const parsed = parseTripTemplateJson(JSON.stringify(MODEL_EXAMPLE_TRIP_TEMPLATE, null, JSON_INDENT))
        expect(parsed?.title).toBe('타이베이 모델 일정')
        expect(parsed?.days.length).toBe(MODEL_EXAMPLE_TRIP_TEMPLATE.days.length)
    })

    test('출발 공항을 생략하면 null 로 채운다', () => {
        const { departureAirportCode, ...template } = MODEL_EXAMPLE_TRIP_TEMPLATE
        expect(departureAirportCode).toBe('ICN')
        expect(parseTripTemplateJson(JSON.stringify(template))?.departureAirportCode).toBeNull()
    })

    test('출발 공항이 AIRPORTS 키가 아니면 null 을 반환한다', () => {
        expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, departureAirportCode: 'ZZZ' }))).toBeNull()
    })

    test('출발 공항을 그대로 왕복한다', () => {
        expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, departureAirportCode: 'PUS' }))?.departureAirportCode).toBe(
            'PUS',
        )
    })

    test('사이드바 링크가 http 주소가 아니면 null 을 반환한다', () => {
        const template = { ...MODEL_EXAMPLE_TRIP_TEMPLATE, sidebarLinks: [{ label: '안내', url: 'javascript:alert(1)', description: null }] }
        expect(parseTripTemplateJson(JSON.stringify(template))).toBeNull()
    })

    test('사이드바 소개 문구와 링크를 함께 파싱한다', () => {
        const template = {
            ...MODEL_EXAMPLE_TRIP_TEMPLATE,
            sidebarNote: '예매 링크를 모아 두었습니다.',
            sidebarLinks: [{ label: '공식 예매', url: 'https://ticket.example.com', description: null }],
        }
        const parsed = parseTripTemplateJson(JSON.stringify(template))
        expect(parsed?.sidebarNote).toBe('예매 링크를 모아 두었습니다.')
        expect(parsed?.sidebarLinks[0]?.label).toBe('공식 예매')
    })

    test('일정 종류를 생략하면 기본 3가지로 채운다', () => {
        const { scheduleKinds, ...template } = MODEL_EXAMPLE_TRIP_TEMPLATE
        expect(scheduleKinds.length).toBe(4)
        const defaultableTemplate = {
            ...template,
            days: template.days.map((day) => ({
                ...day,
                scheduleItems: day.scheduleItems.map((item) => ({ ...item, kind: 'planned' })),
            })),
        }
        expect(parseTripTemplateJson(JSON.stringify(defaultableTemplate))?.scheduleKinds.map((kind) => kind.key)).toEqual(
            DEFAULT_SCHEDULE_KINDS.map((kind) => kind.key),
        )
    })

    test('일정 종류가 비어 있으면 null 을 반환한다', () => {
        expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, scheduleKinds: [] }))).toBeNull()
    })

    test('일정 종류 키가 중복되면 null 을 반환한다', () => {
        const scheduleKinds = [...DEFAULT_SCHEDULE_KINDS, { ...DEFAULT_SCHEDULE_KINDS[0]!, label: '계획 2' }]
        expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, scheduleKinds }))).toBeNull()
    })

    test('일정 항목이 목록에 없는 종류를 가리키면 null 을 반환한다', () => {
        const scheduleKinds = DEFAULT_SCHEDULE_KINDS.filter((kind) => kind.key !== 'confirmed')
        expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, scheduleKinds }))).toBeNull()
    })

    test('JSON 이 아니면 null 을 반환한다', () => {
        expect(parseTripTemplateJson('트립 아님')).toBeNull()
    })

    test('스키마에 맞지 않으면 null 을 반환한다', () => {
        expect(parseTripTemplateJson(JSON.stringify({ title: '제목만 있는 JSON' }))).toBeNull()
    })

    test('달력에 없는 날짜는 받지 않는다', () => {
        const [day] = MODEL_EXAMPLE_TRIP_TEMPLATE.days
        const date = '2026-02-30'
        const templates = [{ startDate: date }, { endDate: date }, { verifiedOn: date }, { days: [{ ...day, date }] }]

        templates.forEach((fields) => expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, ...fields }))).toBeNull())
    })

    test('배열이나 원시값이면 null 을 반환한다', () => {
        expect(parseTripTemplateJson('[]')).toBeNull()
        expect(parseTripTemplateJson('42')).toBeNull()
    })

    test.each(['javascript:alert(1)', 'data:text/html,test'])('숙소, 메모, 예매, 안내의 링크로 %s 를 받지 않는다', (url) => {
        const [day] = MODEL_EXAMPLE_TRIP_TEMPLATE.days
        const templates = [
            { lodgings: [{ name: '숙소', url }] },
            { days: [{ ...day, notes: [{ linkLabel: '메모', linkUrl: url }] }] },
            { bookings: [{ title: '예매', linkUrl: url }] },
            { infoSections: [{ title: '안내', blocks: [{ linkUrl: url }] }] },
        ]

        templates.forEach((fields) => expect(parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, ...fields }))).toBeNull())
    })

    test('메일과 전화 링크는 받는다', () => {
        const lodgings = ['mailto:stay@example.com', 'tel:+81-6-0000-0000'].map((url) => ({ name: '숙소', url }))
        const parsed = parseTripTemplateJson(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, lodgings }))
        expect(parsed?.lodgings.map(({ url }) => url)).toEqual(lodgings.map(({ url }) => url))
    })
})

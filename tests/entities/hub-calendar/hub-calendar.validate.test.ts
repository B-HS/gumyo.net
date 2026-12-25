import { describe, expect, test } from 'bun:test'
import {
    calendarEventFormSchema,
    createCalendarEventFormSchema,
    calendarGroupChangesSchema,
    calendarGroupFormSchema,
    calendarIdSchema,
    dateRangeSchema,
} from '@entities/hub-calendar/hub-calendar.validate'

const validEvent = {
    title: '회의',
    startDate: '2026-03-15',
    endDate: '2026-03-15',
    groupId: 'work',
    isAllDay: true,
}

const timedEvent = { ...validEvent, isAllDay: false, startTime: '09:00', endTime: '10:00' }

const errorsOf = (input: Record<string, unknown>) => {
    const issues = calendarEventFormSchema.safeParse({ ...validEvent, ...input }).error?.issues ?? []
    return issues.map(({ path, message }) => [path.join('.'), message])
}

describe('통과하는 일정', () => {
    test.each([
        ['종일 일정은 시각이 없어도 된다', validEvent],
        ['선택 항목', { ...validEvent, description: '팀 주간 회의', location: '회의실 A', status: 'confirmed', color: 'bg-blue-500' }],
        ['그룹 없음과 색 없음', { ...validEvent, groupId: null }],
        ['종일이면 지운 시각을 검사하지 않는다', { ...validEvent, startTime: '', endTime: '' }],
        ['다른 날에 끝나면 종료 시각이 일러도 된다', { ...timedEvent, endDate: '2026-03-16', startTime: '23:00', endTime: '01:00' }],
        ['9색 밖의 색', { ...validEvent, color: '#3b82f6' }],
    ])('%s', (_name, input) => {
        expect(calendarEventFormSchema.safeParse(input).success).toBe(true)
    })

    test.each(['confirmed', 'tentative', 'cancelled'])('상태 %s', (status) => {
        expect(errorsOf({ status })).toEqual([])
    })

    test('제목의 앞뒤 공백을 지운다', () => {
        expect(calendarEventFormSchema.parse({ ...validEvent, title: '  회의 ' }).title).toBe('회의')
    })
})

describe('필드별 문구', () => {
    test.each([
        ['제목 없음', { title: '' }, [['title', '제목을 입력하세요.']]],
        ['공백뿐인 제목', { title: '   ' }, [['title', '제목을 입력하세요.']]],
        ['제목 길이', { title: 'a'.repeat(501) }, [['title', '500자 이하로 입력하세요.']]],
        ['설명 길이', { description: 'a'.repeat(5001) }, [['description', '5000자 이하로 입력하세요.']]],
        ['장소 길이', { location: 'a'.repeat(501) }, [['location', '500자 이하로 입력하세요.']]],
        ['빈 시작일', { startDate: '' }, [['startDate', '날짜를 올바르게 입력하세요.']]],
        ['날짜 형식', { startDate: '2026/03/15' }, [['startDate', '날짜를 올바르게 입력하세요.']]],
        ['빈 종료일은 순서 문구와 섞이지 않는다', { endDate: '' }, [['endDate', '날짜를 올바르게 입력하세요.']]],
        ['없는 날짜', { startDate: '2026-02-31' }, [['startDate', '날짜를 올바르게 입력하세요.']]],
        ['종료일이 시작일보다 앞', { startDate: '2026-03-20', endDate: '2026-03-15' }, [['endDate', '종료일은 시작일과 같거나 이후여야 합니다.']]],
        ['시각 형식', { ...timedEvent, startTime: '9:00' }, [['startTime', '시간을 올바르게 입력하세요.']]],
        ['없는 시각', { ...timedEvent, endTime: '24:00' }, [['endTime', '시간을 올바르게 입력하세요.']]],
        [
            '종일이 아니면 두 시각이 모두 필요하다',
            { isAllDay: false },
            [
                ['startTime', '시간을 올바르게 입력하세요.'],
                ['endTime', '시간을 올바르게 입력하세요.'],
            ],
        ],
        ['같은 날 종료 시각이 이름', { ...timedEvent, endTime: '08:00' }, [['endTime', '종료 시간은 시작 시간보다 늦어야 합니다.']]],
        ['같은 날 같은 시각', { ...timedEvent, endTime: '09:00' }, [['endTime', '종료 시간은 시작 시간보다 늦어야 합니다.']]],
        ['그 밖의 값', { status: 'invalid' }, [['status', '입력값을 확인하세요.']]],
        ['빈 그룹 ID', { groupId: '' }, [['groupId', '입력값을 확인하세요.']]],
    ])('%s', (_name, input, errors) => {
        expect(errorsOf(input)).toEqual(errors)
    })

    test('여러 필드가 함께 실패하면 필드마다 문구를 붙인다', () => {
        expect(errorsOf({ title: '', description: 'a'.repeat(5001), startDate: '2026-03-20', endDate: '2026-03-15' })).toEqual([
            ['title', '제목을 입력하세요.'],
            ['description', '5000자 이하로 입력하세요.'],
            ['endDate', '종료일은 시작일과 같거나 이후여야 합니다.'],
        ])
    })

    test('hub 가 받는 길이까지는 통과한다', () => {
        expect(errorsOf({ title: 'a'.repeat(500), description: 'a'.repeat(5000), location: 'a'.repeat(500), color: 'a'.repeat(50) })).toEqual([])
    })
})

describe('일정 수정', () => {
    const readErrors = (opened: Parameters<typeof createCalendarEventFormSchema>[0], input: Record<string, unknown>) => {
        const issues = createCalendarEventFormSchema(opened).safeParse({ ...validEvent, ...opened, ...input }).error?.issues ?? []
        return issues.map(({ path, message }) => [path.join('.'), message])
    }

    const zeroLength = { startDate: '2026-03-15', endDate: '2026-03-15', startTime: '09:00', endTime: '09:00', isAllDay: false }

    test.each([
        ['길이가 0', zeroLength],
        ['끝 시각이 앞', { ...zeroLength, endTime: '08:00' }],
        ['끝 날짜가 앞', { ...zeroLength, endDate: '2026-03-14' }],
        ['종료 시각이 없음', { ...zeroLength, endTime: undefined }],
    ])('기간을 바꾸지 않으면 저장된 그대로 두고 제목을 고칠 수 있다: %s', (_name, opened) => {
        expect(readErrors(opened, { title: '새 제목' })).toEqual([])
        expect(readErrors(opened, { title: '' })).toEqual([['title', '제목을 입력하세요.']])
    })

    test('없던 시각이 빈 입력칸으로 와도 기간을 바꾸지 않은 것이다', () => {
        const opened = { ...zeroLength, startTime: undefined, endTime: undefined }

        expect(readErrors(opened, { title: '새 제목', startTime: '', endTime: '' })).toEqual([])
        expect(readErrors(opened, { startTime: '09:00', endTime: '' })).toEqual([['endTime', '시간을 올바르게 입력하세요.']])
    })

    test.each([
        ['시작 시각', { startTime: '09:30' }, [['endTime', '종료 시간은 시작 시간보다 늦어야 합니다.']]],
        ['종료 시각', { endTime: '08:00' }, [['endTime', '종료 시간은 시작 시간보다 늦어야 합니다.']]],
        ['지운 종료 시각', { endTime: '' }, [['endTime', '시간을 올바르게 입력하세요.']]],
        ['시작일', { startDate: '2026-03-16' }, [['endDate', '종료일은 시작일과 같거나 이후여야 합니다.']]],
        ['종료일', { endDate: '2026-03-14' }, [['endDate', '종료일은 시작일과 같거나 이후여야 합니다.']]],
    ])('기간을 하나라도 바꾸면 새 일정처럼 검사한다: %s', (_name, input, errors) => {
        expect(readErrors(zeroLength, input)).toEqual(errors)
    })

    test('종일을 끄면 두 시각이 모두 필요하다', () => {
        expect(readErrors({ ...zeroLength, startTime: undefined, endTime: undefined, isAllDay: true }, { isAllDay: false })).toEqual([
            ['startTime', '시간을 올바르게 입력하세요.'],
            ['endTime', '시간을 올바르게 입력하세요.'],
        ])
    })
})

describe('그룹', () => {
    test('이름의 앞뒤 공백을 지우고 저장된 색을 그대로 둔다', () => {
        expect(calendarGroupFormSchema.parse({ name: ' 업무 ', color: '#3b82f6' })).toEqual({ name: '업무', color: '#3b82f6' })
    })

    test.each([
        ['', '그룹 이름을 입력하세요.'],
        ['  ', '그룹 이름을 입력하세요.'],
        ['a'.repeat(256), '255자 이하로 입력하세요.'],
    ])('이름이 비었거나 길면 거절한다', (name, message) => {
        expect(calendarGroupFormSchema.safeParse({ name, color: 'bg-blue-500' }).error?.issues.map((issue) => issue.message)).toEqual([message])
    })

    test('수정은 넘긴 항목만 남긴다', () => {
        expect(calendarGroupChangesSchema.parse({ isVisible: false })).toEqual({ isVisible: false })
        expect(calendarGroupChangesSchema.safeParse({ name: '' }).success).toBe(false)
    })
})

describe('calendarIdSchema', () => {
    test.each(['e1', 'ABC-1@example.com', '일정/1?x=#', 'a..b', 'a'.repeat(255)])('외부 앱이 만든 값을 받는다: %s', (id) => {
        expect(calendarIdSchema.safeParse(id).success).toBe(true)
    })

    test.each(['', '.', '..', 'a'.repeat(256)])('경로를 바꾸거나 길이가 틀린 값을 거절한다: %p', (id) => {
        expect(calendarIdSchema.safeParse(id).success).toBe(false)
    })
})

test('기간은 있는 날짜이고 끝이 시작보다 앞서지 않는다', () => {
    expect(dateRangeSchema.safeParse({ startDate: '2026-03-01', endDate: '2026-03-01' }).success).toBe(true)
    expect(dateRangeSchema.safeParse({ startDate: '2026-03-02', endDate: '2026-03-01' }).success).toBe(false)
    expect(dateRangeSchema.safeParse({ startDate: '2026-02-30', endDate: '2026-03-01' }).success).toBe(false)
})

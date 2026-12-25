import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import { createLineFinder, readJson, toFieldIssues } from '@features/gumyo/json-editor/json-issue'

describe('readJson', () => {
    test('올바른 JSON 은 읽은 값을 돌려준다', () => {
        expect(readJson('{ "이름": "a\\n", "b": [1, -2.5e3, true, null, {}] }')).toEqual({
            isValid: true,
            value: { 이름: 'a\n', b: [1, -2500, true, null, {}] },
        })
    })

    test.each([
        { name: '빈 글', text: '', line: 1, column: 1, message: '값이 필요합니다.' },
        { name: '쉼표가 빠짐', text: '{\n  "a": 1\n  "b": 2\n}', line: 2, column: 8, message: '쉼표나 닫는 괄호가 필요합니다.' },
        { name: '객체의 끝 쉼표', text: '{\n  "a": 1,\n}', line: 2, column: 9, message: '닫는 괄호 앞의 쉼표를 지우세요.' },
        { name: '목록의 끝 쉼표', text: '[1,\n2,\n]', line: 2, column: 2, message: '닫는 괄호 앞의 쉼표를 지우세요.' },
        { name: '작은따옴표 이름', text: "{\n  'a': 1\n}", line: 2, column: 3, message: '큰따옴표로 묶은 이름이 필요합니다.' },
        { name: '콜론이 빠짐', text: '{"a" 1}', line: 1, column: 4, message: '이름 뒤에 콜론이 필요합니다.' },
        { name: '값이 빠짐', text: '{"a": }', line: 1, column: 7, message: '값이 필요합니다.' },
        { name: '닫히지 않은 글자', text: '{\n  "a": "b\n}', line: 2, column: 8, message: '큰따옴표가 닫히지 않았거나 쓸 수 없는 글자가 있습니다.' },
        { name: '닫히지 않은 괄호', text: '[\n  1', line: 2, column: 3, message: '쉼표나 닫는 괄호가 필요합니다.' },
        { name: '끝난 뒤의 글자', text: '{}\n}', line: 2, column: 1, message: '닫는 괄호 뒤에 다른 글자가 있습니다.' },
    ])('$name: 줄과 칸을 알린다', ({ text, line, column, message }) => {
        expect(readJson(text)).toEqual({ isValid: false, issue: { line, column, message } })
    })
})

test('경로의 줄을 찾고 없는 항목은 가까운 위 항목의 줄을 쓴다', () => {
    const findLine = createLineFinder('{\n  "works": [\n    {\n      "name": { "ko": "\\"\x85" }\n    },\n    {}\n  ],\n  "a-b": 1\n}')

    expect(['works[0].name.ko', 'works.0.name', 'works[1].name.ko', '["a-b"]', 'none', ''].map(findLine)).toEqual([4, 4, 6, 8, 1, 1])
})

test('모양 오류를 경로와 한국어 문장으로 바꾼다', () => {
    const schema = z.strictObject({
        works: z.array(z.object({ name: z.object({ ko: z.string() }) })).max(1),
        email: z.email(),
        title: z.string().min(1),
        count: z.number().positive(),
        kind: z.enum(['web', 'ats']),
        period: z.string().refine((value) => value !== '', '기간을 입력하세요.'),
        note: z.string().refine((value) => value !== ''),
    })
    const toMessages = (value: unknown) => {
        const { error } = schema.safeParse(value)
        return error && Object.fromEntries(toFieldIssues(error).map(({ path, message }) => [path, message]))
    }
    const valid = { works: [], email: 'a@example.com', title: 'a', count: 1, kind: 'web', period: 'a', note: 'a' }

    expect(
        toMessages({
            ...valid,
            'works': [{ name: { ko: 1 } }],
            'email': 'a',
            'title': '',
            'count': 0,
            'kind': 'pdf',
            'period': '',
            'note': '',
            'a-b': 1,
        }),
    ).toEqual({
        'works[0].name.ko': '글자 형식이어야 합니다.',
        'email': '이메일 형식이어야 합니다.',
        'title': '1자 이상이어야 합니다.',
        'count': '값이 올바르지 않습니다.',
        'kind': 'web, ats 중 하나여야 합니다.',
        'period': '기간을 입력하세요.',
        'note': '값이 올바르지 않습니다.',
        '["a-b"]': '쓸 수 없는 이름입니다.',
    })
    expect(toMessages({ ...valid, works: [{ name: { ko: 'a' } }, { name: { ko: 'b' } }] })).toEqual({ works: '1개 이하이어야 합니다.' })
})

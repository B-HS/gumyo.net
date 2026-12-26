import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { BUNDLED_SOURCE, TABLE_SOURCE } from '@tests/support/rbms/create-course-catalog'

mockNextIntl(ko)

const { CourseSourceNotice } = await import('@features/rbms/course/course-source-notice')

const SP_KEYS = 7
const DP_KEYS = 14
const { source: text } = ko.pages.course
const open = (props: Parameters<typeof CourseSourceNotice>[0]) => render(<CourseSourceNotice {...props} />).container.textContent ?? ''

test('파일로 받은 코스는 제작자, 파일 이름, 받은 날, 해시의 앞 12자를 적는다', () => {
    const content = open({ source: BUNDLED_SOURCE, keys: SP_KEYS })

    expect(content).toContain('시험 제작자')
    expect(content).toContain('course.zip')
    expect(content).toContain('2026.10.23 받음')
    expect(content).toContain('SHA-256 abcdef012345 ')
    expect(content).not.toContain(text.dpNote)
    expect(screen.getByRole('link', { name: new RegExp(text.officialPage) }).getAttribute('href')).toBe(BUNDLED_SOURCE.page_url)
})

test('제약을 읽은 곳은 호스트와 받은 날로 적고, 없으면 줄을 뺀다', () => {
    const content = open({ source: BUNDLED_SOURCE, keys: SP_KEYS })
    expect(content).toContain('rules.example.test')
    expect(content).toContain('(2026.10.22 받음)')

    expect(open({ source: { ...BUNDLED_SOURCE, detail: {} }, keys: SP_KEYS }).split(text.constraints)).toHaveLength(1)
})

test('DP 코스에만 DP 값의 안내를 더한다', () => {
    expect(open({ source: BUNDLED_SOURCE, keys: DP_KEYS })).toContain(text.dpNote)
})

test('표에서 받은 코스는 한국 시각과 원본 표의 링크를 적는다', () => {
    const content = open({ source: TABLE_SOURCE, keys: DP_KEYS })

    expect(content).toContain('시험 난이도표(시험 제작자)')
    expect(content).toContain('2026.10.24 05:00 (KST)')
    expect(content).not.toContain(text.dpNote)
    expect(screen.getByRole('link', { name: new RegExp(text.originalTable) }).getAttribute('href')).toBe(TABLE_SOURCE.page_url)
})

test('웹 주소가 아니면 링크로 만들지 않고 글자만 보인다', () => {
    const content = open({ source: { ...TABLE_SOURCE, page_url: 'javascript:alert(1)' }, keys: SP_KEYS })

    expect(content).toContain(text.originalTable)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
})

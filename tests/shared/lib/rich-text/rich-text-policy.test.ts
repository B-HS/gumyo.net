import { describe, expect, test } from 'bun:test'
import { getRichTextHeadingTag } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_HEADING_LEVELS, RICH_TEXT_LINK_OPTIONS, RICH_TEXT_YOUTUBE_OPTIONS } from '@shared/lib/rich-text/rich-text.constant'
import { FILE_POLICY, WEB_POLICY } from '@tests/support/rich-text-test-policy'

const POST_TITLE_HEADING_RANK = 2

test('스키마는 확장에서 한 번 만들어 정책에 담는다', () => {
    expect(Object.keys(WEB_POLICY.schema.nodes)).toContain('youtube')
    expect(Object.keys(FILE_POLICY.schema.nodes)).not.toContain('youtube')
    expect(Object.keys(WEB_POLICY.schema.marks)).not.toContain('underline')
})

test('링크는 http 와 https 주소만 받는다', () => {
    expect(['https://example.com', 'HTTP://example.com'].every(RICH_TEXT_LINK_OPTIONS.isAllowedUri)).toBe(true)
    expect(['javascript:alert(1)', 'mailto:a@example.com', '//example.com', ''].some(RICH_TEXT_LINK_OPTIONS.isAllowedUri)).toBe(false)
})

test('편집 중에 링크를 눌러도 열지 않고 유튜브는 쿠키 없는 주소를 쓴다', () => {
    expect(RICH_TEXT_LINK_OPTIONS.openOnClick).toBe(false)
    expect(RICH_TEXT_YOUTUBE_OPTIONS.nocookie).toBe(true)
})

describe('getRichTextHeadingTag', () => {
    test('제목 단계를 정책의 태그로 바꾼다', () => {
        expect(RICH_TEXT_HEADING_LEVELS.map((level) => getRichTextHeadingTag(FILE_POLICY.headingTags, level))).toEqual(['h3', 'h4'])
        expect(RICH_TEXT_HEADING_LEVELS.map((level) => getRichTextHeadingTag(WEB_POLICY.headingTags, level))).toEqual(['h2', 'h3'])
    })

    test('글 제목이 h2 인 정책은 모든 단계가 글 제목보다 아래다', () => {
        const ranks = RICH_TEXT_HEADING_LEVELS.map((level) => Number(getRichTextHeadingTag(FILE_POLICY.headingTags, level).slice(1)))

        expect(ranks.every((rank) => rank > POST_TITLE_HEADING_RANK)).toBe(true)
        expect(ranks).toEqual(ranks.toSorted((left, right) => left - right))
    })

    test('허용하지 않는 단계는 첫 단계의 태그로 처리한다', () => {
        for (const level of [1, '2', undefined]) expect(getRichTextHeadingTag(FILE_POLICY.headingTags, level)).toBe('h3')
    })
})

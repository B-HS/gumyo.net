import { expect, test } from 'bun:test'
import { extractBySelectors, extractNuxtBody, resolveHtmlUrls } from '@scripts/trender/html'

const BASE_URL = 'https://example.com/blog/post'

test('고른 자리 가운데 글이 가장 긴 것을 스크립트 없이 준다', () => {
    const html = '<main>짧다</main><article><p>더 긴 본문이다</p><script>alert(1)</script></article>'
    expect(extractBySelectors(html, ['main', 'article'])).toBe('<p>더 긴 본문이다</p>')
})

test('자리가 없거나 비어 있으면 null 이다', () => {
    expect(extractBySelectors('<article> </article>', ['article', '#none'])).toBeNull()
})

test('Nuxt 자료에서 가장 긴 HTML 을 준다', () => {
    const data = JSON.stringify([1, { a: 2 }, '<p>짧다</p>', '<p>더 긴 본문이다</p>', '태그가 없는 아주 긴 글자는 본문이 아니다']).replaceAll(
        '</',
        '<\\/',
    )
    expect(extractNuxtBody(`<script type="application/json" id="__NUXT_DATA__">${data}</script>`)).toBe('<p>더 긴 본문이다</p>')
})

test('Nuxt 자료가 없으면 null 이고, 모양이 다르면 실패다', () => {
    expect(extractNuxtBody('<p>본문</p>')).toBeNull()
    expect(() => extractNuxtBody('<script id="__NUXT_DATA__">{"a":1}</script>')).toThrow()
})

test('상대 링크와 그림을 원문의 절대 주소로 바꾼다', () => {
    const html = '<p><a href="/x">가</a><a href="#note">나</a><a href="https://other.test/">다</a><img src="../b.png"></p>'
    expect(resolveHtmlUrls(html, BASE_URL)).toBe(
        '<p><a href="https://example.com/x">가</a><a href="#note">나</a><a href="https://other.test/">다</a><img src="https://example.com/b.png"></p>',
    )
})

test('마크다운은 바꾸지 않는다', () => {
    const markdown = '# 제목\n\n- Array<string> & [링크](/x)'
    expect(resolveHtmlUrls(markdown, BASE_URL)).toBe(markdown)
})

import { afterEach, expect, test } from 'bun:test'
import { type CollectedPage, collectPage } from '@entities/memo/clip/collect-page'
import { writeClip, writeOrigin } from '@entities/memo/clip/write-clip'

const LONG = '긴 글이다. '.repeat(40).trim()

const collect = (html: string) => {
    document.body.innerHTML = html
    return collectPage()
}
const PAGE: CollectedPage = { title: '글 [1]', url: 'https://example.com/a', selection: '', article: '' }

afterEach(() => {
    window.getSelection()?.removeAllRanges()
    document.head.innerHTML = ''
    document.body.innerHTML = ''
})

test('메뉴와 단추를 빼고 글이 가장 많은 곳을 고른다', () => {
    const { article } = collect(
        `<nav>메뉴</nav><article>짧은 소개</article><main><h1>제목</h1><p>${LONG}</p><button>공유</button><aside>광고</aside></main>`,
    )
    expect(writeClip({ ...PAGE, article }, 'article', '')).toBe(`# 제목\n\n${LONG}\n`)
})

test('글을 담은 표시가 없는 페이지에서는 글이 모인 곳으로 내려간다', () => {
    const { article } = collect(`<div><div>머리</div><div id="text"><p>${LONG}</p><p>${LONG}</p></div></div>`)
    expect(article).toBe(`<p>${LONG}</p><p>${LONG}</p>`)
})

test('고른 글만 모양과 함께 옮기고, 할 말은 앞에 쓴다. 위험한 주소는 지운다', () => {
    document.body.innerHTML = '<p id="a">앞 <b>굵은</b> <a href="/b">링크</a> <a href="javascript:alert(1)">나쁜 것</a> 뒤</p>'
    const range = document.createRange()
    range.selectNodeContents(document.getElementById('a')!)
    window.getSelection()?.addRange(range)
    const page = collectPage()
    expect(writeClip(page, 'selection', '나중에 읽기\n꼭')).toBe(
        `나중에 읽기\n\n꼭\n\n앞 **굵은** [링크](${new URL('/b', document.baseURI).href}) 나쁜 것 뒤\n`,
    )
    expect(writeClip(page, 'address', '')).toBe('')
    expect(writeOrigin(PAGE)).toBe('[글 \\[1\\]](https://example.com/a)\n')
})

test('페이지로 보내는 함수는 바깥의 것을 쓰지 않는다', () => {
    document.title = '혼자 도는 함수'
    const alone: unknown = new Function(`return (${collectPage.toString()})()`)()
    expect(alone).toMatchObject({ title: '혼자 도는 함수', selection: '' })
})

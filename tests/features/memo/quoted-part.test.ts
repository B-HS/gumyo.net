import { describe, expect, test } from 'bun:test'
import { findQuotedBlocks } from '@features/memo/ask/quoted-part'

const createText = (html: string) => {
    const root = document.createElement('div')
    root.innerHTML = html
    return root
}

const TEXT = createText(`
    <h2 data-block-id="head">서버 비용</h2>
    <p data-block-id="app">앱 서버 18,000원</p>
    <ul><li data-block-id="list"><p data-block-id="item">저장 공간 6,400원</p></li></ul>
    <p data-block-id="other">다음 달에 다시 본다</p>
`)

const findIds = (blockId: string | null, quote: string | null) =>
    findQuotedBlocks(TEXT, { pageId: 'a', blockId, quote }).map((block) => block.getAttribute('data-block-id'))

describe('인용한 자리', () => {
    test('시작하는 블록부터 인용한 글이 이어지는 데까지 찾는다', () => {
        expect(findIds('head', '서버 비용\n앱 서버  18,000원\n저장 공간 6,400원')).toEqual(['head', 'app', 'list'])
        expect(findIds('app', '앱 서버 18,000원')).toEqual(['app'])
    })

    test('글이 바뀌었으면 시작하는 블록만, 블록이 없어졌으면 아무것도 찾지 않는다', () => {
        expect(findIds('app', '지운 글')).toEqual(['app'])
        expect(findIds('app', null)).toEqual(['app'])
        expect(findIds('gone', '앱 서버')).toEqual([])
        expect(findIds(null, '앱 서버')).toEqual([])
    })
})

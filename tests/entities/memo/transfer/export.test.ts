import { describe, expect, test } from 'bun:test'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { ExportJob } from '@entities/memo/transfer/export.type'
import { createPathGiver, planExport } from '@entities/memo/transfer/plan-export'
import { type ExportApi, runExport } from '@entities/memo/transfer/run-export'
import { writeHtmlPage } from '@entities/memo/transfer/write-html'
import { ApiError } from '@shared/api/api-error'
import { readZip } from '@shared/lib/zip/read-zip'
import { createMemoFile } from '@tests/support/create-memo-file'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoSource } from '@tests/support/create-memo-source'

const PAGES = [
    createMemoPage({ id: 'trip', kind: 'folder', title: '여행', position: 'a0' }),
    createMemoPage({ id: 'pack', title: '짐: 옷/신발', parentId: 'trip', position: 'a0', documentRevision: 3 }),
    createMemoPage({ id: 'twin', title: '짐: 옷/신발', parentId: 'trip', position: 'a1', documentRevision: 1 }),
    createMemoPage({ id: 'below', title: '하위', parentId: 'pack', position: 'a0', documentRevision: 1 }),
    createMemoPage({ id: 'plan', title: '일정', position: 'a1', documentRevision: 1 }),
    createMemoPage({ id: 'gone', title: '지운 것', position: 'a2', trashedAt: '2026-12-01T00:00:00.000Z' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a3' }),
    createMemoPage({ id: 'row', title: '비자', parentId: 'tasks', sourceId: 'source', position: 'a0', documentRevision: 2 }),
    createMemoPage({ id: 'bare', title: '환전', parentId: 'tasks', sourceId: 'source', position: 'a1', documentRevision: null }),
]
const TEXTS: Readonly<Record<string, string>> = {
    pack: '[일정](/app/p/plan) ![고양이](/app/f/cat)\n\n[보고서](/app/f/report)\n',
    plan: '[짐](/app/p/pack#b1) [밖의 메모](/app/p/elsewhere) [주소](https://a.example)\n',
    row: '사진 ![고양이](/app/f/cat)\n',
}
const FILE_IDS: Readonly<Record<string, readonly string[]>> = { pack: ['cat', 'report'], row: ['cat'] }

const plan = (rootId: string | null = null, pages: readonly MemoPage[] = PAGES) =>
    planExport({
        pages: new Map(pages.map((page) => [page.id, page])),
        sources: new Map([['source', createMemoSource({ id: 'source', databaseId: 'tasks' })]]),
        rootId,
        getName: ({ title }) => title,
    })

const createApi = (pages: readonly MemoPage[] = PAGES): ExportApi & { asked: string[] } => {
    const asked: string[] = []
    return {
        asked,
        exportPages: async (ids) => {
            asked.push(...ids)
            const [first, ...rest] = ids
            const page = pages.find(({ id }) => id === first)
            const item = page === undefined ? [] : [{ page, markdown: TEXTS[page.id] ?? null, fileIds: [...(FILE_IDS[page.id] ?? [])], values: null }]
            return { items: item, remainingIds: rest, missingIds: page === undefined && first !== undefined ? [first] : [] }
        },
        readCsv: async () => new Blob(['이름\n비자\n환전\n']),
        readFile: async (id) => ({
            ...createMemoFile({ id, name: id === 'cat' ? '고양이 1.png' : 'report.pdf' }),
            url: `https://files.example/${id}`,
        }),
        readContent: async (url) => {
            if (url.endsWith('report')) throw new ApiError('NOT_FOUND', undefined, { status: 404 })
            return new Blob([new Uint8Array([1, 2])], { type: 'image/png' })
        },
    }
}

const run = async (job: Partial<ExportJob>, api = createApi()) => {
    const { items, tables } = plan()
    const counts: number[] = []
    const result = await runExport(
        { format: 'markdown', items, tables, opened: [], origin: 'https://memo.example', language: 'ko', ...job },
        { api, signal: new AbortController().signal, delaysMs: [], onProgress: (count) => counts.push(count) },
    )
    const entries = await readZip(result.archive)
    const texts = new Map(await Promise.all(entries.map(async ({ path, read }) => [path, await (await read()).text()] as const)))
    return { ...result, texts, counts }
}

describe('자리 정하기', () => {
    test('앱에서와 같은 자리에 두고, 이름이 같거나 쓸 수 없는 글자가 있으면 바꾼다', () => {
        const { items, tables } = plan()
        expect(items.map(({ path }) => path)).toEqual(['여행/짐 옷 신발', '여행/짐 옷 신발/하위', '여행/짐 옷 신발 2', '일정', '할 일/비자'])
        expect(tables).toEqual([{ sourceId: 'source', path: '할 일' }])
    })

    test('폴더 하나는 그 안의 것만, 데이터베이스 하나는 표와 행을 담는다', () => {
        expect(plan('trip').items.map(({ path }) => path)).toEqual(['짐 옷 신발', '짐 옷 신발/하위', '짐 옷 신발 2'])
        expect(plan('tasks')).toMatchObject({ items: [{ path: '할 일/비자' }], tables: [{ path: '할 일' }] })
    })

    test('빈 이름과 점으로 시작하는 이름도 파일이 된다', () => {
        const give = createPathGiver()
        expect([give('', '..'), give('', ' /'), give('a', '.env.')]).toEqual(['memo', 'memo 2', 'a/env'])
    })
})

describe('묶음 만들기', () => {
    test('링크는 묶음 안의 자리로 이어지고, 없는 메모는 앱의 주소로 남는다', async () => {
        const { texts, left, count, counts } = await run({})
        expect(texts.get('여행/짐 옷 신발.md')).toBe(
            '# 짐: 옷/신발\n\n[일정](../%EC%9D%BC%EC%A0%95.md) ![고양이](../files/%EA%B3%A0%EC%96%91%EC%9D%B4%201.png)\n\n[보고서](https://memo.example/app/f/report)\n',
        )
        expect(texts.get('일정.md')).toBe(
            '# 일정\n\n[짐](%EC%97%AC%ED%96%89/%EC%A7%90%20%EC%98%B7%20%EC%8B%A0%EB%B0%9C.md) [밖의 메모](https://memo.example/app/p/elsewhere) [주소](https://a.example)\n',
        )
        expect(texts.get('할 일.csv')).toBe('이름\n비자\n환전\n')
        expect([...texts.keys()].filter((path) => path.startsWith('files/'))).toEqual(['files/고양이 1.png'])
        expect(left).toEqual([{ name: 'report.pdf', reason: 'missing-file' }])
        expect(count).toBe(6)
        expect(counts.at(-1)).toBe(6)
    })

    test('잠긴 메모는 이 기기에서 연 것만 넣는다', async () => {
        const encryption = { version: 1, keyId: 'key', wrappedKey: 'x' }
        const pages = PAGES.map((page) => (['plan', 'twin'].includes(page.id) ? { ...page, encryption } : page))
        const opened = [
            { id: 'plan', markdown: '비밀 ![](/app/f/own)', files: [{ id: 'own', name: '사진.png', type: 'image/png', content: new Blob(['x']) }] },
        ]
        const { texts, left } = await run({ opened }, createApi(pages))
        expect(texts.get('일정.md')).toBe('# 일정\n\n비밀 ![](files/%EC%82%AC%EC%A7%84.png)')
        expect(texts.has('여행/짐 옷 신발 2.md')).toBe(false)
        expect(left).toContainEqual({ name: '짐: 옷/신발', reason: 'locked' })
    })
})

describe('HTML 로 쓰기', () => {
    test('앱의 블록을 태그로 바꾸고, 글에 있는 다른 태그는 글로 둔다', () => {
        const html = writeHtmlPage(
            '<제목>',
            '- [x] 끝\n\n<tabs>\n\n<tab title="첫 탭">\n\n글 <u>밑줄</u> <script>x()</script>\n\n</tab>\n\n</tabs>\n\n[나쁜](javascript:alert(1))\n',
            'ko',
        )
        expect(html).toContain('<title>&lt;제목&gt;</title>')
        expect(html).toContain('<div class="tabs">')
        expect(html).toContain('<section class="tab"><h3>첫 탭</h3>')
        expect(html).toContain('글 <u>밑줄</u> &lt;script&gt;x()&lt;/script&gt;')
        expect(html).toContain('<a>나쁜</a>')
    })

    test('메모끼리의 링크가 .html 로 이어진다', async () => {
        const { texts } = await run({ format: 'html' })
        expect(texts.get('여행/짐 옷 신발.html')).toContain('<a href="../%EC%9D%BC%EC%A0%95.html">일정</a>')
    })
})

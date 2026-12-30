import { describe, expect, mock, test } from 'bun:test'
import { PDFDocument } from 'pdf-lib'
import { EMPTY_PROGRESS } from '@entities/memo/transfer/import.type'
import { arrangePdfLines, type PdfLine } from '@entities/memo/transfer/read-pdf'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import { createFakeImportApi } from '@tests/support/fake-import-api'

/** Here the library runs in the page, where the app gives it a worker. */
mock.module('@entities/memo/file/open-pdf', () => ({
    openPdf: async (data: Uint8Array) => {
        const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
        const document = await getDocument({ data: data.slice(), useWasm: false }).promise
        return { document, pageCount: document.numPages, close: () => undefined }
    },
}))
const { planImport } = await import('@entities/memo/transfer/plan-import')
const { runImport } = await import('@entities/memo/transfer/run-import')

const AT = new Date(2026, 10, 5, 9, 30, 0)
const NAMESPACES =
    'xmlns:w="w" xmlns:r="r" xmlns:a="a" xmlns:wp="wp" xmlns:pic="pic" xmlns:mc="mc" xmlns:dc="dc" xmlns:dcterms="dcterms" xmlns:xsi="xsi"'

const createZip = async (files: Readonly<Record<string, string | Blob>>, name: string) => {
    const zip = createZipWriter()
    for (const [path, content] of Object.entries(files)) await zip.add(path, content, AT)
    return new File([zip.finish()], name, { lastModified: AT.getTime() })
}

const run = async (files: readonly File[], fake = createFakeImportApi()) => {
    const plan = await planImport({ files, seed: 'seed', parentId: null, memoParentId: 'row-notes', name: '가져온 메모' })
    const options = { plan, progress: EMPTY_PROGRESS, api: fake.api, signal: new AbortController().signal, delaysMs: [1] }
    return { fake, result: await runImport({ ...options, onNews: () => undefined }) }
}

const p = (text: string, properties = '') => `<w:p><w:pPr>${properties}</w:pPr><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`
const listed = (text: string, id: number, level = 0) => p(text, `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${id}"/></w:numPr>`)
const picture = (id: string) =>
    `<w:p><w:r><w:drawing><wp:inline><wp:docPr descr="바다"/><a:blip r:embed="${id}"/></wp:inline></w:drawing></w:r></w:p>`

const createDocx = (body: string, name = '보고서.docx') =>
    createZip(
        {
            '_rels/.rels': '<Relationships><Relationship Id="a" Type="x/officeDocument" Target="word/document.xml"/></Relationships>',
            'word/document.xml': `<?xml version="1.0"?><w:document ${NAMESPACES}><w:body>${body}<w:sectPr/></w:body></w:document>`,
            'word/_rels/document.xml.rels':
                '<Relationships><Relationship Id="p1" Type="x/image" Target="media/image1.png"/><Relationship Id="p2" Type="x/image" Target="media/image2.emf"/><Relationship Id="l1" Type="x/hyperlink" Target="https://example.com/a?b=1&amp;c=2" TargetMode="External"/></Relationships>',
            'word/styles.xml': `<w:styles ${NAMESPACES}><w:style w:styleId="a3"><w:name w:val="Title"/></w:style><w:style w:styleId="1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="my"><w:name w:val="내 제목"/><w:basedOn w:val="1"/></w:style></w:styles>`,
            'word/numbering.xml': `<w:numbering ${NAMESPACES}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl><w:lvl w:ilvl="1"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
            'word/footnotes.xml': `<w:footnotes ${NAMESPACES}><w:footnote w:id="2">${p('덧붙인 말')}</w:footnote></w:footnotes>`,
            'docProps/core.xml': `<cp ${NAMESPACES}><dcterms:created>2026-03-02T01:00:00Z</dcterms:created></cp>`,
            'word/media/image1.png': new Blob([new Uint8Array([1])], { type: 'image/png' }),
            'word/media/image2.emf': new Blob([new Uint8Array([2])]),
        },
        name,
    )

describe('Word 파일', () => {
    test('제목, 모양, 링크, 목록, 각주를 옮기고 지운 글은 뺀다', async () => {
        const body = [
            p('제주 답사', '<w:pStyle w:val="a3"/>'),
            p('일정', '<w:pStyle w:val="my"/>'),
            '<w:p><w:r><w:rPr><w:b/><w:i w:val="0"/></w:rPr><w:t>굵은</w:t></w:r><w:r><w:t xml:space="preserve"> 글과 </w:t></w:r><w:hyperlink r:id="l1"><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>링크</w:t></w:r></w:hyperlink><w:del><w:r><w:delText>지움</w:delText></w:r></w:del><w:ins><w:r><w:t>!</w:t><w:footnoteReference w:id="2"/></w:r></w:ins></w:p>',
            listed('사과', 1),
            listed('하나', 1, 1),
            listed('둘', 1, 1),
            listed('배', 1),
            p('☒ 끝난 일'),
        ].join('')
        const { fake } = await run([await createDocx(body)])
        expect(fake.findPage('제주 답사')).toMatchObject({ parentId: 'row-notes', createdAt: '2026-03-02T01:00:00.000Z' })
        expect(fake.findPage('제주 답사')?.markdown).toBe(
            '# 일정\n\n**굵은** 글과 [링크](https://example.com/a?b=1&c=2)!\\[1\\]\n\n- 사과\n  1. 하나\n  2. 둘\n- 배\n\n- [x] 끝난 일\n\n---\n\n\\[1\\] 덧붙인 말\n',
        )
    })

    test('그림을 올리고, 브라우저가 못 보는 그림은 뺀다. 표의 합친 칸은 자리를 지킨다', async () => {
        const cell = (text: string, properties = '') => `<w:tc><w:tcPr>${properties}</w:tcPr>${p(text)}</w:tc>`
        const table = `<w:tbl><w:tr>${cell('넓은 칸', '<w:gridSpan w:val="2"/>')}</w:tr><w:tr>${cell('가')}${cell('나')}</w:tr></w:tbl>`
        const { fake, result } = await run([await createDocx(`${picture('p1')}${picture('p2')}${table}`)])
        const [id] = [...fake.files.keys()]
        expect(fake.files.size).toBe(1)
        expect(fake.findPage('보고서')?.markdown).toBe(`![바다](/app/f/${id})\n\n| 넓은 칸 |  |\n| --- | --- |\n| 가 | 나 |\n`)
        expect(result.left).toEqual([])
    })

    test('Word 파일이 아니면 읽지 못했다고 알린다', async () => {
        const { result } = await run([new File(['그냥 글'], 'a.docx')])
        expect(result.left).toEqual([{ name: 'a.docx', reason: 'unreadable' }])
    })
})

describe('PDF', () => {
    const createPdf = async (pages: readonly (readonly { text: string; size?: number; y: number }[])[]) => {
        const pdf = await PDFDocument.create()
        for (const lines of pages) {
            const page = pdf.addPage([400, 600])
            lines.forEach(({ text, size = 12, y }) => page.drawText(text, { x: 40, y, size }))
        }
        return pdf.save()
    }

    test('글을 문단으로 묶어 원래 파일과 함께 넣는다', async () => {
        const bytes = await createPdf([
            [
                { text: 'Island trip', size: 24, y: 550 },
                { text: 'We take the early ferry and walk along the coast to-', y: 500 },
                { text: 'wards the market.', y: 485 },
                { text: 'The second day is free for everyone in the group.', y: 450 },
            ],
        ])
        const { fake } = await run([new File([bytes.slice()], '일정.pdf')])
        const [id] = [...fake.files.keys()]
        expect(fake.findPage('일정')?.markdown).toBe(
            `[일정.pdf](/app/f/${id})\n\n# Island trip\n\nWe take the early ferry and walk along the coast towards the market.\n\nThe second day is free for everyone in the group.\n`,
        )
    })

    test('읽을 수 없는 PDF 는 파일만 붙인다', async () => {
        const { fake, result } = await run([new File(['깨진 파일'], '스캔.pdf')])
        expect(fake.findPage('스캔')?.markdown).toBe(`[스캔.pdf](/app/f/${[...fake.files.keys()][0]})\n`)
        expect(result.left).toEqual([])
    })

    test('글이 있는 묶음 안의 PDF 는 지금처럼 그 글의 첨부다', async () => {
        const { fake } = await run([await createZip({ '글.md': '[보고서](보고서.pdf)', '보고서.pdf': new Blob(['pdf']) }, '묶음.zip')])
        expect(fake.pages.size).toBe(1)
        const alone = await run([await createZip({ 'a.pdf': new Blob(['pdf']), 'b.pdf': new Blob(['pdf']) }, '묶음.zip')])
        expect([...alone.fake.pages.values()].map(({ title }) => title)).toEqual(['묶음', 'a', 'b'])
    })

    test('쪽마다 되풀이되는 줄과 쪽 번호를 빼고, 쪽을 넘는 문단을 잇고, 점은 목록으로 읽는다', () => {
        const line = (text: string, bottom: number, right = 360): PdfLine => ({ text, size: 12, left: 40, right, bottom })
        const pages = [1, 2, 3].map((page) => [
            line('답사 계획서', 580, 90),
            line(`${page}쪽의 첫 줄이 길게`, 500),
            line('이어진다', 485),
            line(`- ${page} -`, 20, 60),
        ])
        expect(writeMarkdown(arrangePdfLines(pages))).toBe('1쪽의 첫 줄이 길게 이어진다 2쪽의 첫 줄이 길게 이어진다 3쪽의 첫 줄이 길게 이어진다\n')
        expect(writeMarkdown(arrangePdfLines([[line('• 사과', 500, 80), line('• 배', 485, 70)]]))).toBe('- 사과\n- 배\n')
    })
})

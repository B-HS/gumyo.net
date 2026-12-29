import { describe, expect, test } from 'bun:test'
import { createRowId } from '@entities/memo/transfer/create-import-id'
import { EMPTY_PROGRESS, type ImportProgress } from '@entities/memo/transfer/import.type'
import { planImport } from '@entities/memo/transfer/plan-import'
import { runImport } from '@entities/memo/transfer/run-import'
import { ApiError } from '@shared/api/api-error'
import { md5 } from '@shared/lib/md5'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import { createFakeImportApi } from '@tests/support/fake-import-api'

const AT = new Date(2026, 10, 5, 9, 30, 0)
const HEX = { trip: '1'.repeat(32), pack: '2'.repeat(32), tasks: '3'.repeat(32), visa: '4'.repeat(32), other: '5'.repeat(32), note: '6'.repeat(32) }

const createZip = async (files: Readonly<Record<string, string | Blob>>, name = '묶음.zip') => {
    const zip = createZipWriter()
    for (const [path, content] of Object.entries(files)) await zip.add(path, content, AT)
    return new File([zip.finish()], name)
}

const run = async (files: readonly File[], fake = createFakeImportApi(), progress: ImportProgress = EMPTY_PROGRESS) => {
    const plan = await planImport({ files, seed: 'seed', parentId: null, memoParentId: 'row-notes', name: '가져온 메모' })
    const kept: ImportProgress[] = []
    const options = { plan, progress, api: fake.api, signal: new AbortController().signal, delaysMs: [1, 1] }
    const result = await runImport({ ...options, onNews: (news) => kept.push(news.progress) })
    return { fake, plan, result, kept }
}

describe('메모 하나 가져오기', () => {
    test('새 폴더 없이 고른 곳에 들어가고 파일의 날짜를 지킨다', async () => {
        const { fake, result } = await run([new File(['# 장보기\n\n우유'], 'a.md', { lastModified: AT.getTime() })])
        expect([...fake.pages.values()]).toEqual([
            expect.objectContaining({ kind: 'page', parentId: 'row-notes', title: '장보기', markdown: '우유', createdAt: AT.toISOString() }),
        ])
        expect(result).toMatchObject({ doneCount: 1, left: [] })
    })

    test('그냥 글과 한국어 Windows 에서 쓴 글도 읽는다', async () => {
        const korean = new Uint8Array([0xc7, 0xd1, 0xb1, 0xdb])
        const { fake } = await run([new File([korean], '메모.txt')])
        expect(fake.findPage('메모')?.markdown).toBe('한글\n')
    })
})

describe('폴더가 있는 ZIP', () => {
    test('폴더, 링크, 그림, 파일을 옮기고 쓰이지 않은 것을 알린다', async () => {
        const zip = await createZip({
            '여행/준비/짐.md': '# 짐\n\n[일정](../일정.md) ![고양이](../그림/cat.png)\n\n[보고서](../그림/report.pdf)',
            '여행/일정.md': '일정 [짐](<준비/짐.md>)',
            '여행/그림/cat.png': new Blob([new Uint8Array([1])], { type: 'image/png' }),
            '여행/그림/report.pdf': new Blob(['pdf'], { type: 'application/pdf' }),
            '여행/그림/unused.png': new Blob([new Uint8Array([2])], { type: 'image/png' }),
            '여행/.DS_Store': 'x',
            '__MACOSX/여행/._일정.md': 'x',
        })
        const { fake, result, plan } = await run([zip])
        const schedule = fake.findPage('일정')
        const getFileId = (name: string) => [...fake.files].find(([, file]) => file.name === name)?.[0]

        expect(fake.getWay('짐')).toEqual(['여행', '준비', '짐'])
        expect(fake.getWay('일정')).toEqual(['여행', '일정'])
        expect(schedule?.markdown).toBe(`일정 [짐](/app/p/${fake.findPage('짐')?.id})`)
        expect(fake.findPage('짐')?.markdown).toBe(
            `[일정](/app/p/${schedule?.id}) ![고양이](/app/f/${getFileId('cat.png')})\n\n[보고서](/app/f/${getFileId('report.pdf')})`,
        )
        expect(fake.listBlocks('짐')).toEqual(['paragraph', 'file'])
        expect(result.left).toEqual([{ name: '그림/unused.png', reason: 'unused-file' }])
        expect(plan.count).toBe(4)
        expect(result.doneCount).toBe(4)
    })

    test('hub 가 받지 않은 파일은 글에서 빠지고 목록에 남는다', async () => {
        const fake = createFakeImportApi()
        fake.refusedFiles.add('큰.pdf')
        const { result } = await run([await createZip({ 'a.md': '앞 [큰 파일](큰.pdf) 뒤', '큰.pdf': 'x', 'b.md': '글' })], fake)
        expect(fake.findPage('a')?.markdown).toBe('앞 큰 파일 뒤')
        expect(result.left).toEqual([{ name: '큰.pdf', reason: 'file-refused' }])
    })

    test('받지 않은 폴더의 메모는 그 위로 간다', async () => {
        const fake = createFakeImportApi()
        fake.refusedTitles.add('나쁜')
        const { result } = await run([await createZip({ '나쁜/a.md': '글', 'b.md': '글' })], fake)
        expect(fake.getWay('a')).toEqual(['묶음', 'a'])
        expect(result.left).toEqual([{ name: '나쁜', reason: 'refused' }])
        expect(result).toMatchObject({ doneCount: 4, importedCount: 3 })
    })

    test('망가진 ZIP 은 이유와 함께 빠진다', async () => {
        const { plan } = await run([new File(['zip 아님'], 'bad.zip'), new File(['글'], 'a.md')])
        expect(plan.left).toEqual([{ name: 'bad.zip', reason: 'unreadable' }])
    })
})

describe('이어서 하기', () => {
    const files = async () => [await createZip(Object.fromEntries(Array.from({ length: 120 }, (_, index) => [`${index}.md`, `글 ${index}`])))]

    test('잠깐 끊기면 기다렸다가 다시 보낸다', async () => {
        const fake = createFakeImportApi()
        fake.failNext('pages', new ApiError('NETWORK'), new ApiError('RATE_LIMITED', undefined, { status: 429 }))
        const { result } = await run(await files(), fake)
        expect(result.doneCount).toBe(121)
        expect(fake.requests.length).toBe(6)
    })

    test('멈춘 곳부터 이어 하면 같은 메모가 두 번 생기지 않는다', async () => {
        const fake = createFakeImportApi()
        const chosen = await files()
        const plan = await planImport({ files: chosen, seed: 'seed', parentId: null, memoParentId: 'row-notes', name: '' })
        const kept: { last: ImportProgress } = { last: EMPTY_PROGRESS }
        const controller = new AbortController()
        const onNews = ({ progress }: { progress: ImportProgress }) => {
            if (progress.doneSteps === 2) controller.abort()
            if (progress.doneSteps > kept.last.doneSteps) kept.last = progress
        }
        expect(runImport({ plan, progress: EMPTY_PROGRESS, api: fake.api, signal: controller.signal, onNews })).rejects.toThrow()
        await Bun.sleep(20)
        expect(kept.last).toMatchObject({ doneSteps: 2, doneCount: 51 })
        expect(fake.pages.size).toBe(51)

        const { result } = await run(chosen, fake, kept.last)
        expect(result.doneCount).toBe(121)
        expect(fake.pages.size).toBe(121)
        expect(fake.requests.length).toBe(4)
    })
})

describe('Notion 의 묶음', () => {
    test('이름의 id 를 떼고, 하위 페이지와 표의 행에 글을 넣는다', async () => {
        const inner = await createZip({
            [`여행 ${HEX.trip}.md`]: `# 여행\n\n[짐](여행%20${HEX.trip}/%EC%A7%90%20${HEX.pack}.md)\n\n[할 일](여행%20${HEX.trip}/Tasks%20${HEX.tasks}.csv)\n\n[밖](https://www.notion.so/Pack-${HEX.pack}?pvs=4)`,
            [`여행 ${HEX.trip}/짐 ${HEX.pack}.md`]: '# 짐\n\n옷',
            [`여행 ${HEX.trip}/Tasks ${HEX.tasks}.csv`]: 'Name,Status\n비자,끝\n',
            [`여행 ${HEX.trip}/Tasks ${HEX.tasks}_all.csv`]: `Name,Status,Page\n비자,할 일,\n,,\n비자,끝,"짐 (../%EC%A7%90%20${HEX.pack}.md)"\n환전,끝,\n`,
            [`여행 ${HEX.trip}/Tasks ${HEX.tasks}/비자 ${HEX.visa}.md`]: '# 비자\n\nStatus: 끝\nPage: 짐\n\n사진을 챙긴다',
            [`여행 ${HEX.trip}/Tasks ${HEX.tasks}/비자 ${HEX.visa}/속 ${HEX.note}.md`]: '# 속\n\n안쪽',
            [`여행 ${HEX.trip}/Tasks ${HEX.tasks}/옛 행 ${HEX.other}.md`]: '# 옛 행\n\n표에 없는 행',
        })
        const outer = await createZip({ 'Export-1-Part-1.zip': inner }, `${crypto.randomUUID()}_Export.zip`)
        const { fake, plan, result } = await run([outer])
        const database = fake.findPage('Tasks')
        const [piece] = fake.csv
        const visaId = await createRowId(piece?.id ?? '', 1)

        expect(fake.getWay('짐')).toEqual(['가져온 메모', '여행', '짐'])
        expect(database?.kind).toBe('database')
        expect(piece).toMatchObject({ sourceId: `source-of-${database?.id}`, csv: 'Name,Status,Page\n비자,할 일,\n비자,끝,"짐"\n환전,끝,' })
        expect(fake.pages.get(visaId)?.markdown).toBe('사진을 챙긴다')
        expect(fake.findPage('속')?.parentId).toBe(visaId)
        expect(fake.findPage('옛 행')?.parentId).toBe(database?.id ?? '')
        const packAddress = `/app/p/${fake.findPage('짐')?.id}`
        expect(fake.findPage('여행')?.markdown).toBe(`[짐](${packAddress})\n\n[할 일](/app/p/${database?.id})\n\n[밖](${packAddress})`)
        expect(result.left).toEqual([])
        expect(result.doneCount).toBe(plan.count)
    })
})

describe('Evernote', () => {
    test('노트의 글, 태그, 날짜, 그림을 옮긴다', async () => {
        const picture = new Uint8Array([9, 8, 7])
        const xml = `<?xml version="1.0"?><en-export><note><title>장보기 &amp; 요리</title><created>20250102T030405Z</created><tag>집</tag>
            <content><![CDATA[<?xml version="1.0"?><en-note><div><en-todo checked="true"/>우유</div><div><en-todo/>버터</div><div>글<br/></div><en-media type="image/png" hash="${md5(picture)}"/></en-note>]]></content>
            <resource><data encoding="base64">${picture.toBase64()}</data><mime>image/png</mime><resource-attributes><file-name>a.png</file-name></resource-attributes></resource>
            </note><note><title>둘째</title><content><![CDATA[<en-note>글</en-note>]]></content></note></en-export>`
        const { fake } = await run([new File([xml], '공책.enex')])
        const [fileId] = [...fake.files.keys()]

        expect(fake.getWay('둘째')).toEqual(['공책', '둘째'])
        expect(fake.findPage('장보기 & 요리')).toMatchObject({
            createdAt: '2025-01-02T03:04:05.000Z',
            markdown: `- [x] 우유\n- [ ] 버터\n\n글\n\n![](/app/f/${fileId})\n\n#집`,
        })
    })
})

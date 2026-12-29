import { createHash } from 'node:crypto'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { md5 } from '@shared/lib/md5'
import { crc32 } from '@shared/lib/zip/crc32'
import { readZip, ZipError } from '@shared/lib/zip/read-zip'
import { createZipWriter } from '@shared/lib/zip/write-zip'

const AT = new Date(2026, 11, 30, 5, 40, 20)
const LONG_TEXT = '가나다라 abc\n'.repeat(5000)

const readBytes = async (blob = new Blob()) => new Uint8Array(await blob.arrayBuffer())

const createArchive = async () => {
    const zip = createZipWriter()
    await zip.add('메모/첫째.md', LONG_TEXT, AT)
    await zip.add('메모/그림.png', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), AT)
    await zip.add('빈 파일.txt', '', AT)
    return zip.finish()
}

describe('crc32', () => {
    test('알려진 값과 같고 나눠 세도 같다', () => {
        const bytes = new TextEncoder().encode('123456789')
        expect(crc32(bytes)).toBe(0xcbf43926)
        expect(crc32(bytes.slice(4), crc32(bytes.slice(0, 4)))).toBe(0xcbf43926)
    })
})

describe('md5', () => {
    test('길이가 다른 여러 값이 표준과 같다', () => {
        for (const length of [0, 1, 55, 56, 63, 64, 65, 1000]) {
            const bytes = Uint8Array.from({ length }, (_, index) => (index * 7) % 256)
            expect(md5(bytes)).toBe(createHash('md5').update(bytes).digest('hex'))
        }
    })
})

describe('ZIP', () => {
    test('묶은 것을 다시 풀면 이름, 때, 내용이 같다', async () => {
        const archive = await createArchive()
        const entries = await readZip(archive)

        expect(archive.size).toBeLessThan(LONG_TEXT.length / 4)
        expect(entries.map(({ path }) => path)).toEqual(['메모/첫째.md', '메모/그림.png', '빈 파일.txt'])
        expect(entries[0]?.modifiedAt).toEqual(AT)
        expect(await (await entries[0]?.read())?.text()).toBe(LONG_TEXT)
        expect(await readBytes(await entries[1]?.read())).toEqual(new Uint8Array([1, 2, 3]))
        expect((await entries[2]?.read())?.size).toBe(0)
    })

    test('다른 프로그램이 풀 수 있다', async () => {
        const folder = mkdtempSync(join(tmpdir(), 'zip-'))
        const path = join(folder, 'archive.zip')
        writeFileSync(path, await readBytes(await createArchive()))

        const { exitCode, stdout } = Bun.spawnSync([
            'python3',
            '-I',
            '-c',
            'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.testzip()); print(z.namelist())',
            path,
        ])
        expect(exitCode).toBe(0)
        expect(stdout.toString()).toBe("None\n['메모/첫째.md', '메모/그림.png', '빈 파일.txt']\n")
    })

    test('ZIP 이 아니거나 잘린 것은 읽지 못한다고 말한다', async () => {
        const archive = await createArchive()
        expect(readZip(new Blob(['그냥 글']))).rejects.toBeInstanceOf(ZipError)
        expect(readZip(archive.slice(0, archive.size - 60))).rejects.toBeInstanceOf(ZipError)
    })
})

import { expect, test } from 'bun:test'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../../..')
const FIRST_LINE = '## heic2any\n'
const MIT_START = 'Permission is hereby granted'
const MIT_END = '\n```'

const readText = (path: string) => Bun.file(join(ROOT, path)).text()

test('사이트가 주는 고지는 레포의 고지와 같고 MIT 의 허가 조건이 있다', async () => {
    const [notices, served] = await Promise.all([readText('THIRD-PARTY-NOTICES.md'), readText('public/sites/scan-cropper/licenses.txt')])
    const decoderNotice = notices.slice(notices.indexOf(FIRST_LINE)).split('\n## ')[0]?.trimEnd()
    const conditions = notices.slice(notices.indexOf(MIT_START)).split(MIT_END)[0]

    expect(decoderNotice).toContain('### libheif')
    expect(served).toStartWith(decoderNotice ?? '')
    expect(served).toContain(conditions ?? '')
})

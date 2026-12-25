import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { Glob } from 'bun'

const ROOT = join(import.meta.dir, '../../..')
const LUCK_FOLDERS = ['src/app/sites/luck', 'src/widgets/luck', 'src/features/luck']
const CODE_FILES = new Glob('**/*.{ts,tsx}')
const NEXT_LINK_IMPORT = /['"]next\/link['"]/

test('next/link 를 바로 가져오는 파일은 미리 받기를 끈 두 링크뿐이다', async () => {
    const paths = LUCK_FOLDERS.flatMap((folder) => [...CODE_FILES.scanSync({ cwd: join(ROOT, folder) })].map((path) => join(folder, path)))
    const files = await Promise.all(paths.map(async (path) => ({ path, text: await Bun.file(join(ROOT, path)).text() })))
    const importers = files.filter(({ text }) => NEXT_LINK_IMPORT.test(text)).map(({ path }) => path)

    expect(importers.toSorted()).toEqual(['src/features/luck/episode-link/episode-link.tsx', 'src/features/luck/episode-link/home-link.tsx'])
})

import { expect, test } from 'bun:test'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../../..')
const EXTERNAL_PACKAGES = ['@sharpening/*', 'lucide-react', 'next', 'next/*', 'react', 'react/*', 'zod']

test('브라우저에서 도는 renderMarkdown 에 HTML 해석기가 들어가지 않는다', async () => {
    const { outputs } = await Bun.build({
        entrypoints: [join(ROOT, 'src/features/markdown/render-markdown.ts')],
        target: 'browser',
        external: EXTERNAL_PACKAGES,
        sourcemap: 'external',
    })
    const sourceMap = outputs.find(({ kind }) => kind === 'sourcemap')
    const { sources }: { sources: string[] } = JSON.parse((await sourceMap?.text()) ?? '{}')

    expect(sources.some((path) => path.includes('hast-util-sanitize'))).toBe(true)
    expect(sources.filter((path) => /rehype-parse|parse5/.test(path))).toEqual([])
})

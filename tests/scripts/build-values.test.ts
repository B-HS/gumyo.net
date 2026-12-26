import { expect, test } from 'bun:test'
import { Glob } from 'bun'

const PUBLIC_NAME = /process\.env\.(NEXT_PUBLIC_\w+)/g
const readMatches = (text: string, pattern: RegExp) => [...new Set([...text.matchAll(pattern)].map(([, name]) => name))].toSorted()

const DOCKERFILE = await Bun.file('Dockerfile').text()
const DEPLOY_WORKFLOW = await Bun.file('.github/workflows/deploy.yml').text()
const buildArguments = readMatches(DOCKERFILE, /^ARG (\w+)$/gm)

test('브라우저 코드가 읽는 공개 값을 이미지를 만들 때 받는다', async () => {
    const paths = await Array.fromAsync(new Glob('src/**/*.{ts,tsx}').scan())
    const sources = await Promise.all(paths.map((path) => Bun.file(path).text()))
    const names = readMatches(sources.join('\n'), PUBLIC_NAME)

    expect(names).not.toBeEmpty()
    expect(buildArguments).toEqual(expect.arrayContaining(names))
})

test('배포 워크플로가 이미지의 ARG 를 빠짐없이 넣는다', () => {
    expect(readMatches(DEPLOY_WORKFLOW, /--build-arg (\w+)/g)).toEqual(buildArguments)
})

test('이미지를 검사하는 Bun 이 이미지를 만드는 Bun 과 같다', () => {
    const [bunImage] = readMatches(DOCKERFILE, /^FROM (oven\/bun:\S+) AS bun$/gm)

    expect(DEPLOY_WORKFLOW).toContain(String(bunImage))
})

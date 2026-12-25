import { expect, test } from 'bun:test'
import { Glob } from 'bun'

const DIRECTIVES = "'use client'\n'use no memo'\n"
const REGISTER_CALL = /(?<!serviceWorker\.)\bregister\((?!\))/

test('register() 를 부르는 파일은 React Compiler 를 끈다', async () => {
    const paths = await Array.fromAsync(new Glob('src/{features,widgets}/**/*.tsx').scan())
    const files = await Promise.all(paths.map(async (path) => ({ path, source: await Bun.file(path).text() })))
    const forms = files.filter(({ source }) => REGISTER_CALL.test(source))

    expect(forms.length).toBeGreaterThan(0)
    expect(forms.filter(({ source }) => !source.startsWith(DIRECTIVES)).map(({ path }) => path)).toEqual([])
})

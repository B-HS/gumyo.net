import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../..')
const DEPLOY_PATH = /`(deploy\/[^`\s]+)`/g

test('배포 점검 목록은 레포에 있는 배포 설정만 가리킨다', async () => {
    const text = await Bun.file(join(ROOT, 'docs/quality-assurance/verification.md')).text()
    const paths = [...text.matchAll(DEPLOY_PATH)].flatMap(([, path]) => path ?? [])

    expect(paths).not.toEqual([])
    expect(paths.filter((path) => !existsSync(join(ROOT, path)))).toEqual([])
})

import { describe, expect, test } from 'bun:test'
import { ALIASES, findProblems } from '@scripts/check-imports'

const EMPTY_MODULE = 'export const value = 1\n'

const check = (files: Record<string, string>) => findProblems(Object.entries(files).map(([path, text]) => ({ path, text })))

const importing = (from: string, to: string) => ({
    [`src/${from}.ts`]: `import { value } from '@${to}'\nexport const result = value\n`,
    [`src/${to}.ts`]: EMPTY_MODULE,
})

describe('레이어', () => {
    test.each([
        ['shared/lib/math', 'entities/post/post'],
        ['entities/post/post', 'features/comment/comment-form'],
        ['features/comment/comment-form', 'widgets/login/login-panel'],
        ['widgets/login/login-panel', 'app/global-error'],
    ])('%s 가 %s 를 가져오면 걸린다', (from, to) => {
        expect(check(importing(from, to))).toEqual([`src/${from}.ts: @${to}: 의존은 app, widgets, features, entities, shared 순서로만 향한다`])
    })

    test.each([
        ['app/global-error', 'shared/lib/math'],
        ['widgets/login/login-panel', 'features/auth/auth-card'],
        ['features/comment/comment-form', 'features/auth/auth-card'],
    ])('%s 는 %s 를 가져올 수 있다', (from, to) => {
        expect(check(importing(from, to))).toEqual([])
    })

    test('src 는 proxy, tests, scripts 를 가져오지 않는다', () => {
        const files = {
            'src/app/page.ts': "import '@proxy'\nimport '@tests/support/dom'\nimport '@scripts/build'\n",
            'src/proxy.ts': "import '@shared/lib/math'\n",
            'src/shared/lib/math.ts': EMPTY_MODULE,
            'tests/support/dom.ts': "import '@proxy'\n",
            'scripts/build.ts': EMPTY_MODULE,
        }

        expect(check(files)).toHaveLength(3)
    })
})

describe('사이트', () => {
    test('다른 사이트의 폴더를 가져오면 걸린다', () => {
        expect(check(importing('features/trip/day-list/day-list', 'features/blog/post/post-card'))).toEqual([
            'src/features/trip/day-list/day-list.ts: @features/blog/post/post-card: 다른 사이트의 폴더를 가져온다',
        ])
        expect(check(importing('app/sites/trip/page', 'shared/iidx-rank/lib/score'))).toHaveLength(1)
    })

    test('공통 코드가 사이트 폴더를 가져오면 걸린다', () => {
        expect(check(importing('features/comment/comment-form', 'shared/trip/constants/legal'))).toEqual([
            'src/features/comment/comment-form.ts: @shared/trip/constants/legal: 공통 코드가 사이트 폴더를 가져온다',
        ])
        expect(check(importing('app/global-error', 'shared/trip/constants/legal'))).toHaveLength(1)
    })

    test('사이트 이름과 같은 공통 데이터는 쓸 이름을 알려 준다', () => {
        expect(check(importing('features/calendar-event-form/fields', 'entities/calendar/event'))).toEqual([
            'src/features/calendar-event-form/fields.ts: @entities/calendar/event: 공통 코드가 사이트 폴더를 가져온다. 여러 사이트가 쓰는 데이터는 src/entities/hub-calendar 에 둔다',
        ])
    })

    test('메일의 공통 데이터는 mailbox 에 두라고 알려 준다', () => {
        expect(check(importing('features/folder-picker/items', 'entities/mail/message'))).toEqual([
            'src/features/folder-picker/items.ts: @entities/mail/message: 공통 코드가 사이트 폴더를 가져온다. 여러 사이트가 쓰는 데이터는 src/entities/mailbox 에 둔다',
        ])
    })

    test('일본식 이력서의 공통 데이터는 japanese-resume 에 두라고 알려 준다', () => {
        expect(check(importing('features/photo-field/photo', 'entities/rirekisyo/document/document'))).toEqual([
            'src/features/photo-field/photo.ts: @entities/rirekisyo/document/document: 공통 코드가 사이트 폴더를 가져온다. 여러 사이트가 쓰는 데이터는 src/entities/japanese-resume 에 둔다',
        ])
    })

    test('자기 사이트, 공통 코드, 문구를 고르는 파일은 통과한다', () => {
        expect(check(importing('app/sites/trip/page', 'widgets/trip/app-shell/app-shell'))).toEqual([])
        expect(check(importing('features/trip/day-list/day-list', 'features/comment/comment-form'))).toEqual([])
        expect(check(importing('app/i18n/request', 'shared/trip/messages/ko'))).toEqual([])
        expect(check(importing('app/sites/calendar/calendar/page', 'shared/lib/math'))).toEqual([])
    })
})

describe('순환', () => {
    test('여러 파일을 거친 순환을 찾는다', () => {
        const files = {
            'src/entities/post/a.ts': "import '@entities/post/b'\n",
            'src/entities/post/b.ts': "import type { C } from '@entities/post/c'\nexport type B = C\n",
            'src/entities/post/c.ts': "export { b } from '@entities/post/b'\n",
            'src/entities/post/d.ts': "import '@entities/post/a'\n",
        }

        expect(check(files)).toEqual(['순환 import: src/entities/post/b.ts -> src/entities/post/c.ts -> src/entities/post/b.ts'])
    })

    test('같은 파일을 두 길로 가져오는 것은 순환이 아니다', () => {
        const files = {
            'src/entities/post/a.ts': "import '@entities/post/b'\nimport '@entities/post/c'\n",
            'src/entities/post/b.ts': "import '@entities/post/c'\n",
            'src/entities/post/c.ts': EMPTY_MODULE,
        }

        expect(check(files)).toEqual([])
    })
})

describe('가져오는 방법', () => {
    test.each([
        ["import { value } from './math'"],
        ["import '../styles/base.css'"],
        ["export * from '..'"],
        ["const load = () => import('./math')"],
        ["type Value = import('./math').Value"],
        ["const pattern = /`/g\nconst load = () => import('./math')"],
        ["mock.module('./math', () => ({}))"],
        ["const math = require('./math')"],
        ["import math = require('./math')"],
    ])('상대 경로는 걸린다: %s', (text) => {
        expect(check({ 'tests/shared/sample.test.ts': text })).toHaveLength(1)
        expect(check({ 'scripts/sample.ts': text })).toHaveLength(1)
        expect(check({ 'src/shared/lib/sample.ts': text })).toHaveLength(1)
    })

    test('주석과 문자열은 세지 않는다', () => {
        expect(check({ 'src/shared/lib/sample.ts': "// import './math'\nexport const text = \"import './math'\"\n" })).toEqual([])
    })

    test('읽을 수 없는 경로는 걸린다', () => {
        expect(check({ 'src/shared/lib/sample.ts': 'export const load = (name: string) => import(`@shared/lib/${name}`)\n' })).toEqual([
            'src/shared/lib/sample.ts: 가져올 경로는 문자열 하나로 적는다',
        ])
    })

    test('모의 대상을 포함해 없는 파일을 가리키면 걸린다', () => {
        expect(check({ 'tests/shared/sample.test.ts': "mock.module('@shared/lib/missing', () => ({}))\n" })).toEqual([
            'tests/shared/sample.test.ts: @shared/lib/missing: 가리키는 파일이 없다',
        ])
    })

    test('CSS, JSON, npm 패키지는 통과한다', () => {
        const files = {
            'src/app/i18n/request.ts': "import { cache } from 'react'\nconst load = () => import('@shared/trip/messages/ko.json')\n",
            'src/app/sites/trip/layout.tsx': "import '@app/sites/trip/globals.css'\n",
            'src/app/sites/trip/globals.css': '',
            'src/shared/trip/messages/ko.json': '',
        }

        expect(check(files)).toEqual([])
    })
})

describe('파일의 자리', () => {
    test.each([
        ['src/features/comment/blog/comment-menu.tsx', '공통 폴더의 이름이 사이트 이름(blog)과 같다'],
        ['src/shared/ui/storage/file-icon.tsx', '공통 폴더의 이름이 사이트 이름(storage)과 같다'],
        ['src/entities/session/session.query.ts', '쓰지 않는 이름이다. src/entities/auth 에 둔다'],
        ['src/entities/session.ts', '쓰지 않는 이름이다. src/entities/auth 에 둔다'],
        ['src/entities/calendar/ai/ai.api.ts', '쓰지 않는 이름이다. src/entities/ai 에 둔다'],
        ['src/app/sites/iidx/page.tsx', '사이트 표에 없는 폴더다'],
        ['src/app/sites/trip/s/opengraph-image.tsx', '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다'],
        ['src/app/sites/blog/icon1.png', '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다'],
        ['src/app/sites/blog/robots.ts', '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다'],
        ['src/app/sites/blog/manifest.ts', '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다'],
        ['src/app/sites/blog/favicon.ico', '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다'],
        ['src/features/trip/page-bar.tsx', '사이트 폴더 바로 아래에는 파일을 두지 않는다'],
        ['src/widgets/trip/app-shell.tsx', '사이트 폴더 바로 아래에는 파일을 두지 않는다'],
        ['src/shared/lib/index.ts', 'index 파일로 묶지 않는다'],
    ])('%s 는 걸린다', (path, message) => {
        expect(check({ [path]: '' })).toEqual([`${path}: ${message}`])
    })

    test.each([
        ['src/app/sites/blog/robots.txt/route.ts'],
        ['src/app/sites/scan-cropper/manifest.webmanifest/route.ts'],
        ['src/app/sites/blog/sitemap.ts'],
        ['src/app/sites/storage/storage/page.tsx'],
        ['src/entities/gumyo/calendar/calendar.api.ts'],
        ['src/entities/trender/trender.action.ts'],
        ['src/features/trip/page-bar/page-bar.tsx'],
        ['src/shared/ui/github-icon.ts'],
    ])('%s 는 통과한다', (path) => {
        expect(check({ [path]: '' })).toEqual([])
    })
})

describe('파일의 내용', () => {
    test.each([["'use server'\nexport const save = async () => {}\n"], ["export const save = async () => {\n    'use server'\n}\n"]])(
        "'use server' 는 entities 의 action 파일에만 둔다",
        (text) => {
            const message = "'use server' 는 src/entities 의 *.action.ts 에만 둔다"

            expect(check({ 'src/features/comment/save-comment.ts': text })).toEqual([`src/features/comment/save-comment.ts: ${message}`])
            expect(check({ 'src/entities/post/post.ts': text })).toEqual([`src/entities/post/post.ts: ${message}`])
            expect(check({ 'src/entities/post/post.action.ts': text })).toEqual([])
        },
    )

    test('요청 머리글로 문구를 고르는 사이트에는 generateStaticParams 를 두지 않는다', () => {
        const text = 'export const generateStaticParams = () => []\n'

        expect(check({ 'src/app/sites/trip/[locale]/terms/page.tsx': text })).toHaveLength(1)
        expect(check({ 'src/app/sites/iidx-rank/[locale]/terms/page.tsx': text })).toHaveLength(1)
        expect(check({ 'src/app/sites/mail/[locale]/terms/page.tsx': text })).toHaveLength(1)
        expect(check({ 'src/app/sites/rbms/[locale]/terms/page.tsx': text })).toHaveLength(1)
        expect(check({ 'src/app/sites/portfolio/[locale]/page.tsx': text })).toHaveLength(1)
        expect(check({ 'src/app/sites/scan-cropper/[locale]/page.tsx': text })).toEqual([])
    })
})

test('tsconfig 의 paths 와 검사기의 alias 가 같다', async () => {
    const tsconfig = await Bun.file('tsconfig.json').json()
    const paths = Object.fromEntries(Object.entries(ALIASES).map(([alias, target]) => [alias, [`./${target}`]]))

    expect(tsconfig.compilerOptions.paths).toEqual(paths)
})

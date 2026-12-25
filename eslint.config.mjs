import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const COMPILER_MESSAGE = 'React Compiler 가 메모를 맡는다. memo, useCallback, useMemo 를 쓰지 않는다'
const MANUAL_MEMO_APIS = ['memo', 'useCallback', 'useMemo']

const RESTRICTED_IMPORTS = [
    {
        allowedFile: 'src/shared/hooks/use-site-pathname.ts',
        path: {
            name: 'next/navigation',
            importNames: ['usePathname'],
            message: '정적 화면에서 내부 경로가 나온다. @shared/hooks/use-site-pathname 을 쓴다',
        },
    },
    {
        allowedFile: 'src/shared/server/revalidate-site-path.ts',
        path: {
            name: 'next/cache',
            importNames: ['revalidatePath'],
            message: '내부 경로를 넘겨야 갱신된다. @shared/server/revalidate-site-path 를 쓴다',
        },
    },
    {
        allowedFile: 'src/shared/i18n/navigation.ts',
        path: {
            name: 'next-intl/navigation',
            importNames: ['createNavigation'],
            message: '이동 함수는 @shared/i18n/navigation 에서 한 번만 만든다',
        },
    },
]

const restrictImports = (restrictions) => ({ 'no-restricted-imports': ['error', { paths: restrictions.map(({ path }) => path) }] })

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        files: ['**/*.{ts,tsx}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: `ImportDeclaration[source.value='react'] > ImportSpecifier[imported.name=/^(${MANUAL_MEMO_APIS.join('|')})$/]`,
                    message: COMPILER_MESSAGE,
                },
            ],
            'no-restricted-properties': ['error', ...MANUAL_MEMO_APIS.map((property) => ({ object: 'React', property, message: COMPILER_MESSAGE }))],
        },
    },
    { files: ['src/**/*.{ts,tsx}'], rules: restrictImports(RESTRICTED_IMPORTS) },
    ...RESTRICTED_IMPORTS.map((allowed) => ({
        files: [allowed.allowedFile],
        rules: restrictImports(RESTRICTED_IMPORTS.filter((restriction) => restriction !== allowed)),
    })),
    globalIgnores([
        'apps/**',
        'packages/**',
        'docs/**',
        'cloudflare/**',
        'vendor/**',
        'drizzle/**',
        'public/**',
        'out/**',
        'build/**',
        'dist/**',
        'coverage/**',
        '.next/**',
        'next-env.d.ts',
    ]),
])

export default eslintConfig

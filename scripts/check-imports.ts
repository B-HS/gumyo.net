import { existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { Glob } from 'bun'

type PackageJson = { name: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
type TsConfig = { compilerOptions?: { paths?: Record<string, string[]> } }
type Alias = { prefix: string; directory: string }

const ROOT = join(import.meta.dir, '..')
const PACKAGE_SCOPE = '@gumyo/'
const IGNORED_DIRECTORIES = /(^|\/)(node_modules|\.next|\.vercel|docs|drizzle|public|vendor)\//
const TOOL_FILES = /(^|\/)(next-env\.d\.ts|[a-z-]+\.config\.(ts|mts|mjs))$/
const IMPORT_SPECIFIER = /(?:\bfrom|\bimport|\bimport\(|\bmock\.module\(|\bvi\.mock\()\s*(['"])([^'"\n]+)\1/g

const readJson = async <T>(path: string): Promise<T | null> => ((await Bun.file(path).exists()) ? Bun.file(path).json() : null)

const listWorkspaces = async () => {
    const manifests = await Array.fromAsync(new Glob('{apps,packages}/*/package.json').scan({ cwd: ROOT }))
    return manifests.map(dirname).toSorted()
}

const readAliases = (tsconfig: TsConfig | null): Alias[] =>
    Object.entries(tsconfig?.compilerOptions?.paths ?? {}).flatMap(([pattern, targets]) =>
        targets.map((target) => ({ prefix: pattern.replace(/\*$/, ''), directory: target.replace(/\*$/, '') })),
    )

const checkAliases = (workspace: string, aliases: Alias[], dependencies: string[]) =>
    aliases.flatMap(({ prefix, directory }) => {
        const target = join(workspace, directory)
        return [
            ...(relative(workspace, target).startsWith('..') ? [`${prefix}* 가 workspace 밖(${target})을 가리킨다`] : []),
            ...(existsSync(join(ROOT, target)) ? [] : [`${prefix}* 가 가리키는 ${target} 이 없다`]),
            ...(prefix !== '@/' && dependencies.some((name) => name.startsWith(prefix)) ? [`${prefix}* 가 npm 패키지 이름과 겹친다`] : []),
        ]
    })

const checkSpecifier = (file: string, specifier: string, workspace: string, aliases: Alias[], dependencies: string[]) => {
    if (specifier.startsWith(PACKAGE_SCOPE)) {
        const packageName = specifier.split('/').slice(0, 2).join('/')
        return dependencies.includes(packageName) ? [] : [`${specifier}: package.json 에 ${packageName} 을 선언해야 한다`]
    }
    if (!specifier.startsWith('.')) return []

    const target = relative(workspace, join(dirname(file), specifier))
    if (target.startsWith('..')) return [`${specifier}: workspace 밖은 ${PACKAGE_SCOPE}* 패키지로 가져온다`]
    return aliases.some(({ directory }) => `${target}/`.startsWith(join(directory, '/').replace(/^\/$/, '')))
        ? [`${specifier}: alias 로 가져온다`]
        : []
}

const checkWorkspace = async (workspace: string) => {
    const manifest = await readJson<PackageJson>(join(ROOT, workspace, 'package.json'))
    const dependencies = Object.keys({ ...manifest?.dependencies, ...manifest?.devDependencies })
    const aliases = readAliases(await readJson<TsConfig>(join(ROOT, workspace, 'tsconfig.json')))
    const files = (await Array.fromAsync(new Glob(`${workspace}/**/*.{ts,tsx}`).scan({ cwd: ROOT }))).filter(
        (file) => !IGNORED_DIRECTORIES.test(file) && !TOOL_FILES.test(file),
    )
    const importProblems = await Promise.all(
        files.map(async (file) => {
            const source = await Bun.file(join(ROOT, file)).text()
            return [...source.matchAll(IMPORT_SPECIFIER)].flatMap(([, , specifier = '']) =>
                checkSpecifier(file, specifier, workspace, aliases, dependencies).map((problem) => `${file}: ${problem}`),
            )
        }),
    )
    const aliasProblems = checkAliases(workspace, aliases, dependencies).map((problem) => `${workspace}/tsconfig.json: ${problem}`)
    const packageProblems =
        workspace.startsWith('packages/') && aliases.length > 0
            ? [`${workspace}/tsconfig.json: 패키지 안에서는 paths 대신 package.json 의 imports(#이름)를 쓴다`]
            : []

    return [...packageProblems, ...aliasProblems, ...importProblems.flat()]
}

const workspaces = await listWorkspaces()
const problems = (await Promise.all(workspaces.map(checkWorkspace))).flat()

if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n\nimport 문제 ${problems.length}건\n`)
    process.exit(1)
}

process.stdout.write(`workspace ${workspaces.length}개의 import 를 확인했다\n`)

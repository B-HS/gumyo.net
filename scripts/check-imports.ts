import { basename, join } from 'node:path'
import { Glob } from 'bun'
import ts from 'typescript'
import { isSiteId, type SiteId } from '@shared/constants/site'

type SourceFile = { path: string; text: string }

type Module = { path: string; specifiers: string[]; hasUnreadableImport: boolean; hasUseServer: boolean; hasStaticParams: boolean }
type Rule = { isBroken: boolean; message: string }

export const ALIASES = {
    '@app/*': 'src/app/*',
    '@widgets/*': 'src/widgets/*',
    '@features/*': 'src/features/*',
    '@entities/*': 'src/entities/*',
    '@shared/*': 'src/shared/*',
    '@proxy': 'src/proxy.ts',
    '@tests/*': 'tests/*',
    '@scripts/*': 'scripts/*',
}

const ROOT = join(import.meta.dir, '..')
const CHECKED_FILES = '{src,tests,scripts}/**/*'
const CODE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/
const RESOLVED_SUFFIXES = ['', '.ts', '.tsx', '.d.ts', '.mts', '.mjs', '.js']

const LAYERS = ['src/proxy.ts', 'src/app/', 'src/widgets/', 'src/features/', 'src/entities/', 'src/shared/']
const SITE_FOLDER = /^src\/(?:app\/sites|widgets|features|entities|shared)\/([^/]+)\//
const SITE_ROUTES = 'src/app/sites/'
const SITE_MESSAGE_LOADER = 'src/app/i18n/'
const FILE_IN_SITE_FOLDER = /^src\/(?:widgets|features)\/([^/]+)\/[^/]+$/
const BARREL_FILE = /^src\/(?:.+\/)?index\.[jt]sx?$/
const SERVER_ACTION_FILE = /^src\/entities\/.+\.action\.ts$/
const METADATA_FILE = /^(?:(?:opengraph-image|twitter-image|icon|apple-icon)\d*(?:\.alt)?|manifest|robots|favicon)\.[a-z]+$/
const SITES_WITH_REQUEST_MESSAGES: readonly SiteId[] = ['iidx-rank', 'mail', 'portfolio', 'rbms', 'trip']

const SHARED_DATA_FOLDERS: Partial<Record<SiteId, string>> = {
    calendar: 'src/entities/hub-calendar',
    mail: 'src/entities/mailbox',
    memo: 'src/entities/hub-memo',
    resume: 'src/entities/web-resume',
    rirekisyo: 'src/entities/japanese-resume',
    storage: 'src/entities/drive',
    trender: 'src/entities/hub-article',
}

const RENAMED_PATHS = {
    'src/entities/article': 'src/entities/post',
    'src/entities/calendar/ai': 'src/entities/ai',
    'src/entities/comment': 'src/entities/post-comment',
    'src/entities/image': 'src/entities/blog-image',
    'src/entities/log': 'src/entities/blog-message',
    'src/entities/message': 'src/entities/blog-message',
    'src/entities/session': 'src/entities/auth',
    'src/entities/site-link': 'src/entities/site-settings',
    'src/shared/api/upload-prepared-file': 'src/entities/upload',
}

const listMessages = (rules: Rule[]) => rules.filter(({ isBroken }) => isBroken).map(({ message }) => message)

const listNodes = (node: ts.Node): ts.Node[] => {
    const children: ts.Node[] = []
    ts.forEachChild(node, (child) => {
        children.push(child)
    })
    return [node, ...children.flatMap(listNodes)]
}

const isModuleCall = ({ expression }: ts.CallExpression) => {
    if (expression.kind === ts.SyntaxKind.ImportKeyword) return true
    if (ts.isIdentifier(expression)) return expression.text === 'require'
    return (
        ts.isPropertyAccessExpression(expression) &&
        ts.isIdentifier(expression.expression) &&
        expression.expression.text === 'mock' &&
        expression.name.text === 'module'
    )
}

const getImportTarget = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
    if (ts.isExternalModuleReference(node)) return node.expression
    if (ts.isImportTypeNode(node)) return ts.isLiteralTypeNode(node.argument) ? node.argument.literal : node.argument
    if (ts.isCallExpression(node) && isModuleCall(node)) return node.arguments[0]
    return undefined
}

const readModule = ({ path, text }: SourceFile): Module => {
    const nodes = CODE_FILE.test(path) ? listNodes(ts.createSourceFile(path, text, ts.ScriptTarget.Latest)) : []
    const targets = nodes.map(getImportTarget).filter((target) => target !== undefined)

    return {
        path,
        specifiers: targets.filter(ts.isStringLiteralLike).map((target) => target.text),
        hasUnreadableImport: !targets.every(ts.isStringLiteralLike),
        hasUseServer: nodes.some(
            (node) => ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression) && node.expression.text === 'use server',
        ),
        hasStaticParams: nodes.some((node) => ts.isIdentifier(node) && node.text === 'generateStaticParams'),
    }
}

const resolveAlias = (specifier: string) =>
    Object.entries(ALIASES).flatMap(([alias, target]) => {
        if (!alias.endsWith('*')) return specifier === alias ? [target] : []
        const prefix = alias.slice(0, -1)
        return specifier.startsWith(prefix) ? [target.slice(0, -1) + specifier.slice(prefix.length)] : []
    })[0]

const getLayerRank = (path: string) => LAYERS.findIndex((layer) => path.startsWith(layer))

const getSite = (path: string) => {
    const folder = SITE_FOLDER.exec(path)?.[1]
    return isSiteId(folder) ? folder : null
}

const describeSharedData = (path: string, site: SiteId) => {
    const folder = SHARED_DATA_FOLDERS[site]
    return folder !== undefined && path.startsWith('src/entities/') ? `. 여러 사이트가 쓰는 데이터는 ${folder} 에 둔다` : ''
}

const checkImport = (path: string, specifier: string, resolveFile: (target: string) => string | undefined) => {
    if (/^\.{1,2}(?:\/|$)/.test(specifier)) return ['상대 경로 대신 alias 로 가져온다']

    const target = resolveAlias(specifier)
    if (target === undefined) return []

    const site = getSite(path)
    const targetSite = getSite(target)
    const isSource = path.startsWith('src/')
    const isOtherSite = isSource && targetSite !== null && targetSite !== site

    return listMessages([
        { isBroken: resolveFile(target) === undefined, message: '가리키는 파일이 없다' },
        {
            isBroken: isSource && getLayerRank(target) < getLayerRank(path),
            message: '의존은 app, widgets, features, entities, shared 순서로만 향한다',
        },
        { isBroken: isOtherSite && site !== null, message: '다른 사이트의 폴더를 가져온다' },
        {
            isBroken: isOtherSite && site === null && !path.startsWith(SITE_MESSAGE_LOADER),
            message: `공통 코드가 사이트 폴더를 가져온다${targetSite === null ? '' : describeSharedData(target, targetSite)}`,
        },
    ])
}

const checkPath = (path: string) => {
    const site = getSite(path)
    const siteNamedFolder = path.split('/').slice(0, -1).find(isSiteId)
    const isSiteRoute = path.startsWith(SITE_ROUTES)
    const renamed = Object.entries(RENAMED_PATHS).find(([from]) => path.startsWith(`${from}/`) || path.startsWith(`${from}.`))

    return listMessages([
        { isBroken: renamed !== undefined, message: `쓰지 않는 이름이다. ${renamed?.[1]} 에 둔다` },
        {
            isBroken: path.startsWith('src/') && site === null && siteNamedFolder !== undefined,
            message: `공통 폴더의 이름이 사이트 이름(${siteNamedFolder})과 같다`,
        },
        { isBroken: isSiteRoute && site === null, message: '사이트 표에 없는 폴더다' },
        { isBroken: isSiteRoute && METADATA_FILE.test(basename(path)), message: '사이트 폴더에서는 쓸 수 없는 메타데이터 파일이다' },
        { isBroken: isSiteId(FILE_IN_SITE_FOLDER.exec(path)?.[1]), message: '사이트 폴더 바로 아래에는 파일을 두지 않는다' },
        { isBroken: BARREL_FILE.test(path), message: 'index 파일로 묶지 않는다' },
    ])
}

const checkModule = ({ path, hasUnreadableImport, hasUseServer, hasStaticParams }: Module) => {
    const site = getSite(path)

    return listMessages([
        { isBroken: hasUnreadableImport, message: '가져올 경로는 문자열 하나로 적는다' },
        { isBroken: hasUseServer && !SERVER_ACTION_FILE.test(path), message: "'use server' 는 src/entities 의 *.action.ts 에만 둔다" },
        {
            isBroken: hasStaticParams && path.startsWith(SITE_ROUTES) && site !== null && SITES_WITH_REQUEST_MESSAGES.includes(site),
            message: '요청 머리글로 문구를 고르는 사이트에는 generateStaticParams 를 두지 않는다',
        },
    ])
}

const findCycles = (graph: ReadonlyMap<string, string[]>) => {
    const visited = new Set<string>()

    const visit = (path: string, trail: string[]): string[][] => {
        if (trail.includes(path)) return [[...trail.slice(trail.indexOf(path)), path]]
        if (visited.has(path)) return []
        visited.add(path)
        return (graph.get(path) ?? []).flatMap((next) => visit(next, [...trail, path]))
    }

    return [...graph.keys()].flatMap((path) => visit(path, []))
}

export const findProblems = (files: SourceFile[]) => {
    const paths = new Set(files.map(({ path }) => path))
    const modules = files.map(readModule)
    const resolveFile = (target: string) => RESOLVED_SUFFIXES.map((suffix) => target + suffix).find((path) => paths.has(path))
    const listDependencies = ({ specifiers }: Module) => specifiers.flatMap((specifier) => resolveFile(resolveAlias(specifier) ?? '') ?? [])

    return [
        ...modules.flatMap((module) => [
            ...[...checkPath(module.path), ...checkModule(module)].map((message) => `${module.path}: ${message}`),
            ...module.specifiers.flatMap((specifier) =>
                checkImport(module.path, specifier, resolveFile).map((message) => `${module.path}: ${specifier}: ${message}`),
            ),
        ]),
        ...findCycles(new Map(modules.map((module) => [module.path, listDependencies(module)]))).map((cycle) => `순환 import: ${cycle.join(' -> ')}`),
    ]
}

if (import.meta.main) {
    const paths = (await Array.fromAsync(new Glob(CHECKED_FILES).scan({ cwd: ROOT }))).toSorted()
    const files = await Promise.all(paths.map(async (path) => ({ path, text: CODE_FILE.test(path) ? await Bun.file(join(ROOT, path)).text() : '' })))
    const problems = findProblems(files)

    if (problems.length > 0) {
        process.stderr.write(`${problems.join('\n')}\n\nimport 문제 ${problems.length}건\n`)
        process.exit(1)
    }

    process.stdout.write(`파일 ${files.length}개의 import 를 확인했다\n`)
}

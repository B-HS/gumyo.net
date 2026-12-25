import { appendFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { type CollectResult, collectProvider } from '@scripts/trender/collect-provider'
import type { Provider } from '@scripts/trender/provider.type'
import { PROVIDERS } from '@scripts/trender/providers'
import { createWebhook } from '@scripts/trender/webhook'

const CONCURRENCY = 4
const MAX_REASON_LENGTH = 200
const WEB_ADDRESS = /^https?:\/\//i
const REQUIRED_NAMES = ['HUB_API_URL', 'TRENDER_WEBHOOK_SECRET'] as const

type CollectorInput = {
    args: readonly string[]
    environment: Readonly<Record<string, string | undefined>>
    providers?: readonly Provider[]
}

const runWithLimit = async <Item, Result>(items: readonly Item[], run: (item: Item) => Promise<Result>) => {
    const queue = items.entries()
    const results: Result[] = []
    const work = async () => {
        for (const [index, item] of queue) results[index] = await run(item)
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, work))
    return results
}

const readWebhook = (environment: CollectorInput['environment']) => {
    const missing = REQUIRED_NAMES.filter((name) => !environment[name]?.trim())
    if (missing.length > 0) throw new Error(`값이 비어 있다: ${missing.join(', ')}`)

    const hubUrl = environment.HUB_API_URL?.trim() ?? ''
    if (!WEB_ADDRESS.test(hubUrl) || !URL.canParse(hubUrl)) throw new Error('HUB_API_URL 이 http 나 https 주소가 아니다')
    return createWebhook({ hubUrl, secret: environment.TRENDER_WEBHOOK_SECRET ?? '' })
}

const readOptions = ({ args, environment, providers = PROVIDERS }: CollectorInput) => {
    const { values } = parseArgs({
        args: [...args],
        options: { 'only': { type: 'string', default: '' }, 'dry-run': { type: 'boolean', default: false } },
    })
    const targets = values.only ? providers.filter(({ id }) => id === values.only) : providers
    if (targets.length === 0) throw new Error('--only 에 적은 수집 대상이 없다')

    const isDryRun = values['dry-run']
    return { targets, isDryRun, webhook: isDryRun ? null : readWebhook(environment) }
}

const toCell = (text: string) => text.replace(/\s+/g, ' ').replaceAll('|', '\\|').slice(0, MAX_REASON_LENGTH).toWellFormed()

const createTable = (header: readonly string[], rows: readonly (readonly (string | number)[])[]) =>
    [header, header.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n')

const createDryRunTable = (results: readonly CollectResult[]) =>
    createTable(
        ['수집 대상', '찾은 글', '14일 안의 글', '본문 못 찾음', '미룬 글', '본문 길이', '실패 이유'],
        results.map(({ id, found, fresh, missingBodyCount, deferredCount, bodyLengths, error }) => [
            id,
            found,
            fresh,
            missingBodyCount,
            deferredCount,
            bodyLengths.join(', '),
            toCell(error ?? ''),
        ]),
    )

const createResultTable = (results: readonly CollectResult[]) =>
    createTable(
        ['수집 대상', '찾은 글', '새 글', '저장', '거절', '본문 못 찾음', '미룬 글', '실패 이유'],
        results.map(({ id, found, fresh, inserted, rejectedFields, missingBodyCount, deferredCount, error }) => [
            id,
            found,
            fresh,
            inserted,
            rejectedFields.length,
            missingBodyCount,
            deferredCount,
            toCell(error ?? ''),
        ]),
    )

const countFields = (fields: readonly string[]) =>
    [...new Set(fields)].map((field) => `${field} ${fields.filter((other) => other === field).length}개`).join(', ')

const listWarnings = (results: readonly CollectResult[]) =>
    results.flatMap(({ id, error, rejectedFields }) => [
        ...(error === null ? [] : [`${id}: ${toCell(error)}`]),
        ...(rejectedFields.length === 0 ? [] : [`${id}: 거절된 글의 필드 ${toCell(countFields(rejectedFields))}`]),
    ])

/** Collects from every source and gives the report with the exit code: 1 for a wrong setup or when more than half of the sources failed. */
export const runCollector = async (input: CollectorInput) => {
    try {
        const { targets, isDryRun, webhook } = readOptions(input)
        const results = await runWithLimit(targets, (provider) => collectProvider(provider, webhook))
        const failedCount = results.filter(({ error }) => error !== null).length
        const isFailed = results.some(({ isSetupFailure }) => isSetupFailure) || failedCount * 2 > results.length
        return {
            report: isDryRun ? createDryRunTable(results) : createResultTable(results),
            warnings: listWarnings(results),
            exitCode: isFailed ? 1 : 0,
        }
    } catch (error) {
        return { report: '수집을 시작하지 못했다', warnings: [toCell(error instanceof Error ? error.message : String(error))], exitCode: 1 }
    }
}

if (import.meta.main) {
    const { report, warnings, exitCode } = await runCollector({ args: process.argv.slice(2), environment: process.env })
    const { GITHUB_ACTIONS, GITHUB_STEP_SUMMARY } = process.env
    const prefix = GITHUB_ACTIONS === 'true' ? '::warning::' : '경고: '
    process.stdout.write([report, ...warnings.map((warning) => `${prefix}${warning}`), ''].join('\n'))
    if (GITHUB_STEP_SUMMARY) await appendFile(GITHUB_STEP_SUMMARY, [report, '', ...warnings.map((warning) => `- ${warning}`), ''].join('\n'))
    process.exitCode = exitCode
}

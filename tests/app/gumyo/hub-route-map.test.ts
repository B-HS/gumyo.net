import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import hubRoutes from '@tests/fixtures/gumyo/hub-routes.json'
import { listPageRoutes } from '@tests/support/gumyo/list-page-routes'

const HUB_ROUTE_COUNT = 168
const REPOSITORY_ROOT = join(import.meta.dir, '../../..')

const hubRouteSchema = z.array(
    z
        .strictObject({
            method: z.enum(['GET', 'POST']),
            path: z.string().startsWith('/'),
            screen: z.string().optional(),
            missingScreen: z.string().optional(),
            file: z.string().optional(),
            dropped: z.string().min(1).optional(),
            keptInHub: z.string().min(1).optional(),
        })
        .refine(
            ({ screen, missingScreen, file, dropped, keptInHub }) =>
                [screen, missingScreen, file, dropped, keptInHub].filter((target) => target !== undefined).length === 1,
            '갈 곳은 하나만 적는다',
        ),
)

const routes = hubRouteSchema.parse(hubRoutes)
const pages = new Set(listPageRoutes().map(({ route }) => route))

describe('hub 가 그리던 화면의 경로', () => {
    test('168개마다 갈 곳이 하나씩 있다', () => {
        const names = routes.map(({ method, path }) => `${method} ${path}`)

        expect(names).toHaveLength(HUB_ROUTE_COUNT)
        expect(new Set(names).size).toBe(HUB_ROUTE_COUNT)
    })

    test('대신하는 화면이 모두 있다', () => {
        expect(routes.flatMap(({ screen }) => (screen === undefined || pages.has(screen) ? [] : [screen]))).toEqual([])
    })

    test('대신하는 파일이 모두 있다', () => {
        expect(routes.flatMap(({ file }) => (file === undefined || existsSync(join(REPOSITORY_ROOT, file)) ? [] : [file]))).toEqual([])
    })

    test('아직 없다고 적은 화면은 정말 없다', () => {
        expect(routes.flatMap(({ missingScreen }) => (missingScreen !== undefined && pages.has(missingScreen) ? [missingScreen] : []))).toEqual([])
    })
})

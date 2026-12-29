import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { Glob } from 'bun'
import sharp from 'sharp'
import { getProject, getProjects, getProjectsByKind, getProjectScreenshots, toProjectCard } from '@entities/portfolio/project/project'

const PUBLIC_DIR = join(import.meta.dir, '../../../../public')
const SITE_DIR = join(PUBLIC_DIR, 'sites/portfolio')
const DATA_DIR = join(import.meta.dir, '../../../../src/entities/portfolio/project/data')

const listFiles = async (cwd: string, pattern: string) => (await Array.fromAsync(new Glob(pattern).scan({ cwd }))).toSorted()

describe('프로젝트 목록', () => {
    test('제품이 먼저 나오고 종류마다 정한 순서다', () => {
        const orders = [getProjectsByKind('product'), getProjectsByKind('toy')].map((projects) => projects.map(({ order }) => order))

        expect(getProjects()).toEqual([...getProjectsByKind('product'), ...getProjectsByKind('toy')])
        orders.forEach((order) => expect(order).toEqual(order.map((_value, index) => index + 1)))
    })

    test('자료 파일이 빠짐없이 들어 있고 파일 이름이 주소와 같다', async () => {
        const files = await listFiles(DATA_DIR, '*.json')

        expect(
            getProjects()
                .map(({ slug }) => `${slug}.json`)
                .toSorted(),
        ).toEqual(files)
    })

    test('목록에 없는 주소는 null 이다', () => {
        expect(getProject('02-kataru')?.i18n.ko.title).toBe('kataru')
        expect(getProject('toString')).toBeNull()
        expect(getProject('kataru')).toBeNull()
    })

    test('카드에는 그 언어의 제목과 요약만 있다', () => {
        const [project] = getProjects()

        expect(project && toProjectCard(project, 'ja')).toEqual({
            slug: '12-flunti',
            category: 'SaaS',
            title: project?.i18n.ja.title ?? '',
            description: project?.i18n.ja.tagline ?? '',
        })
    })
})

describe('화면 그림', () => {
    test('자료에 적은 크기가 파일과 같다', async () => {
        const screenshots = getProjects().flatMap(getProjectScreenshots)
        const sizes = await Promise.all(screenshots.map(({ src }) => sharp(join(PUBLIC_DIR, src)).metadata()))

        expect(sizes.map(({ width, height }) => ({ width, height }))).toEqual(screenshots.map(({ width, height }) => ({ width, height })))
    })

    test('폴더의 그림이 모두 이름 순서로 적혀 있다', async () => {
        const files = await listFiles(SITE_DIR, '*/*')

        expect(
            getProjects()
                .toSorted((a, b) => a.slug.localeCompare(b.slug))
                .flatMap(getProjectScreenshots)
                .map(({ publicPath }) => publicPath.slice(1)),
        ).toEqual(files)
    })
})

import type { CourseCatalog, CourseCatalogEntry, CourseCatalogSource, CourseMeta } from '@entities/rbms/course/course.schema'

export const BUNDLED_SOURCE: CourseCatalogSource = {
    id: 'bundled',
    kind: 'bundled',
    name: '시험 단위 코스',
    maker: '시험 제작자',
    page_url: 'https://maker.example.test/grade.html',
    file_url: 'http://maker.example.test/files/course.zip',
    retrieved_at: Date.UTC(2026, 9, 23, 20),
    file_sha256: 'abcdef0123456789'.repeat(4),
    detail: { constraint_sources: [{ url: 'https://rules.example.test/header.json', retrieved_on: '2026-10-22' }] },
}

export const TABLE_SOURCE: CourseCatalogSource = {
    ...BUNDLED_SOURCE,
    id: 'table',
    kind: 'table',
    name: '시험 난이도표',
    page_url: 'https://table.example.test/',
    file_url: 'https://table.example.test/header.json',
    detail: {},
}

const DAN = { system: 'genoside2018_sp', system_name: '시험 SP', label: '初段', rank: 1 } as const

export const createCourseCatalog = (): CourseCatalog => ({
    groups: [
        {
            id: 'dp',
            name: '단위 코스',
            keys: 14,
            source: BUNDLED_SOURCE,
            courses: [{ course_hash: 'hash-1', name: '첫 코스', stage_count: 4, active: true, dan: DAN }],
        },
        {
            id: 'table',
            name: '표의 코스',
            keys: 0,
            source: TABLE_SOURCE,
            courses: [
                { course_hash: 'hash-2', name: '둘째 코스', stage_count: 4, active: true, dan: null },
                { course_hash: 'hash-3', name: '빠진 코스', stage_count: 3, active: false, dan: null },
            ],
        },
    ],
})

export const createCourseMeta = (): CourseMeta => ({
    course_hash: 'hash-1',
    name: '첫 코스',
    lntype: 0,
    charts: [
        { md5: 'a'.repeat(32), sha256: '' },
        { md5: 'b'.repeat(32), sha256: 'f'.repeat(64) },
    ],
    constraint: ['grade_mirror'],
    trophy: [{ name: 'goldmedal', scorerate: 85, smissrate: 2.5 }],
    extra: {},
})

export const createCourseCatalogEntry = (): CourseCatalogEntry => ({
    course_hash: 'hash-1',
    name: '첫 코스',
    active: true,
    group: { id: 'dp', name: '단위 코스', keys: 14 },
    source: BUNDLED_SOURCE,
    dan: DAN,
    charts: createCourseMeta().charts.map((chart, position) => ({ ...chart, position, title: `곡 ${position + 1}` })),
})

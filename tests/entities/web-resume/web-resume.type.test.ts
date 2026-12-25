import { describe, expect, test } from 'bun:test'
import { webResumeDataSchema, webResumeResponseSchema } from '@entities/web-resume/web-resume.type'
import { createWebResume } from '@tests/support/create-web-resume'

const webResume = createWebResume()

describe('webResumeDataSchema', () => {
    test('customSections 가 없는 예전 데이터는 빈 배열로 읽는다', () => {
        const oldResume = Object.fromEntries(Object.entries(webResume).filter(([key]) => key !== 'customSections'))

        expect(webResumeDataSchema.parse(oldResume)).toEqual({ ...webResume, customSections: [] })
    })

    test('모든 칸을 그대로 남긴다', () => {
        expect(webResumeDataSchema.parse(webResume)).toEqual(webResume)
    })

    test('언어 키는 ko, en, jp 다', () => {
        const label = { ko: '기술', en: 'Skills', ja: '技術' }
        const { error } = webResumeDataSchema.safeParse({ ...webResume, labels: { ...webResume.labels, skills: label } })

        expect(error?.issues.map(({ path }) => path.join('.'))).toEqual(['labels.skills.jp'])
    })

    test('틀린 항목의 경로를 알 수 있다', () => {
        const [company] = webResume.workExperiences
        const { error } = webResumeDataSchema.safeParse({ ...webResume, workExperiences: [company, { ...company, projects: [{}] }] })

        expect(error?.issues[0]?.path).toEqual(['workExperiences', 1, 'projects', 0, 'title'])
    })
})

test('공개 응답은 수정 시각을 함께 담는다', () => {
    expect(webResumeResponseSchema.safeParse({ webResume, updatedAt: '2026-12-25T00:00:00.000Z' }).success).toBe(true)
    expect(webResumeResponseSchema.safeParse({ webResume }).success).toBe(false)
})

import { describe, expect, test } from 'bun:test'
import { webResumeDataSchema, webResumeInputSchema, webResumeResponseSchema } from '@entities/web-resume/web-resume.type'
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

describe('webResumeInputSchema', () => {
    const createResumeWithAddress = (address: string) => {
        const [company] = webResume.workExperiences
        const changedCompany = { ...company, projects: company.projects.map((project) => ({ ...project, site: address })) }

        return createWebResume({
            profile: { ...webResume.profile, github: address, blog: address },
            workExperiences: [company, changedCompany],
            personalProjects: changedCompany,
        })
    }

    test.each(['', 'https://example.com/a?b=1#c', 'http://example.com'])('주소 "%s" 를 그대로 받는다', (address) => {
        const resume = createResumeWithAddress(address)

        expect(webResumeInputSchema.parse(resume)).toEqual(resume)
    })

    test.each(['javascript:alert(1)', 'data:text/html,a', 'mailto:user@example.com', 'example.com/a', '//example.com/a', '/a', 'https:example.com'])(
        '주소 "%s" 를 거절하고 틀린 칸의 경로를 모두 알린다',
        (address) => {
            const resume = createResumeWithAddress(address)
            const { error } = webResumeInputSchema.safeParse(resume)

            expect(error?.issues.map(({ path }) => path.join('.'))).toEqual([
                'profile.github',
                'profile.blog',
                'workExperiences.1.projects.0.site',
                'personalProjects.projects.0.site',
            ])
            expect(webResumeDataSchema.parse(resume)).toEqual(resume)
        },
    )

    test('메일은 비어 있거나 형식이 맞아야 한다', () => {
        const checkEmail = (email: string) => webResumeInputSchema.safeParse(createWebResume({ profile: { ...webResume.profile, email } }))

        expect(checkEmail('').success).toBe(true)
        expect(checkEmail('user@example.com').success).toBe(true)
        expect(checkEmail('user@').error?.issues.map(({ path }) => path.join('.'))).toEqual(['profile.email'])
        expect(checkEmail('user@example.com?bcc=other@example.com').success).toBe(false)
    })

    test('프로젝트 주소가 없어도 받는다', () => {
        const company = {
            ...webResume.personalProjects,
            projects: webResume.personalProjects.projects.map((project) => ({ ...project, site: undefined })),
        }

        expect(webResumeInputSchema.safeParse(createWebResume({ personalProjects: company })).success).toBe(true)
    })
})

test('공개 응답은 수정 시각을 함께 담는다', () => {
    expect(webResumeResponseSchema.safeParse({ webResume, updatedAt: '2026-12-25T00:00:00.000Z' }).success).toBe(true)
    expect(webResumeResponseSchema.safeParse({ webResume }).success).toBe(false)
})

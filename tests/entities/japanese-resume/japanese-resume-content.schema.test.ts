import { expect, test } from 'bun:test'
import {
    careerHistoryContentSchema,
    createEmptyCareerHistory,
    createEmptyJapaneseResume,
    japaneseResumeContentSchema,
    knownJapaneseResumeSchema,
    storedCareerHistorySchema,
    storedJapaneseResumeSchema,
} from '@entities/japanese-resume/japanese-resume-content.schema'
import { createCareerHistoryContent, createJapaneseResumeContent } from '@tests/support/create-japanese-resume'

const withUnknownNames = () => {
    const content = createJapaneseResumeContent()
    return {
        ...content,
        memo: { note: '모르는 칸' },
        contact: { ...content.contact, fax: '000' },
        history: content.history.map((line) => ({ ...line, tag: '모르는 칸' })),
    }
}

test('빈 틀은 저장한 문서의 모양과 같다', () => {
    expect(storedJapaneseResumeSchema.parse(createEmptyJapaneseResume())).toEqual(createEmptyJapaneseResume())
    expect(storedCareerHistorySchema.parse(createEmptyCareerHistory())).toEqual(createEmptyCareerHistory())
})

test('저장하지 않은 칸은 비어 있는 것으로 읽고, 읽은 값은 그대로 저장할 수 있다', () => {
    expect(storedJapaneseResumeSchema.parse({})).toEqual(createEmptyJapaneseResume())
    expect(storedCareerHistorySchema.parse({ experience: null, jobs: [{ title: '과제' }] })).toMatchObject({
        experience: createEmptyCareerHistory().experience,
        overview: [],
        jobs: [{ title: '과제', period_from: '', tools: '' }],
    })

    const resume = storedJapaneseResumeSchema.parse({
        name: '見本',
        age: 32,
        contact: { phone: null },
        history: [{ year: 2021 }],
        gender: '모르는 값',
    })
    expect(resume).toMatchObject({ name: '見本', age: '32', contact: { phone: '', email: '' }, history: [{ year: '2021', content: '' }], gender: '' })
    expect(japaneseResumeContentSchema.safeParse(resume).success).toBe(true)
})

test('모르는 칸은 읽을 때와 저장할 때 모두 남는다', () => {
    const content = withUnknownNames()

    expect(storedJapaneseResumeSchema.parse(content)).toEqual(content)
    expect(japaneseResumeContentSchema.parse(content)).toEqual(content)
    const career = { ...createCareerHistoryContent(), memo: 1, experience: { ...createEmptyCareerHistory().experience, etc: 'a' } }
    expect(storedCareerHistorySchema.parse(career)).toEqual(career)
    expect(careerHistoryContentSchema.parse(career)).toEqual(career)
})

test('hub 가 아는 칸만 남기는 스키마는 모르는 이름을 뺀다', () => {
    expect(knownJapaneseResumeSchema.parse(withUnknownNames())).toEqual(createJapaneseResumeContent())
})

test('길이를 제한하지 않는다', () => {
    const long = 'あ'.repeat(20_000)
    const content = {
        ...createJapaneseResumeContent(),
        name: long,
        self_promotion: long,
        photo: `data:image/png;base64,${'A'.repeat(3_000_000)}`,
        history: Array.from({ length: 300 }, () => ({ year: long, month: '', content: '' })),
    }

    expect(storedJapaneseResumeSchema.safeParse(content).success).toBe(true)
    expect(japaneseResumeContentSchema.safeParse(content).success).toBe(true)
})

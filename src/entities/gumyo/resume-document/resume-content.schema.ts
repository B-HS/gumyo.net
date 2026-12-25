import { z } from 'zod'
import { localizedFrom } from '@entities/web-resume/localized-text'
import { webResumeDataSchema } from '@entities/web-resume/web-resume.type'

export const RESUME_TYPES = ['resume', 'cv', 'web'] as const

export type ResumeType = (typeof RESUME_TYPES)[number]

const presenceSchema = z.enum(['有', '無', ''])

const contactSchema = z.object({
    furigana: z.string(),
    postal: z.string(),
    address: z.string(),
    phone: z.string(),
    email: z.string(),
})

const historyLineSchema = z.object({ year: z.string(), month: z.string(), content: z.string() })

const japaneseResumeSchema = z.object({
    name_furigana: z.string(),
    name: z.string(),
    gender: z.enum(['男', '女', '']),
    birthday_year: z.string(),
    birthday_month: z.string(),
    birthday_day: z.string(),
    age: z.string(),
    photo: z.string(),
    contact: contactSchema,
    emergency: contactSchema,
    history: z.array(historyLineSchema),
    qualifications: z.array(historyLineSchema),
    self_promotion: z.string(),
    commuting_hours: z.string(),
    commuting_minutes: z.string(),
    dependents: z.string(),
    marital_status: presenceSchema,
    spouse_obligation: presenceSchema,
    objective: z.string(),
    creation_year: z.string(),
    creation_month: z.string(),
    creation_day: z.string(),
})

const careerHistorySchema = z.object({
    name: z.string(),
    kana: z.string(),
    summary: z.string(),
    experience: z.object({
        environments: z.string(),
        languages: z.string(),
        frameworks: z.string(),
        infrastructure: z.string(),
        tools: z.string(),
    }),
    overview: z.array(z.object({ title: z.string(), period: z.string(), content: z.string(), tech_stack: z.string() })),
    jobs: z.array(
        z.object({
            title: z.string(),
            period_from: z.string(),
            period_to: z.string(),
            period_span: z.string(),
            kind: z.string(),
            role: z.string(),
            size: z.string(),
            content: z.string(),
            lang: z.string(),
            tools: z.string(),
        }),
    ),
})

export const RESUME_CONTENT_SCHEMA = {
    resume: japaneseResumeSchema,
    cv: careerHistorySchema,
    web: webResumeDataSchema,
} as const satisfies Record<ResumeType, z.ZodType>

type ResumeContentByType = { [Type in ResumeType]: z.infer<(typeof RESUME_CONTENT_SCHEMA)[Type]> }

const EMPTY_CONTACT = { furigana: '', postal: '', address: '', phone: '', email: '' }
const EMPTY_TEXT = localizedFrom('')

const EMPTY_CONTENT: ResumeContentByType = {
    resume: {
        name_furigana: '',
        name: '',
        gender: '',
        birthday_year: '',
        birthday_month: '',
        birthday_day: '',
        age: '',
        photo: '',
        contact: EMPTY_CONTACT,
        emergency: EMPTY_CONTACT,
        history: [],
        qualifications: [],
        self_promotion: '',
        commuting_hours: '',
        commuting_minutes: '',
        dependents: '',
        marital_status: '',
        spouse_obligation: '',
        objective: '',
        creation_year: '',
        creation_month: '',
        creation_day: '',
    },
    cv: {
        name: '',
        kana: '',
        summary: '',
        experience: { environments: '', languages: '', frameworks: '', infrastructure: '', tools: '' },
        overview: [],
        jobs: [],
    },
    web: {
        profile: {
            firstName: '',
            lastName: '',
            firstNameReading: EMPTY_TEXT,
            lastNameReading: EMPTY_TEXT,
            jobTitle: EMPTY_TEXT,
            birthday: EMPTY_TEXT,
            location: EMPTY_TEXT,
            email: '',
            github: '',
            blog: '',
            introduce: [],
        },
        seo: { title: EMPTY_TEXT, description: EMPTY_TEXT },
        labels: { workExperience: EMPTY_TEXT, projects: EMPTY_TEXT, skills: EMPTY_TEXT, etc: EMPTY_TEXT },
        workExperiences: [],
        personalProjects: { name: EMPTY_TEXT, period: EMPTY_TEXT, location: EMPTY_TEXT, role: EMPTY_TEXT, projects: [] },
        skillGroups: [],
        additionalExperiences: [],
        customSections: [],
    },
}

/** Schema of the content of a resume of this type, which the hub checks in the same way. Other keys are dropped. */
export const getResumeContentSchema = <Type extends ResumeType>(type: Type) => RESUME_CONTENT_SCHEMA[type]

/** Content with every field and no text, which a new resume starts from. */
export const createEmptyResumeContent = <Type extends ResumeType>(type: Type) => structuredClone(EMPTY_CONTENT[type])

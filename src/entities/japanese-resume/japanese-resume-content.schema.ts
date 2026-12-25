import { z } from 'zod'

const genderSchema = z.enum(['男', '女', ''])
const presenceSchema = z.enum(['有', '無', ''])
const textSchema = z.string()

const storedTextSchema = z
    .union([z.string(), z.number().transform(String)])
    .nullish()
    .transform((value) => value ?? '')

const createContactFields = <Text extends z.ZodType>(text: Text) => ({ furigana: text, postal: text, address: text, phone: text, email: text })

const createHistoryLineFields = <Text extends z.ZodType>(text: Text) => ({ year: text, month: text, content: text })

const createResumeFields = <Text extends z.ZodType>(text: Text) => ({
    name_furigana: text,
    name: text,
    birthday_year: text,
    birthday_month: text,
    birthday_day: text,
    age: text,
    photo: text,
    self_promotion: text,
    commuting_hours: text,
    commuting_minutes: text,
    dependents: text,
    objective: text,
    creation_year: text,
    creation_month: text,
    creation_day: text,
})

const createExperienceFields = <Text extends z.ZodType>(text: Text) => ({
    environments: text,
    languages: text,
    frameworks: text,
    infrastructure: text,
    tools: text,
})

const createOverviewFields = <Text extends z.ZodType>(text: Text) => ({ title: text, period: text, content: text, tech_stack: text })

const createJobFields = <Text extends z.ZodType>(text: Text) => ({
    title: text,
    period_from: text,
    period_to: text,
    period_span: text,
    kind: text,
    role: text,
    size: text,
    content: text,
    lang: text,
    tools: text,
})

const createCareerFields = <Text extends z.ZodType>(text: Text) => ({ name: text, kana: text, summary: text })

const contactSchema = z.object(createContactFields(textSchema))
const historyLineSchema = z.object(createHistoryLineFields(textSchema))

/** The fields of 履歴書 that the hub stores. Other names are dropped, so the result tells which names a content has too many. */
export const knownJapaneseResumeSchema = z.object({
    ...createResumeFields(textSchema),
    gender: genderSchema,
    contact: contactSchema,
    emergency: contactSchema,
    history: z.array(historyLineSchema),
    qualifications: z.array(historyLineSchema),
    marital_status: presenceSchema,
    spouse_obligation: presenceSchema,
})

/** The fields of 職務経歴書 that the hub stores. Other names are dropped, so the result tells which names a content has too many. */
export const knownCareerHistorySchema = z.object({
    ...createCareerFields(textSchema),
    experience: z.object(createExperienceFields(textSchema)),
    overview: z.array(z.object(createOverviewFields(textSchema))),
    jobs: z.array(z.object(createJobFields(textSchema))),
})

export type JapaneseResumeContent = z.infer<typeof knownJapaneseResumeSchema>
export type JapaneseResumeContact = JapaneseResumeContent['contact']
export type JapaneseResumeHistoryLine = JapaneseResumeContent['history'][number]
export type JapaneseResumeGender = JapaneseResumeContent['gender']
export type JapaneseResumePresence = JapaneseResumeContent['marital_status']
export type CareerHistoryContent = z.infer<typeof knownCareerHistorySchema>
export type CareerHistoryExperience = CareerHistoryContent['experience']
export type CareerHistoryOverview = CareerHistoryContent['overview'][number]
export type CareerHistoryJob = CareerHistoryContent['jobs'][number]

const looseContactSchema = z.looseObject(createContactFields(textSchema))
const looseHistoryLineSchema = z.looseObject(createHistoryLineFields(textSchema))

/** 履歴書 as a form edits it. Names that this app does not know stay in the content. */
export const japaneseResumeContentSchema: z.ZodType<JapaneseResumeContent, JapaneseResumeContent> = z.looseObject({
    ...createResumeFields(textSchema),
    gender: genderSchema,
    contact: looseContactSchema,
    emergency: looseContactSchema,
    history: z.array(looseHistoryLineSchema),
    qualifications: z.array(looseHistoryLineSchema),
    marital_status: presenceSchema,
    spouse_obligation: presenceSchema,
})

/** 職務経歴書 as a form edits it. Names that this app does not know stay in the content. */
export const careerHistoryContentSchema: z.ZodType<CareerHistoryContent, CareerHistoryContent> = z.looseObject({
    ...createCareerFields(textSchema),
    experience: z.looseObject(createExperienceFields(textSchema)),
    overview: z.array(z.looseObject(createOverviewFields(textSchema))),
    jobs: z.array(z.looseObject(createJobFields(textSchema))),
})

const toStoredList = <Item extends z.ZodType>(item: Item) =>
    z
        .array(item)
        .nullish()
        .transform((items) => items ?? [])

const toStoredGroup = <Group extends z.ZodType>(group: Group) => z.preprocess((value) => value ?? {}, group)

const storedContactSchema = toStoredGroup(z.looseObject(createContactFields(storedTextSchema)))
const storedHistorySchema = toStoredList(z.looseObject(createHistoryLineFields(storedTextSchema)))

/** Reads a stored 履歴書 of any age: missing fields become empty and unknown names stay. The result can be saved as it is. */
export const storedJapaneseResumeSchema: z.ZodType<JapaneseResumeContent> = z.looseObject({
    ...createResumeFields(storedTextSchema),
    gender: genderSchema.catch(''),
    contact: storedContactSchema,
    emergency: storedContactSchema,
    history: storedHistorySchema,
    qualifications: storedHistorySchema,
    marital_status: presenceSchema.catch(''),
    spouse_obligation: presenceSchema.catch(''),
})

/** Reads a stored 職務経歴書 of any age: missing fields become empty and unknown names stay. The result can be saved as it is. */
export const storedCareerHistorySchema: z.ZodType<CareerHistoryContent> = z.looseObject({
    ...createCareerFields(storedTextSchema),
    experience: toStoredGroup(z.looseObject(createExperienceFields(storedTextSchema))),
    overview: toStoredList(z.looseObject(createOverviewFields(storedTextSchema))),
    jobs: toStoredList(z.looseObject(createJobFields(storedTextSchema))),
})

const EMPTY_CONTACT: JapaneseResumeContact = { furigana: '', postal: '', address: '', phone: '', email: '' }

const EMPTY_JAPANESE_RESUME: JapaneseResumeContent = {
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
}

const EMPTY_CAREER_HISTORY: CareerHistoryContent = {
    name: '',
    kana: '',
    summary: '',
    experience: { environments: '', languages: '', frameworks: '', infrastructure: '', tools: '' },
    overview: [],
    jobs: [],
}

export const createEmptyJapaneseResume = () => structuredClone(EMPTY_JAPANESE_RESUME)

export const createEmptyCareerHistory = () => structuredClone(EMPTY_CAREER_HISTORY)

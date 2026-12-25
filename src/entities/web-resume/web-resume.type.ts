import { z } from 'zod'

const WEB_PROTOCOL = /^https?$/

export const WEB_RESUME_ERROR_CODE = { CONFLICT: 'RESUME_CONFLICT' } as const

export const localizedTextSchema = z.object({
    ko: z.string(),
    en: z.string(),
    jp: z.string(),
})

const webResumeProjectSchema = z.object({
    title: localizedTextSchema,
    description: z.array(localizedTextSchema),
    skills: z.array(z.string()),
    site: z.string().optional(),
})

const webResumeCompanySchema = z.object({
    name: localizedTextSchema,
    period: localizedTextSchema,
    location: localizedTextSchema,
    role: localizedTextSchema,
    projects: z.array(webResumeProjectSchema),
})

const webResumeSkillGroupSchema = z.object({
    name: localizedTextSchema,
    items: z.array(z.string()),
})

const webResumeAdditionalExperienceSchema = z.object({
    period: localizedTextSchema,
    description: localizedTextSchema,
})

const webResumeCustomSectionSchema = z.object({
    label: localizedTextSchema,
    items: z.array(webResumeAdditionalExperienceSchema),
})

const webResumeProfileSchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    firstNameReading: localizedTextSchema,
    lastNameReading: localizedTextSchema,
    jobTitle: localizedTextSchema,
    birthday: localizedTextSchema,
    location: localizedTextSchema,
    email: z.string(),
    github: z.string(),
    blog: z.string(),
    introduce: z.array(localizedTextSchema),
})

const webResumeSeoSchema = z.object({
    title: localizedTextSchema,
    description: localizedTextSchema,
})

const webResumeLabelsSchema = z.object({
    workExperience: localizedTextSchema,
    projects: localizedTextSchema,
    skills: localizedTextSchema,
    etc: localizedTextSchema,
})

export const webResumeDataSchema = z.object({
    profile: webResumeProfileSchema,
    seo: webResumeSeoSchema,
    labels: webResumeLabelsSchema,
    workExperiences: z.array(webResumeCompanySchema),
    personalProjects: webResumeCompanySchema,
    skillGroups: z.array(webResumeSkillGroupSchema),
    additionalExperiences: z.array(webResumeAdditionalExperienceSchema),
    customSections: z.array(webResumeCustomSectionSchema).default([]),
})

const emptyInputSchema = z.literal('')
const webAddressInputSchema = z.union([emptyInputSchema, z.url({ protocol: WEB_PROTOCOL })])

const webResumeCompanyInputSchema = webResumeCompanySchema.extend({
    projects: z.array(webResumeProjectSchema.extend({ site: webAddressInputSchema.optional() })),
})

/**
 * Checks a resume before it is saved. Addresses must be http or https and the email must be valid, but both may be empty.
 * Reading uses `webResumeDataSchema`, so a resume saved before this check still opens.
 */
export const webResumeInputSchema = webResumeDataSchema.extend({
    profile: webResumeProfileSchema.extend({
        email: z.union([emptyInputSchema, z.email()]),
        github: webAddressInputSchema,
        blog: webAddressInputSchema,
    }),
    workExperiences: z.array(webResumeCompanyInputSchema),
    personalProjects: webResumeCompanyInputSchema,
})

/** The body of a save. With the `revision` that the edit started from, the hub refuses to replace a newer version. */
export const webResumeUpdateSchema = webResumeInputSchema.extend({ revision: z.string().optional() })

export const webResumeResponseSchema = z.object({
    webResume: webResumeDataSchema,
    updatedAt: z.string(),
    revision: z.string().optional(),
})

export type LocalizedText = z.infer<typeof localizedTextSchema>
export type WebResumeData = z.infer<typeof webResumeDataSchema>
export type WebResumeResponse = z.infer<typeof webResumeResponseSchema>
export type WebResumeProfile = z.infer<typeof webResumeProfileSchema>
export type WebResumeCompany = z.infer<typeof webResumeCompanySchema>
export type WebResumeSkillGroup = z.infer<typeof webResumeSkillGroupSchema>
export type WebResumeAdditionalExperience = z.infer<typeof webResumeAdditionalExperienceSchema>
export type WebResumeCustomSection = z.infer<typeof webResumeCustomSectionSchema>

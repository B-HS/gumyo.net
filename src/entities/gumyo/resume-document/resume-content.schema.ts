import { z } from 'zod'
import {
    createEmptyCareerHistory,
    createEmptyJapaneseResume,
    knownCareerHistorySchema,
    knownJapaneseResumeSchema,
} from '@entities/japanese-resume/japanese-resume-content.schema'
import type { ResumeType } from '@entities/japanese-resume/own-resume.schema'
import { localizedFrom } from '@entities/web-resume/localized-text'
import { webResumeDataSchema } from '@entities/web-resume/web-resume.type'

export const RESUME_CONTENT_SCHEMA = {
    resume: knownJapaneseResumeSchema,
    cv: knownCareerHistorySchema,
    web: webResumeDataSchema,
} as const satisfies Record<ResumeType, z.ZodType>

type ResumeContentByType = { [Type in ResumeType]: z.infer<(typeof RESUME_CONTENT_SCHEMA)[Type]> }

const EMPTY_TEXT = localizedFrom('')

const EMPTY_CONTENT: ResumeContentByType = {
    resume: createEmptyJapaneseResume(),
    cv: createEmptyCareerHistory(),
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

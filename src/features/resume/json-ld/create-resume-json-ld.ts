import type { WebResumeResponse } from '@entities/web-resume/web-resume.type'
import { OWNER, SITES } from '@shared/constants/site'
import { createProfilePageNode, createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { PERSON_ALTERNATE_NAMES, PROFILE_LINKS, PROFILE_SKILLS, SITE_ALTERNATE_NAMES } from '@shared/resume/constants/seo'
import { RESUME_LOCALE_BY_LANG, type ResumeLang } from '@shared/resume/constants/site'

const JOB_TITLES = ['Frontend Engineer', 'AI Engineer']
const ADDRESS = { '@type': 'PostalAddress', 'addressLocality': 'Seoul', 'addressCountry': 'KR' }
const SCHOOLS = ['Korea Cyber University', 'Masan University'].map((name) => ({ '@type': 'CollegeOrUniversity', name }))

export const createResumeJsonLd = ({ webResume, updatedAt }: WebResumeResponse, lang: ResumeLang, origin: string) => {
    const locale = RESUME_LOCALE_BY_LANG[lang]
    const url = getLocalizedUrl('resume', '/', { locale, origin })
    const website = { url: origin, name: SITES.resume.name }

    return [
        createWebSiteNode({ ...website, alternateName: SITE_ALTERNATE_NAMES, inLanguage: Object.values(RESUME_LOCALE_BY_LANG) }),
        createProfilePageNode({
            '@id': `${url}#profile-page`,
            url,
            website,
            'name': webResume.seo.title[lang],
            'description': webResume.seo.description[lang],
            'inLanguage': locale,
            'dateModified': updatedAt,
            'isPartOf': { '@id': `${origin}/#website` },
            'person': {
                '@id': `${origin}/#person`,
                'name': OWNER.name,
                'alternateName': PERSON_ALTERNATE_NAMES,
                url,
                'email': `mailto:${webResume.profile.email}`,
                'jobTitle': JOB_TITLES,
                'address': ADDRESS,
                'sameAs': PROFILE_LINKS,
                'knowsAbout': PROFILE_SKILLS,
                'alumniOf': SCHOOLS,
            },
        }),
    ]
}

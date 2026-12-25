import type { FC } from 'react'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { JobCard } from '@features/rirekisyo/document-form/job-card'
import { OverviewCard } from '@features/rirekisyo/document-form/overview-card'
import { TitleCard } from '@features/rirekisyo/document-form/title-card'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { sections, cv } = RIREKISYO_MESSAGES.form

export const CvFields: FC = () => (
    <>
        <TitleCard placeholder={cv.titlePlaceholder} />
        <FormCard title={sections.basic}>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <DocumentTextField name='cv.name' label={cv.name} placeholder='猫 太郎' />
                <DocumentTextField name='cv.kana' label={cv.furigana} placeholder='ねこ たろう' />
            </div>
            <DocumentTextField name='cv.summary' label={cv.summary} rows={4} placeholder={cv.summaryPlaceholder} />
        </FormCard>
        <FormCard title={sections.experience}>
            <DocumentTextField name='cv.experience.environments' label={cv.environments} rows={2} />
            <DocumentTextField name='cv.experience.languages' label={cv.languages} rows={2} />
            <DocumentTextField name='cv.experience.frameworks' label={cv.frameworks} rows={2} />
            <DocumentTextField name='cv.experience.infrastructure' label={cv.infrastructure} rows={2} />
            <DocumentTextField name='cv.experience.tools' label={cv.tools} rows={2} />
        </FormCard>
        <OverviewCard />
        <JobCard />
    </>
)

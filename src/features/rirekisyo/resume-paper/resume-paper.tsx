import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { JapaneseResumeContent } from '@entities/japanese-resume/japanese-resume-content.schema'
import { ResumeAddressTable } from '@features/rirekisyo/resume-paper/resume-address-table'
import { ResumeHead } from '@features/rirekisyo/resume-paper/resume-head'
import { ResumeHistoryTable } from '@features/rirekisyo/resume-paper/resume-history-table'
import { ResumeInfoTable } from '@features/rirekisyo/resume-paper/resume-info-table'
import { ResumeTextBox } from '@features/rirekisyo/resume-paper/resume-text-box'
import { paperFont } from '@shared/rirekisyo/ui/paper-font'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type ResumePaperProps = { content: JapaneseResumeContent; today: Date }

const MIN_QUALIFICATION_ROWS = 5
const EMPTY_ROW = { year: '', month: '', content: '' }

/** The two A4 sheets of 履歴書. The styles are in `document-paper.css` of the site, which the route has to import. */
export const ResumePaper: FC<ResumePaperProps> = ({ content, today }) => {
    const { contact, emergency, history, qualifications, self_promotion: selfPromotion, objective } = content
    const emptyRowCount = Math.max(MIN_QUALIFICATION_ROWS - qualifications.length, 0)

    return (
        <ScrollFrame orientation='horizontal' className='mt-4 print:mt-0' contentClassName={cn('document-paper resume-paper', paperFont.variable)}>
            <section className='resume-sheet'>
                <ResumeHead content={content} today={today} />
                <ResumeAddressTable contact={contact} emergency={emergency} />
                <ResumeHistoryTable heading='学歴・職歴' lines={history} />
            </section>
            <section className='resume-sheet'>
                <ResumeHistoryTable heading='免許・資格' lines={[...qualifications, ...Array.from({ length: emptyRowCount }, () => EMPTY_ROW)]} />
                <ResumeInfoTable content={content} />
                <ResumeTextBox heading='志望の動機、自己PR、趣味、特技など' text={selfPromotion} className='resume-promotion' />
                <ResumeTextBox
                    heading='本人希望記入欄（特に待遇・職種・勤務時間・その他についての希望などがあれば記入）'
                    text={objective}
                    className='resume-objective'
                />
            </section>
        </ScrollFrame>
    )
}

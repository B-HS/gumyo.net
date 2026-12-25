import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CareerHistoryContent } from '@entities/japanese-resume/japanese-resume-content.schema'
import { CvExperienceTable } from '@features/rirekisyo/cv-paper/cv-experience-table'
import { CvJob } from '@features/rirekisyo/cv-paper/cv-job'
import { CvOverviewTable } from '@features/rirekisyo/cv-paper/cv-overview-table'
import { paperFont } from '@shared/rirekisyo/ui/paper-font'

type CvPaperProps = { content: CareerHistoryContent; today: Date }

const DATE_FORMAT = { year: 'numeric', month: 'long', day: 'numeric' } as const

/** The sheet of 職務経歴書, dated today. The styles are in `document-paper.css` of the site, which the route has to import. */
export const CvPaper: FC<CvPaperProps> = ({ content: { name, kana, summary, experience, overview, jobs }, today }) => (
    <div className={cn('document-paper cv-sheet', paperFont.variable)}>
        <div className='cv-paper'>
            <h1 className='cv-title'>職務経歴書</h1>
            <p className='cv-date-line'>{today.toLocaleDateString('ja-JP', DATE_FORMAT)} 現在</p>
            <table>
                <tbody>
                    <tr>
                        <th className='cv-header-label cv-thick-top cv-thick-left cv-thick-bottom'>フリガナ</th>
                        <td className='cv-thick-top cv-thick-bottom'>{kana}</td>
                        <th className='cv-header-label cv-thick-top cv-thick-bottom'>氏名</th>
                        <td className='cv-profile-name cv-thick-top cv-thick-bottom cv-thick-right'>{name}</td>
                    </tr>
                </tbody>
            </table>
            {summary === '' ? null : (
                <>
                    <div className='cv-section-title'>職務要約</div>
                    <div className='cv-summary-box'>{summary}</div>
                </>
            )}
            <CvExperienceTable experience={experience} />
            <div className='cv-section-title'>業務概要</div>
            <CvOverviewTable overview={overview} />
            <div className='cv-section-title'>業務詳細</div>
            {jobs.map((job, index) => (
                <CvJob key={index} job={job} />
            ))}
        </div>
    </div>
)

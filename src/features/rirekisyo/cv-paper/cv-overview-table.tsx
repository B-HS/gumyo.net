import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CareerHistoryOverview } from '@entities/japanese-resume/japanese-resume-content.schema'
import { CvPeriod } from '@features/rirekisyo/cv-paper/cv-period'

type CvOverviewTableProps = { overview: readonly CareerHistoryOverview[] }

export const CvOverviewTable: FC<CvOverviewTableProps> = ({ overview }) => (
    <table>
        <thead>
            <tr>
                <th className='cv-header-label cv-thick-top cv-thick-left' style={{ width: '130px' }}>
                    期間
                </th>
                <th className='cv-header-label cv-thick-top'>担当業務内容</th>
                <th className='cv-header-label cv-thick-top cv-thick-right' style={{ width: '150px' }}>
                    言語・環境
                </th>
            </tr>
        </thead>
        <tbody>
            {overview.map(({ title, period, content, tech_stack: techStack }, index) => {
                const lastRowClass = index === overview.length - 1 && 'cv-thick-bottom'

                return (
                    <tr key={index}>
                        <td className={cn('cv-center cv-small cv-thick-left', lastRowClass)}>
                            <CvPeriod period={period} />
                        </td>
                        <td className={cn('cv-top', lastRowClass)}>
                            <strong>{title}</strong>
                            <br />
                            <span className='cv-pre'>{content}</span>
                        </td>
                        <td className={cn('cv-top cv-pre cv-small cv-thick-right', lastRowClass)}>{techStack.trim()}</td>
                    </tr>
                )
            })}
        </tbody>
    </table>
)

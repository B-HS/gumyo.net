import type { FC } from 'react'
import type { JapaneseResumeHistoryLine } from '@entities/japanese-resume/japanese-resume-content.schema'

type ResumeHistoryTableProps = { heading: string; lines: readonly JapaneseResumeHistoryLine[] }

const CONTENT_CLASS = new Map([
    ['学歴', 'resume-heading'],
    ['職歴', 'resume-heading'],
    ['以上', 'resume-end'],
])

export const ResumeHistoryTable: FC<ResumeHistoryTableProps> = ({ heading, lines }) => (
    <table className='resume-history resume-section'>
        <colgroup>
            <col className='resume-col-year' />
            <col className='resume-col-month' />
            <col />
        </colgroup>
        <thead>
            <tr>
                <th>年</th>
                <th>月</th>
                <th>{heading}</th>
            </tr>
        </thead>
        <tbody>
            {lines.map(({ year, month, content }, index) => (
                <tr key={index}>
                    <td className='resume-col-year'>{year}</td>
                    <td className='resume-col-month'>{month}</td>
                    <td className={CONTENT_CLASS.get(content.trim())}>{content}</td>
                </tr>
            ))}
        </tbody>
    </table>
)

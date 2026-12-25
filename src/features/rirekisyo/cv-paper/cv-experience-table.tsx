import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CareerHistoryExperience } from '@entities/japanese-resume/japanese-resume-content.schema'

type CvExperienceTableProps = { experience: CareerHistoryExperience }

const COLUMNS = [
    { field: 'environments', label: '環境(OS等)', width: '18%' },
    { field: 'languages', label: '開発言語', width: '16%' },
    { field: 'frameworks', label: 'FW・ライブラリ', width: '26%' },
    { field: 'infrastructure', label: 'インフラ等', width: '20%' },
    { field: 'tools', label: 'ツール', width: '20%' },
] as const
const [LAST_COLUMN] = COLUMNS.slice(-1)

export const CvExperienceTable: FC<CvExperienceTableProps> = ({ experience }) => (
    <table className='cv-experience'>
        <colgroup>
            <col style={{ width: '50px' }} />
            {COLUMNS.map(({ field, width }) => (
                <col key={field} style={{ width }} />
            ))}
        </colgroup>
        <thead>
            <tr>
                <td className='cv-thick-top cv-thick-left' rowSpan={2} />
                {COLUMNS.map((column) => (
                    <th key={column.field} className={cn('cv-header-label cv-thick-top', column === LAST_COLUMN && 'cv-thick-right')}>
                        {column.label}
                    </th>
                ))}
            </tr>
        </thead>
        <tbody>
            <tr>
                <th className='cv-row-label cv-thick-left cv-thick-bottom'>
                    実務
                    <br />
                    経験
                </th>
                {COLUMNS.map((column) => (
                    <td key={column.field} className={cn('cv-thick-bottom cv-top cv-pre', column === LAST_COLUMN && 'cv-thick-right')}>
                        {experience[column.field].trim()}
                    </td>
                ))}
            </tr>
        </tbody>
    </table>
)

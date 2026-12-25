import type { FC } from 'react'
import type { JapaneseResumeContent } from '@entities/japanese-resume/japanese-resume-content.schema'

type ResumeInfoTableProps = {
    content: Pick<JapaneseResumeContent, 'commuting_hours' | 'commuting_minutes' | 'dependents' | 'marital_status' | 'spouse_obligation'>
}

const NONE = '無'

const formatCommutingTime = (hours: string, minutes: string) => {
    const time = [hours && `${hours}時間`, minutes && `${minutes}分`].join('')
    return time === '' ? '-' : `約${time}`
}

export const ResumeInfoTable: FC<ResumeInfoTableProps> = ({ content }) => {
    const { commuting_hours: hours, commuting_minutes: minutes, dependents, marital_status: spouse, spouse_obligation: obligation } = content
    const items = [
        { label: '通勤時間', value: formatCommutingTime(hours, minutes) },
        { label: '扶養家族数（配偶者を除く）', value: Number(dependents) > 0 ? `${dependents}人` : NONE },
        { label: '配偶者', value: spouse === '' ? NONE : spouse },
        { label: '配偶者の扶養義務', value: obligation === '' ? NONE : obligation },
    ]

    return (
        <table className='resume-info resume-section'>
            <tbody>
                <tr>
                    {items.map(({ label, value }) => (
                        <td key={label}>
                            <span className='resume-small'>{label}</span>
                            <span className='resume-info-value'>{value}</span>
                        </td>
                    ))}
                </tr>
            </tbody>
        </table>
    )
}

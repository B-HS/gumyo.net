import type { FC } from 'react'
import type { JapaneseResumeContent } from '@entities/japanese-resume/japanese-resume-content.schema'
import { toLineBreaks } from '@features/rirekisyo/resume-paper/to-line-breaks'
import { getAgeFromEraDate, toWesternYear } from '@shared/rirekisyo/lib/japanese-era'

type ResumeHeadProps = { content: JapaneseResumeContent; today: Date }

const PHOTO_PREFIX = 'data:image/'

const formatBirthday = ({ birthday_year: year, birthday_month: month, birthday_day: day, age }: JapaneseResumeContent, today: Date) =>
    year === '' ? '' : `${toWesternYear(year) ?? year}年 ${month}月 ${day}日生（満 ${getAgeFromEraDate(year, month, day, today) ?? age} 歳）`

export const ResumeHead: FC<ResumeHeadProps> = ({ content, today }) => {
    const { name, name_furigana: furigana, gender, photo, creation_year: year, creation_month: month, creation_day: day } = content

    return (
        <div className='resume-head'>
            <div>
                <div className='resume-title-row'>
                    <h1 className='resume-title'>履歴書</h1>
                    {year === '' ? null : (
                        <span className='resume-date'>
                            {year}年 {month}月 {day}日現在
                        </span>
                    )}
                </div>
                <table className='resume-name-table'>
                    <colgroup>
                        <col style={{ width: '20mm' }} />
                        <col />
                        <col style={{ width: '16mm' }} />
                    </colgroup>
                    <tbody>
                        <tr>
                            <th className='resume-label resume-dashed-bottom'>ふりがな</th>
                            <td className='resume-dashed-bottom resume-pre' colSpan={2}>
                                {toLineBreaks(furigana)}
                            </td>
                        </tr>
                        <tr>
                            <th className='resume-label'>氏名</th>
                            <td className='resume-name-value' colSpan={2}>
                                {name}
                            </td>
                        </tr>
                        <tr>
                            <th className='resume-label'>生年月日</th>
                            <td className='resume-birth-value'>{formatBirthday(content, today)}</td>
                            <td className='resume-birth-value text-center'>{gender}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className='resume-photo'>
                <div className='resume-photo-box'>
                    {photo.startsWith(PHOTO_PREFIX) ? (
                        <img src={photo} alt={`${name}の証明写真`} />
                    ) : (
                        <>
                            <span>写真</span>
                            <span className='resume-small'>縦4cm×横3cm</span>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

import { type FC, Fragment } from 'react'
import type { JapaneseResumeContact } from '@entities/japanese-resume/japanese-resume-content.schema'
import { toLineBreaks } from '@features/rirekisyo/resume-paper/to-line-breaks'

type ResumeAddressTableProps = { contact: JapaneseResumeContact; emergency: JapaneseResumeContact }

export const ResumeAddressTable: FC<ResumeAddressTableProps> = ({ contact, emergency }) => (
    <table className='resume-address-table'>
        <colgroup>
            <col />
            <col style={{ width: '42mm' }} />
        </colgroup>
        <tbody>
            {[
                { label: '現住所', value: contact },
                { label: '連絡先', value: emergency },
            ].map(({ label, value }) => (
                <Fragment key={label}>
                    <tr>
                        <td className='resume-dashed-bottom'>
                            <span className='resume-label resume-inline-label'>ふりがな</span>
                            <span className='resume-pre'>{toLineBreaks(value.furigana)}</span>
                        </td>
                        <td className='resume-contact-cell' rowSpan={2}>
                            <div className='resume-contact-part'>
                                電話
                                <br />
                                {value.phone}
                            </div>
                            <div className='resume-contact-part'>
                                E-MAIL
                                <br />
                                {value.email}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <span className='resume-label resume-inline-label'>{label} 〒</span>
                            <span>{value.postal}</span>
                            <div className='resume-address-value resume-pre'>{toLineBreaks(value.address)}</div>
                        </td>
                    </tr>
                </Fragment>
            ))}
        </tbody>
    </table>
)

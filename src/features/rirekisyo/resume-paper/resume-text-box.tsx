import type { FC } from 'react'
import { toLineBreaks } from '@features/rirekisyo/resume-paper/to-line-breaks'

type ResumeTextBoxProps = { heading: string; text: string; className: string }

export const ResumeTextBox: FC<ResumeTextBoxProps> = ({ heading, text, className }) => (
    <div className={`resume-box resume-section ${className}`}>
        <div className='resume-small'>{heading}</div>
        <div className='resume-box-body'>{toLineBreaks(text)}</div>
    </div>
)

import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'

type InlineCodeTextProps = { text: string }

const CODE_SPAN = /`([^`]+)`/

/** Text whose parts between backticks are shown as code. */
export const InlineCodeText: FC<InlineCodeTextProps> = ({ text }) =>
    text.split(CODE_SPAN).map((part, index) =>
        index % 2 === 1 ? (
            <Typography key={index} variant='code'>
                {part}
            </Typography>
        ) : (
            part
        ),
    )

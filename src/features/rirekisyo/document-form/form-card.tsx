import { type FC, type PropsWithChildren, useId } from 'react'
import { Card, CardContent, CardHeader } from '@sharpening/core/components/card'

type FormCardProps = PropsWithChildren<{ title: string }>

export const FormCard: FC<FormCardProps> = ({ title, children }) => {
    const titleId = useId()

    return (
        <Card role='group' aria-labelledby={titleId}>
            <CardHeader className='px-5'>
                <h2 id={titleId} className='text-sm leading-snug font-semibold tracking-tight'>
                    {title}
                </h2>
            </CardHeader>
            <CardContent className='flex flex-col gap-3 px-5 py-4'>{children}</CardContent>
        </Card>
    )
}

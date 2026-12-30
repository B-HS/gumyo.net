import type { FC } from 'react'
import { CopyButton } from '@shared/ui/copy-button'

export type UsageExampleProps = {
    /** Header that carries the credential. */
    header: string
    /** What goes into the header, with its particle, such as `키를`. */
    credential: string
    command: string
}

/** One request that works with an issued credential, with a button that copies it. */
export const UsageExample: FC<UsageExampleProps> = ({ header, credential, command }) => (
    <div className='flex min-w-0 flex-col items-start gap-2'>
        <p className='text-2xs leading-relaxed text-muted-foreground'>
            요청의 <code className='font-mono text-foreground'>{header}</code> 머리글에 {credential} 넣습니다.
        </p>
        <code translate='no' className='block w-full border border-border bg-muted/40 px-2.5 py-2 font-mono text-2xs leading-4 break-all'>
            {command}
        </code>
        <CopyButton text={command} label='예시 복사' messages={{ success: '예시 복사됨', error: '예시 복사 실패' }} />
    </div>
)

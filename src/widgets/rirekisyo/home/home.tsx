import { FileText, Plus } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { SITES } from '@shared/constants/site'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { homeDescription, create } = RIREKISYO_MESSAGES.shell

export const Home: FC = () => (
    <div className='flex flex-1 flex-col items-center justify-center gap-6 p-8'>
        <FileText aria-hidden='true' className='size-16 text-muted-foreground' strokeWidth={1.5} />
        <div className='text-center'>
            <h1 className='text-xl font-semibold'>{SITES.rirekisyo.name}</h1>
            <p className='mt-2 text-sm text-muted-foreground'>{homeDescription}</p>
        </div>
        <Button asChild>
            <Link href='/resume/new'>
                <Plus aria-hidden='true' />
                {create}
            </Link>
        </Button>
    </div>
)

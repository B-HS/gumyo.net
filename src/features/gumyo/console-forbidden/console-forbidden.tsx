import { Lock } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { CONSOLE_SECTIONS } from '@shared/gumyo/constants/site'
import { EmptyState } from '@shared/ui/empty-state'

export const ConsoleForbidden: FC = () => (
    <EmptyState
        icon={<Lock />}
        title='볼 수 있는 권한이 없습니다'
        description='이 계정의 역할로는 열 수 없는 화면입니다.'
        action={
            <Button asChild size='sm' variant='outline'>
                <Link href={CONSOLE_SECTIONS.admin.rootPath}>현황으로</Link>
            </Button>
        }
    />
)

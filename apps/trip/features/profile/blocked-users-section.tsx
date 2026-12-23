import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PostAuthor } from '@/entities/community/community.type'
import { AuthorChip } from '@/features/community/author-chip'
import { CellButton } from '@/shared/ui/cell-button'
import { SectionBar } from '@/shared/ui/section-bar'

export type BlockedUsersSectionProps = {
    users: PostAuthor[]
    isPending: boolean
    onUnblock: (userId: string) => void
}

export const BlockedUsersSection: FC<BlockedUsersSectionProps> = ({ users, isPending, onUnblock }) => {
    const t = useTranslations('community.moderation')
    const tBlocked = useTranslations('profile.blocked')

    return (
        <section className='flex flex-col gap-px bg-seam'>
            <SectionBar title={tBlocked('title')} description={tBlocked('description')} />
            {users.length === 0 ? (
                <div className='flex flex-wrap items-stretch gap-px bg-seam'>
                    <p className='flex min-h-10 min-w-0 flex-1 items-center bg-card px-3 text-xs text-muted-foreground'>{tBlocked('empty')}</p>
                </div>
            ) : (
                <ul className='flex flex-col gap-px bg-seam'>
                    {users.map((user) => (
                        <li key={user.id} className='flex flex-wrap items-stretch gap-px bg-seam'>
                            <div className='flex min-h-10 min-w-0 flex-1 items-center bg-card px-3'>
                                <AuthorChip author={user} />
                            </div>
                            <CellButton type='button' disabled={isPending} onClick={() => onUnblock(user.id)}>
                                {t('unblock')}
                            </CellButton>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

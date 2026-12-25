import { PenLine } from 'lucide-react'
import type { FC } from 'react'
import { createEditPath } from '@shared/blog/constants/article-path'
import { BarButton } from '@shared/ui/bar-button'

type PostEditLinkProps = { postId: number }

export const PostEditLink: FC<PostEditLinkProps> = ({ postId }) => (
    <BarButton label='수정' aria-label='글 수정' icon={<PenLine />} href={createEditPath(postId)} line='none' isCollapsible />
)

'use client'

import type { FC } from 'react'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { UNTITLED_LABEL } from '@shared/gumyo/constants/label'
import { formatFileSize } from '@shared/lib/format-file-size'
import { CopyButton } from '@shared/ui/copy-button'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { IMAGE_COPY_MESSAGES } from '@widgets/gumyo/image-list/image-copy.constant'
import type { ImageListItem } from '@widgets/gumyo/image-list/image-list.type'
import { getFormatText, getResolutionText } from '@widgets/gumyo/image-list/image-text'

type ImageQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & { image: ImageListItem; canOpenUsers: boolean }

const NO_USE_TEXT = '없음'
const UNKNOWN_UPLOADER_TEXT = '알 수 없음'
const POST_LINK_CLASS_NAME = 'underline-offset-4 hover:underline [&_svg]:ms-1 [&_svg]:inline-block [&_svg]:size-3 [&_svg]:align-[-0.125em]'

export const ImageQuickView: FC<ImageQuickViewProps> = ({ image, canOpenUsers, ...props }) => {
    const { name, r2Key, url, bucket, sizeBytes, mimeType, uploadedBy, posts, messageCount, createdAt } = image

    const postLinks = (
        <ul className='flex flex-col gap-1'>
            {posts.map(({ postId, title, isDraft, href }) => (
                <li key={postId}>
                    <ExternalAnchor href={href} newTabHint=' 새 탭에서 열림' className={POST_LINK_CLASS_NAME}>
                        {title || UNTITLED_LABEL}
                    </ExternalAnchor>
                    {isDraft ? <span className='text-muted-foreground'> (작업본)</span> : null}
                </li>
            ))}
        </ul>
    )

    return (
        <QuickView
            {...props}
            title={name}
            description='이미지 요약'
            items={[
                { id: 'resolution', label: '해상도', value: getResolutionText(image), isMono: true },
                { id: 'size', label: '크기', value: formatFileSize(sizeBytes), isMono: true },
                { id: 'format', label: '형식', value: getFormatText(mimeType), isMono: true },
                { id: 'bucket', label: '저장소', value: bucket, isMono: true },
                { id: 'key', label: '키', value: r2Key, isMono: true },
                {
                    id: 'uploader',
                    label: '올린 사람',
                    value:
                        uploadedBy === null || uploadedBy.email === null ? (
                            UNKNOWN_UPLOADER_TEXT
                        ) : (
                            <span className='inline-flex max-w-full'>
                                <UserCell userId={uploadedBy.id} email={uploadedBy.email} canOpenUsers={canOpenUsers} />
                            </span>
                        ),
                },
                { id: 'created', label: '올린 날', value: <Timestamp value={createdAt} /> },
                { id: 'posts', label: '쓰는 글', value: posts.length > 0 ? postLinks : NO_USE_TEXT },
                { id: 'messages', label: '쓰는 기록', value: messageCount > 0 ? `${formatCount(messageCount)}개` : NO_USE_TEXT },
            ]}>
            <div className='p-3.5'>
                <CopyButton text={url} label='주소 복사' messages={IMAGE_COPY_MESSAGES} className='w-full' />
            </div>
        </QuickView>
    )
}

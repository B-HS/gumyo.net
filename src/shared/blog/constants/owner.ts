import { BriefcaseIcon, CalendarIcon, Link2Icon, MapPinIcon } from 'lucide-react'
import { createAvatarImageSrc } from '@shared/blog/lib/image/create-avatar-image-src'
import { AVATAR_IMAGE_SIZE } from '@shared/blog/lib/image/image-sizes.constant'
import ownerProfileImage from '@shared/blog/lib/images/profile.jpeg'
import logProfileImage from '@shared/blog/lib/images/seyanaprofile.png'
import { SITES } from '@shared/constants/site'

export const BLOG_NAME = SITES.blog.name
export const BLOG_DESCRIPTION = 'Frontend Engineer Blog - Next.js, React, TypeScript'
export const BRAND_LABEL = 'HYUNSEOK'

export const OWNER_AVATAR_SRC = createAvatarImageSrc(ownerProfileImage, AVATAR_IMAGE_SIZE.OWNER_CARD)

export const LOG_AVATAR_SRC = createAvatarImageSrc(logProfileImage, AVATAR_IMAGE_SIZE.LOG_PROFILE)

export const LOG_INFO_ICON = {
    role: BriefcaseIcon,
    started: CalendarIcon,
    github: Link2Icon,
    location: MapPinIcon,
} as const

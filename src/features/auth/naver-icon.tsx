import type { ComponentProps, FC } from 'react'

export type NaverIconProps = ComponentProps<'svg'>

export const NaverIcon: FC<NaverIconProps> = (props) => (
    <svg aria-hidden='true' viewBox='0 0 24 24' fill='currentColor' {...props}>
        <path d='M15.2 12.6 8.55 3H3v18h5.8v-9.6L15.45 21H21V3h-5.8z' />
    </svg>
)

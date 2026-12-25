import type { FC, PropsWithChildren } from 'react'

export const PixelSizeText: FC<PropsWithChildren> = ({ children }) => <span className='text-foreground font-mono tabular-nums'>{children}</span>

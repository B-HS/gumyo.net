import type { FC, PropsWithChildren, ReactNode } from 'react'

type DocumentProps = PropsWithChildren<{ title: string; meta: ReactNode; actions: ReactNode; keywords?: string[] }>

export const Document: FC<DocumentProps> = ({ title, meta, actions, keywords = [], children }) => (
    <article className='mx-auto flex w-full max-w-4xl flex-1 flex-col border-border bg-card lg:border-x'>
        <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border'>
            <div className='flex min-w-0 items-center gap-2 px-3 text-xs whitespace-nowrap text-muted-foreground'>{meta}</div>
            <div className='ms-auto flex shrink-0 border-s border-border [&>*+*]:border-s [&>*]:border-border'>{actions}</div>
        </div>
        <header className='flex flex-col gap-3 border-b border-border p-4 md:p-6'>
            <h1 className='text-2xl leading-tight font-semibold tracking-tight wrap-break-word'>{title}</h1>
            {keywords.length > 0 && (
                <ul className='flex flex-wrap gap-1'>
                    {keywords.map((keyword) => (
                        <li key={keyword} className='sp-badge'>
                            {keyword}
                        </li>
                    ))}
                </ul>
            )}
        </header>
        <div className='p-4 md:p-6'>{children}</div>
    </article>
)

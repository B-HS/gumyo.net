import Link from 'next/link'

const NotFoundPage = () => (
    <main className='mx-auto flex min-h-[70dvh] w-full max-w-[1600px] flex-col items-center justify-center border-x border-border px-6 py-16 text-center'>
        <p className='font-mono text-2xs tracking-(--sp-tracking-eyebrow) text-signal uppercase'>404</p>
        <h1 className='mt-3 text-2xl font-medium tracking-tight'>Page not found</h1>
        <p className='mt-2 max-w-[36ch] text-2xs leading-5 text-muted-foreground'>
            This path does not exist. The scanner is available on the home page.
        </p>
        <Link
            href='/'
            className='mt-6 inline-flex h-8 items-center border border-foreground bg-foreground px-3 text-2xs font-medium text-background transition-opacity hover:opacity-80'>
            Back to the scanner
        </Link>
    </main>
)

export default NotFoundPage

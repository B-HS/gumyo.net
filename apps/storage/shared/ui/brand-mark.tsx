import { BRAND_NAME } from '@shared/constant/brand'

const BrandMark = () => (
    <>
        <span
            aria-hidden='true'
            className='inline-flex size-5 shrink-0 items-center justify-center bg-foreground font-mono text-2xs font-semibold text-background'>
            B
        </span>
        <span>{BRAND_NAME}</span>
    </>
)

export { BrandMark }

import type { ComponentProps, FC } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'

type BarSearchInputProps = Omit<ComponentProps<typeof Input>, 'type'>

/** Search box that fills a bar, with the magnifier inside. The parent has to be `relative` and give the height. */
export const BarSearchInput: FC<BarSearchInputProps> = ({ className, ...props }) => (
    <>
        <Search aria-hidden='true' className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground' />
        <Input
            type='search'
            enterKeyHint='search'
            autoComplete='off'
            {...props}
            className={cn(
                'h-full appearance-none rounded-none border-0 py-0 ps-9.5 pe-3.5 text-ellipsis focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-search-cancel-button]:hidden',
                className,
            )}
        />
    </>
)

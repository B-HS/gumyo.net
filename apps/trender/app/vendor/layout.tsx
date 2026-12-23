import type { FC, PropsWithChildren } from 'react'
import { VendorSidebar } from '@widgets/vendor/vendor-sidebar'

const VendorLayout: FC<PropsWithChildren> = ({ children }) => (
    <div className='flex flex-1 flex-col lg:flex-row'>
        <VendorSidebar />
        <div className='flex min-w-0 flex-1 flex-col'>{children}</div>
    </div>
)

export default VendorLayout

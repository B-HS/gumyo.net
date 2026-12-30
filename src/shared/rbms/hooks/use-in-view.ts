'use client'

import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { DASHBOARD_IN_VIEW_ROOT_MARGIN } from '@shared/rbms/constants/dashboard'
import { findScrollRoot } from '@shared/rbms/lib/find-scroll-root'

/** Tells a panel when it has first come near the screen, so it starts its own requests only once it is about to be seen. */
export const useInView = () => {
    const { ref, hasBeenSeen } = useHasBeenSeen({ margin: DASHBOARD_IN_VIEW_ROOT_MARGIN, findRoot: findScrollRoot })

    return { ref, isInView: hasBeenSeen }
}

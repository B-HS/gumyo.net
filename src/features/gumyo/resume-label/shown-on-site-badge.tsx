import type { FC } from 'react'
import { SHOWN_ON_SITE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'

/** Marks the web resume that the resume site shows now. Its visibility is a separate value. */
export const ShownOnSiteBadge: FC = () => <StatusBadge tone='success' label={SHOWN_ON_SITE_LABEL} />

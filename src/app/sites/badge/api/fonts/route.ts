import { LOCAL_FONTS } from '@shared/badge/constants/font-options'

export const GET = () => Response.json({ local: LOCAL_FONTS, googleFontsSupported: true })

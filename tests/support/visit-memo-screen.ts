import { act } from '@testing-library/react'
import { openHref } from '@features/memo/memo-link/open-href'

/** Goes to another screen of the app, as a link does. */
export const visitMemoScreen = (href: string) => act(async () => void openHref(href))

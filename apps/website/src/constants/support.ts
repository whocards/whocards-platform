import type {Link} from './navigation'

/** The footer's /support entry, only while a support URL is set. */
export const supportLinks = (supportUrl: string | undefined): Link[] =>
  supportUrl ? [{href: '/support', title: 'Support WhoCards'}] : []

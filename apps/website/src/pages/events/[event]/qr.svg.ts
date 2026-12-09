import type {APIRoute} from 'astro'
import {eventPaths, eventQrUrl} from '~data/events'
import type {Event} from '~data/events'
import {brandedQrSvg} from '~lib/events/qr'

export const getStaticPaths = eventPaths

export const GET: APIRoute<{event: Event}> = ({props: {event}, site}) =>
  new Response(brandedQrSvg(eventQrUrl(site, event.slug), event.qr, event.logo), {
    headers: {'Content-Type': 'image/svg+xml'},
  })

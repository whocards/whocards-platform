import type {APIRoute} from 'astro'
import {eventPaths, eventQrUrl} from '~data/events'
import type {Event} from '~data/events'
import {brandedQrSvg, qrPng} from '~lib/events/qr'

export const getStaticPaths = eventPaths

// Poster size: sharp at A3 and above.
const WIDTH = 2048

export const GET: APIRoute<{event: Event}> = ({props: {event}, site}) =>
  new Response(
    new Uint8Array(qrPng(brandedQrSvg(eventQrUrl(site, event.slug), event.qr, event.logo), WIDTH)),
    {
      headers: {'Content-Type': 'image/png'},
    }
  )

import { getEventContext } from 'nitro/h3'
import type { RequestEvent } from '@nuxt/schema'

export const useSocketIO = (event: RequestEvent) => {
  const context = getEventContext(event)
  return context.io
}

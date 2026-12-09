import { defineNuxtPlugin, useSocketIO } from '#imports'

import type { FetchOptions } from 'nuxt/app'

export default defineNuxtPlugin({
  dependsOn: ['nuxt-socket.io'],
  order: 50,
  setup() {
    const options: FetchOptions = {
      onRequest: ({ request, options }) => {
        const socket = useSocketIO()
        if (!socket.id) return
        // Never leak the socket id to third-party origins
        const url = typeof request === 'string' ? request : request.url
        const { origin } = new URL(url, location.origin)
        if (origin !== location.origin) return
        options.headers.set('io', socket.id)
      },
    }

    if ('$fetch' in globalThis) {
      const $fetch = globalThis.$fetch.create(options)
      globalThis.$fetch = $fetch
      return
    }
  },
})

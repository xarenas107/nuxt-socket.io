import { Server } from 'socket.io'
import { Server as Engine } from 'engine.io'
import { randomUUID } from 'node:crypto'
import { configKey } from '../../utils/constants'
import { definePlugin } from 'nitro'
import { getCookie, getEventContext, isEvent, setCookie } from 'nitro/h3'
import { useRuntimeConfig } from 'nuxt/server'

import type { ServerOptions } from 'socket.io'

export interface SocketIOInstance {
  io: Server
  engine: Engine
}

export interface SocketH3EventContext {
  server: Server
  self: Server['emit']
  to: (uid: string, event: string, ...message: any[]) => boolean
  getId: () => string | undefined
}

declare module 'nitro/types' {
  interface ServerRequestContext {
    io: SocketH3EventContext
  }
}

let instance: SocketIOInstance | undefined

// Shared with the route handler: Nitro v3 plugins cannot register routes at runtime
export const useSocketIOInstance = () => instance

export default definePlugin(async (nitro) => {
  const runtime = useRuntimeConfig()
  // `debug` is a module option, not a socket.io one
  const { debug, ...server } = runtime.io
  const options: Partial<ServerOptions> = server
  await nitro.hooks.callHook(`${configKey}:server:config`, options)

  const { cookie } = runtime.public[configKey]

  const engine = new Engine(options)
  const io = new Server(options)
  if (debug) console.info('Websocket server initialized')

  io.bind(engine)
  instance = { io, engine }

  await nitro.hooks.callHook(`${configKey}:server:done`, io)

  // Cookie ids are rooms under a prefix: sending someone's public socket.id cannot reach their socket
  const room = (id: string) => `${configKey}:${id}`

  // The browser sends the `io` cookie on the handshake (any transport): its sockets share that room
  if (cookie) {
    io.on('connection', (socket) => {
      // h3 reads cookies from a request: wrap the handshake headers in one
      const headers = { cookie: socket.request.headers.cookie ?? '' }
      const req = new Request('http://localhost', { headers })
      const id = getCookie({ req }, cookie.name)
      if (id) socket.join(room(id))
    })
  }

  // Set websocket context
  nitro.hooks.hook('request', (event) => {
    let id = cookie ? getCookie(event, cookie.name) : event.req.headers.get('io') ?? undefined

    // First visit: a random, server-only id (not the socket id, so it cannot be guessed or spoofed)
    if (cookie && !id && isEvent(event)) {
      id = randomUUID()
      setCookie(event, cookie.name, id, { ...cookie, httpOnly: true })
    }
    const target = cookie && id ? room(id) : id
    const { method } = event.req

    const context = getEventContext(event)
    context.io = {
      server: io,
      to: (uid: string, ev: string, ...message: any[]) => {
        io?.to(uid)?.emit(ev, ...message, method)
        return true
      },
      self: (ev: string, ...message: any[]) => {
        if (!target) return false
        io?.to(target).emit(ev, ...message, method)
        return true
      },
      getId: () => target,
    }
  })

  // Close websocket on nitro closes
  nitro.hooks.hook('close', () => {
    io.close()
    instance = undefined
  })
})

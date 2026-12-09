import { describe, it, expect } from 'vitest'
import { $fetch, url } from '@nuxt/test-utils/e2e'
import { io } from 'socket.io-client'

const ping = (transports: string[]) => new Promise<string>((resolve, reject) => {
  // A browser sends the `io` cookie (set by the server on the first page) on the handshake and on requests
  const cookie = `io=${crypto.randomUUID()}`
  const socket = io(url('/'), { path: '/websocket', transports, extraHeaders: { cookie } })
  const timeout = setTimeout(() => reject(new Error('timeout')), 10000)

  socket.on('connect_error', reject)
  socket.on('pong', (message: string) => {
    clearTimeout(timeout)
    socket.disconnect()
    resolve(message)
  })
  socket.on('connect', () => {
    $fetch('/api/ping', { headers: { cookie } }).catch(reject)
  })
})

describe('Socket.io', () => {
  it('Renders the app', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain('basic')
  })

  it('Sets an httpOnly `io` cookie on the first visit', async () => {
    const response = await fetch(url('/'))
    expect(response.headers.get('set-cookie')).toMatch(/^io=[\w-]{36};.*HttpOnly/i)
  })

  const library = ['websocket', 'polling']

  it.each(library)('Emits from a server route over %s', async (transport) => {
    const promise = ping([transport])
    expect(await promise).toBe('Response from server')
  })

  it('Ignores a cookie holding another client\'s socket id', async () => {
    const socket = io(url('/'), { path: '/websocket', transports: ['websocket'], extraHeaders: { cookie: `io=${crypto.randomUUID()}` } })
    await new Promise(resolve => socket.on('connect', () => resolve(true)))

    let received = false
    socket.on('pong', () => received = true)
    await $fetch('/api/ping', { headers: { cookie: `io=${socket.id}` } })
    await new Promise(resolve => setTimeout(resolve, 500))

    socket.disconnect()
    expect(received).toBe(false)
  })
})

import { io } from 'socket.io-client'
import { defineNuxtPlugin, useRuntimeConfig } from 'nuxt/app'
import { configKey } from '../utils/constants'

import type { Socket } from 'socket.io-client'

type SocketIOPlugin = { socket: Socket }

const resolve = <T extends string>(value: T) => {
  const strict = <const U>(value: U) => value
  return strict(`${configKey}:${value}`)
}
export default defineNuxtPlugin<SocketIOPlugin>({
  name: 'nuxt-socket.io',
  parallel: true,
  async setup(nuxt) {
    const runtime = useRuntimeConfig()
    const options = { ...runtime.public[configKey] }
    await nuxt.hooks.callHook(resolve('config'), options)

    const socket = io({
      ...options,
      autoConnect: false,
      forceNew: import.meta.server,
    })

    nuxt.provide('io', socket)
    await nuxt.hooks.callHook(resolve('done'), socket, options)
  },
})

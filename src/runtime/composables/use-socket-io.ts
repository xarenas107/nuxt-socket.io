import { useNuxtApp } from '#app'
import type { Socket } from 'socket.io-client'

declare module 'nuxt/app' {
  interface NuxtApp {
    $io: Socket
  }
}

export const useSocketIO = () => {
  const nuxt = useNuxtApp()
  return nuxt.$io
}

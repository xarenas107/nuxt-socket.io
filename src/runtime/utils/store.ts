import { reactive, toRefs } from 'vue'
import { useSocketIO, useState } from '#imports'
import { configKey } from './constants'
import shared, { defaults } from './store.shared'

import type { Socket } from 'socket.io-client'

export const store = (socket?: Socket) => {
  const io = socket || useSocketIO()

  // One state per app: writes through the returned refs reach every consumer
  const state = useState(`${configKey}:store`, defaults)
  const store = shared(io, state.value)

  return reactive({
    ...toRefs(state.value),
    ...store.actions,
  })
}

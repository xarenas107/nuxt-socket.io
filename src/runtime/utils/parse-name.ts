import { getCurrentInstance } from '#imports'

const parse = (event: string) => {
  const instance = getCurrentInstance()
  const regex = /.*(?:components|pages)\/|\.vue$|\/index.vue$/g
  const raw = instance?.type?.__file?.replace(regex, '')

  if (raw) return raw?.replaceAll('/', ':')
  return instance?.uid?.toString() || event
}

export const getUid = (event: string, component?: string) => {
  return component || parse(event)
}

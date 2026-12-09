export default defineNitroPlugin((nitro) => {
  console.count('Server is running')

  nitro.hooks.hook('request', () => {
    console.count(`Request recieved on server`)
  })

  nitro.hooks.hook('io:server:config', () => {
    console.count('socket.io config ook is working')
  })

  nitro.hooks.hook('io:server:done', () => {
    console.count('socket.io done hook is working')
  })
})

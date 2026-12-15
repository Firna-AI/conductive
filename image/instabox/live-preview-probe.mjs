import { createHash } from 'node:crypto'
import { rename, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'

// A disposable preview target. It reports only cookie names, never values.
const directory = process.argv[2]
const cookieNames = (header) =>
  (header ?? '')
    .split(';')
    .map((pair) => pair.split('=', 1)[0].trim())
    .filter((name) => /^[A-Za-z0-9_.-]{1,64}$/.test(name))
    .slice(0, 10)
const host = (value) =>
  /^[A-Za-z0-9.:[\]-]{1,253}$/.test(value ?? '') ? value : null

function answer(request, response) {
  response.setHeader('Content-Type', 'application/json')
  response.end(
    JSON.stringify({
      marker: 'cnd-live-preview',
      host: host(request.headers.host),
      cookieNames: cookieNames(request.headers.cookie),
      authorization: request.headers.authorization !== undefined,
    }),
  )
}

function upgrade(request, socket, head) {
  const accept = createHash('sha1')
    .update(
      `${request.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`,
    )
    .digest('base64')
  socket.write(
    `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
  )
  let pending = head
  const consume = (chunk) => {
    pending = Buffer.concat([pending, chunk])
    while (pending.length >= 6) {
      const length = pending[1] & 127
      if (length > 125 || !(pending[1] & 128)) return socket.destroy()
      if (pending.length < length + 6) return
      const opcode = pending[0] & 15
      const payload = Buffer.from(pending.subarray(6, length + 6))
      for (let index = 0; index < length; index++)
        payload[index] ^= pending[2 + (index % 4)]
      pending = pending.subarray(length + 6)
      if (opcode === 8) return socket.end(Buffer.from([0x88, 0]))
      socket.write(
        Buffer.concat([Buffer.from([0x80 | opcode, length]), payload]),
      )
    }
  }
  socket.on('data', consume)
  socket.on('error', () => undefined)
  if (head.length) consume(Buffer.alloc(0))
}

const servers = []
for (const address of ['127.0.0.1', '::1', '0.0.0.0']) {
  const server = createServer(answer)
  server.on('upgrade', upgrade)
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(
      { host: address, port: 0, ipv6Only: address === '::1' },
      resolve,
    )
  })
  servers.push(server)
}
const ports = servers.map((server) => server.address().port)
const temporary = join(directory, 'ports.new')
await writeFile(
  temporary,
  JSON.stringify({ ipv4: ports[0], ipv6: ports[1], network: ports[2] }),
)
await rename(temporary, join(directory, 'ports.json'))
process.stdout.write('ready\n')

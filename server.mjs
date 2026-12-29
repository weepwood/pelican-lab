import http from 'node:http'
import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'
const port = Number(process.env.PORT || 43186),
  lan = process.argv.includes('--lan'),
  key = randomBytes(16).toString('hex'),
  clients = new Set()
const phone = readFileSync(new URL('web/remote.html', import.meta.url), 'utf8')
  .replace("'/drive?v='", "'/" + key + "/drive?v='")
  .replace('实车', '仿真')
  .replace('禁能停机', '停止仿真')
  .replace('仅限台架测试，不能替代物理急停。', '局域网仿真遥控，不连接实物。')
let telemetry = '0,0,0,0,0'
let computer = readFileSync(new URL('index.html', import.meta.url), 'utf8')
const links = Object.values(networkInterfaces())
  .flat()
  .filter(
    (n) =>
      n.family === 'IPv4' && !n.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
  )
  .map((n) => 'http://' + n.address + ':' + port + '/' + key + '/phone')
if (lan)
  computer = computer.replace(
    '<body>',
    '<body><script>window.phoneLinks=' + JSON.stringify(links) + ';<\/script>',
  )
http
  .createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost'),
      path = u.pathname
    const local =
      req.socket.remoteAddress === '127.0.0.1' &&
      ['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)
    res.setHeader('Cache-Control', 'no-store')
    const send = (x, typ = 'text/plain') => {
      res.setHeader('Content-Type', typ + ';charset=utf-8')
      res.end(x)
    }
    if (local && path === '/') return send(computer, 'text/html')
    if (lan && local && path === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      res.write(': ok\n\n')
      clients.add(res)
      req.on('close', () => clients.delete(res))
      return
    }
    if (lan && local && path === '/status' && req.method === 'POST' && req.headers['x-pb'] === '1') {
      telemetry = u.searchParams.get('v')?.slice(0, 80) || telemetry
      return send('ok')
    }
    if (lan && path === '/' + key + '/phone') return send(phone, 'text/html')
    if (lan && path === '/' + key + '/drive' && req.method === 'POST' && req.headers['x-pb'] === '1') {
      let v = Number(u.searchParams.get('v')),
        d = Number(u.searchParams.get('d'))
      if (Number.isFinite(v) && Number.isFinite(d) && Math.abs(v) <= 200 && Math.abs(d) <= 10)
        for (let c of clients)
          c.write('data: ' + JSON.stringify({ v, d, stop: u.searchParams.has('stop') }) + '\n\n')
      return send(clients.size ? telemetry : '0,9,0,0,0')
    }
    res.writeHead(404)
    res.end()
  })
  .listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    console.log('Pelican Lab: http://127.0.0.1:' + port + '/')
    if (lan) console.log('Phone:', links)
  })

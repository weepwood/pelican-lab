import assert from 'node:assert/strict'
import { init, step, defaults as P, stats, row } from './src/sim.js'
import { createBike } from './src/model.js'
import * as T from 'three'
for (let [name, speed, steer, on, push, fall] of [
  ['park', 0, 0, true, 0, false],
  ['reverse', -0.24, 0, true, 0, false],
  ['right', 0.3, 16, true, 0, false],
  ['left', 0.24, -12, true, 0, false],
  ['push', 0.24, 0, true, 0.1, false],
  ['no balance', 0, 0, false, 0.1, true],
]) {
  let s = init(),
    data = []
  for (let i = 0; i < 30000 && !s.fall; i++) {
    if (i == 500) s.push = push
    step(s, P, { speed, steer, on })
    if (i % 5 == 0) data.push(row(s))
  }
  let q = stats(data, P)
  console.log(name, s.t, q.max(1), q.max(3), s.fall)
  assert.equal(!!s.fall, fall)
  if (!fall) {
    assert(Math.abs(s.v - speed) < 0.001)
    assert.equal(Math.sign(s.yaw), Math.sign(steer))
    assert(q.max(1) < 6)
    assert(data.every((r) => r.every(Number.isFinite)))
  }
}
const model = createBike(new T.Scene(), P)
model.pose(init(), 0, false)
for (let [name, buf] of Object.entries(model.files())) {
  let v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength),
    n = v.getUint32(80, true)
  assert.equal(buf.length, 84 + 50 * n)
  assert(n > 10)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 12; j++) assert(Number.isFinite(v.getFloat32(84 + 50 * i + 4 * j, true)))
  console.log(name, n)
}
model.dispose()
import { preset, firmwareHeader } from './src/profile.js'
import {
  batch,
  search,
  encode,
  decode,
  tape,
  capture,
  finish,
  validate,
  applyEvent,
} from './src/experiment.js'
import fs from 'node:fs'
assert.equal(fs.readFileSync('firmware/src/profile.h', 'utf8').replaceAll('\r\n', '\n'), firmwareHeader())
const rig = preset('bench')
assert.equal(batch(rig).length, 7)
assert(search(rig).every((t) => t.fails > 0))
assert(search({ ...rig, pulse: 0.04 }).some((t) => !t.fails))
let t = tape(),
  s = init(),
  p = { ...P, random: 0.7 },
  c = { speed: 0.14, steer: 2, on: true }
for (let i = 0; i < 1800; i++) {
  if (i === 350) s.push = -0.04
  if (i === 600) c.steer = -6
  if (i === 900) p.wind = 0.5
  capture(t, s, p, c, 1)
  step(s, p, c)
  finish(t, s)
}
validate(t)
let a = init(),
  pc = {},
  cc = {},
  j = 0
for (let i = 0; i < t.ticks; i++) {
  if (t.events[j]?.at === i) applyEvent(a, pc, cc, t.events[j++])
  step(a, pc, cc)
}
assert.deepEqual(a, s)
const log = decode(
  '#PB01,firmware,bench,25,800,command,ms-to-s,1.1\ntime_s,theta_deg,gyro_dps,wheel_rpm,torque_mNm,speed_mps\n1,0,0,750,25,0\n2,0,0,750,25,0',
)
assert.equal(stats(log.data, log.meta).clip, 100)
assert.equal(decode(encode(log.data, p, log.meta)).data[0][9], null)
console.log('Profiles, seven scenarios, 175 trials, replay, CSV checks passed')

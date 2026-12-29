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

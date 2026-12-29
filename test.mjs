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

import { layout, inspect, bom } from './src/engineering.js'
import { stepSolid } from './src/step.js'
import { compareLogs } from './src/experiment.js'
import { bench, units } from './src/profile.js'
assert.deepEqual(Object.keys(units), Object.keys(bench))
assert.equal(stats(log.data, P).clip, 0)
assert.match(stats(log.data, log.meta).tips.join(''), /接近上限/)
const aligned = compareLogs(log.data, log.data)
assert.equal(aligned.angleRMSE, 0)
assert.equal(aligned.logSettled, null)
assert.equal(aligned.simulatedPeak, 750)
assert.throws(() => compareLogs(log.data, log.data, 3))
const pair = [
  [0, 1, 0, 3],
  [0.5, 2, 0, 4],
  [1, 3, 0, 5],
]
assert.equal(compareLogs(pair, [pair[0], pair[2]]).angleRMSE, 0)
for (const mode of ['demo', 'bench']) {
  const results = batch(preset(mode))
  for (const r of results.slice(1, 3)) {
    assert.equal(!!r.trip, mode === 'bench')
    assert.equal(r.marginRPM, preset(mode).rpmMax - r.peak)
  }
}
assert(inspect(P).every((r) => r.gap > 0))
assert(inspect({ ...P, boardInside: 1 }).some((r) => r.label.includes('板卡远角') && r.gap < 0))
assert(inspect({ ...P, shellDia: 54 }).some((r) => r.label.includes('飞轮') && r.gap < 0))
assert(inspect({ ...P, packShift: 8 }).some((r) => r.gap === 0))
assert(layout({ ...P, wall: 3 }).mass > layout(P).mass)
assert(layout({ ...P, packMass: 120 }).front < layout(P).front)
assert.equal(bom(P).split('\n').length, 18)
assert.throws(() => validate({ ...t, events: [{ ...t.events[0], p: { ...p, wall: 9 } }] }))
for (const config of [
  P,
  { ...P, shellDia: 54, shellLength: 80, wall: 3.2, r: 12, a: 57, b: 54 },
  { ...P, shellDia: 90, shellLength: 120, wall: 1.2, r: 20, a: 70, b: 68 },
]) {
  const bike = createBike(new T.Scene(), config)
  assert.deepEqual(new Set(bike.owners.values()), new Set(Object.keys(layout(P).items)))
  const files = bike.files()
  for (const key of ['shell_front', 'shell_rear', 'drive_jig', 'crank_1', 'thigh_1', 'shin_1']) {
    const solid = stepSolid(key, files[key + '.stl'])
    assert(solid.includes('MANIFOLD_SOLID_BREP'))
    assert(!/NaN|Infinity|undefined/.test(solid))
  }
  bike.dispose()
}
console.log(
  'Validated paired logs, assembly clearances, mass distribution, raycast ids and closed STEP edges',
)

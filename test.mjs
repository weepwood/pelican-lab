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
  for (const key of solidParts) {
    const solid = stepSolid(key, files[key + '.stl'])
    assert(solid.includes('MANIFOLD_SOLID_BREP'))
    assert(!/NaN|Infinity|undefined/.test(solid))
  }
  bike.dispose()
}
console.log(
  'Validated paired logs, assembly clearances, mass distribution, raycast ids and closed STEP edges',
)

import { gearProfile } from './src/model.js'
import { angles, linkage, shafts, solidParts, footGap } from './src/transmission.js'
// Every pair of external gears: check pitch centres, tooth phase and actual
// polygon crossings over one full mesh cycle (not just bounding circles).
const contours = shafts.map((o) => gearProfile(o.n).getPoints())
function edgeList(i, spin, other) {
  const g = shafts[i],
    t = angles(spin)[i],
    c = Math.cos(t),
    s = Math.sin(t)
  const pts = contours[i].map(({ x, y }) => [g.x + c * x - s * y, g.y + s * x + c * y])
  const edges = []
  for (let j = 1; j < pts.length; j++) {
    const [x, y] = pts[j]
    if (Math.hypot(x - other.x, y - other.y) < other.n / 2 + 4) edges.push([pts[j - 1], pts[j]])
  }
  return edges
}
const cross = ([x, y], [u, v], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x)
for (let i = 1; i < shafts.length; i++) {
  const a = shafts[i - 1],
    b = shafts[i]
  assert.equal(Math.hypot(a.x - b.x, a.y - b.y), (a.n + b.n) / 2)
  for (let k = 0; k < 120; k++) {
    const spin = (k * Math.PI * 2) / 40 / 120
    const aa = edgeList(i - 1, spin, b),
      bb = edgeList(i, spin, a)
    for (const [u, v] of aa)
      for (const [w, z] of bb) {
        if (cross(u, v, w) * cross(u, v, z) < 0 && cross(w, z, u) * cross(w, z, v) < 0)
          assert.fail('Gear tooth collision ' + i + ' at step ' + k)
      }
  }
}
for (let i = 0; i < 360; i++) {
  const ph = (i * Math.PI) / 180
  const [pinion, rear, idler, crank] = angles(ph)
  assert(Math.abs(pinion - angles(0)[0] + rear * 2) < 1e-10)
  assert(Math.abs(idler * 30 + rear * 40 - Math.PI) < 1e-10)
  assert(Math.abs(rear - crank) < 1e-10)
  for (const phase of [crank, crank + Math.PI]) {
    const { x, y, u, v } = linkage(P, phase)
    assert(Math.abs(Math.hypot(u, v) - P.a) < 1e-7)
    assert(Math.abs(Math.hypot(u - x, v - y) - P.b) < 1e-7)
  }
}
function roll(config, cmd, n = 1500, s = init(config)) {
  for (let i = 0; i < n; i++) {
    step(s, config, { speed: 0.24, steer: 0, on: true, ...cmd })
    assert(!s.fall, s.fall)
    assert(Math.abs(s.force) <= s.load * config.grip + 1e-8)
  }
  return s
}
assert(footGap(P, Math.PI / 2, P.tiltRad) > 0)
assert(footGap({ ...P, r: 20, radius: 44 }, Math.PI / 2, P.tiltRad) < 0)
const rolling = roll(P, {})
assert(Math.abs(rolling.v - 0.24) < 0.001)
assert(Math.abs(rolling.spin * 0.05 - rolling.x) < 1e-9)
const coast = roll({ ...P, driveOn: 0 }, {}, 150, structuredClone(rolling))
assert(coast.v > 0 && coast.v < rolling.v && coast.driveA === 0 && coast.driveWatts === 0)
const halt = roll({ ...P, driveOn: 0 }, {}, 1500, coast)
assert(Math.abs(halt.v) < 1e-9)
assert.equal(roll({ ...P, driveOn: 0 }, {}).v, 0)
assert.equal(roll({ ...P, driveV: 0 }, {}).v, 0)
const ice = roll({ ...P, grip: 0 }, {})
assert(ice.v === 0 && ice.axle > 3 && ice.frontSpin === 0 && ice.force === 0)
const reverse = roll(P, { speed: -0.24 }, 2200, structuredClone(rolling))
assert(reverse.v < -0.23 && reverse.axle < 0)
const arc = roll(P, { steer: 16 })
assert(arc.yaw > 0 && arc.frontSpin > arc.spin && arc.z > 0)
assert(roll({ ...P, driveV: 1 }, { speed: 0.5 }).v < 0.16)
console.log('Passed 360 gear mesh samples, full crank travel, power cut, slip, voltage limit and reversal')

const stoppedSearch = search({ ...P, driveOn: 0 })
assert(stoppedSearch.every((t) => t.fails > 0))
const design = layout(P)
assert.equal(P.mass, Math.round(design.mass))
assert.equal(P.h, +design.center[1].toFixed(1))
assert.equal(P.lateral, +design.center[2].toFixed(2))
assert.equal(P.frontShare, +(design.front / 100).toFixed(4))

import { catalog, inventoryCSV, sources } from './src/catalog.js'
import { chapters } from './src/chapters.js'
import { netlist } from './src/guide.js'

const inventory = catalog(P),
  steps = Object.values(chapters(P)).flat()
const ids = new Set(inventory.map((o) => o.id))
assert.equal(ids.size, inventory.length)
assert.equal(inventory.filter((o) => !o.parent).length, 63)
assert.deepEqual(new Set(steps.flatMap((s) => s.parts)), ids)
for (const s of steps) {
  assert(s.actions.length && s.verify)
  if (s.file) assert(fs.existsSync(s.file))
}
for (const o of inventory) {
  assert(!o.parent || ids.has(o.parent), o.id)
  assert(!o.ref || sources[o.ref], o.id)
  assert(!o.model || design.items[o.model], o.id)
  assert(o.size && o.qty && o.role && o.check && !JSON.stringify(o).match(/undefined|NaN/), o.id)
}
const partModel = createBike(new T.Scene(), P)
const meshes = partModel.partFiles()
assert.deepEqual(
  inventory
    .filter((o) => o.file)
    .map((o) => o.file)
    .sort(),
  Object.keys(meshes).sort(),
)
assert.deepEqual(
  inventory
    .filter((o) => o.formats.includes('STEP'))
    .map((o) => o.file)
    .sort(),
  [...solidParts].sort(),
)
for (const buffer of Object.values(meshes)) assert(buffer.byteLength > 84)
partModel.dispose()
const catalogText = inventoryCSV(inventory, (name) => meshes[name])
assert(catalogText.includes('94 × 24 × 4 mm'))
assert(catalogText.includes('12.8 × 12.8 × 4.1 mm'))
assert.equal(catalogText.charCodeAt(0), 0xfeff)
assert.equal(catalogText.split('\r\n').length, inventory.length + 1)
assert(
  catalog({ ...P, radius: 50 })
    .find((o) => o.id === 'tire')
    .size.includes('100'),
)
const pinData = fs.readFileSync('hardware/header.csv', 'utf8')
const pads = pinData
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((s) => s.split(','))
for (let i = 0; i < 22; i++) {
  const a = pads[i],
    b = pads[i + 22]
  assert.equal(a[0], 'J1')
  assert.equal(b[0], 'J2')
  assert.equal(a[4], b[4])
  assert(Math.abs(+b[3] - a[3] - 22.86) < 1e-6)
  assert(Math.abs(+a[4] - 4 - i * 2.54) < 1e-6)
}
const peripherals = netlist(pinData).filter((o) => o.id !== 'J1' && o.id !== 'J2')
assert.equal(peripherals.length, 24)
const firmwareSource = fs.readFileSync('firmware/src/main.cpp', 'utf8')
const mappedNames = {
  EN_FOC: 'EN',
  STEER: 'SERVO',
  CS_IMU: 'IMU',
  CS_MAG: 'MAG',
  nSLEEP: 'SLEEP_PIN',
  nFAULT: 'FAULT_IN',
}
for (const pad of peripherals) {
  assert.match(pad.board, /^J[13]-\d+$/)
  if (['3V3', 'GND'].includes(pad.signal)) continue
  assert(Number.isInteger(pad.gpio))
  if (['SCK', 'MISO', 'MOSI', 'IA', 'IB'].includes(pad.signal)) continue
  assert(
    new RegExp('\\b' + (mappedNames[pad.signal] || pad.signal) + '=' + pad.gpio + '\\b').test(firmwareSource),
    pad.signal,
  )
}
const pinsFor = (names) => names.map((name) => peripherals.find((o) => o.signal === name).gpio).join(',')
assert(firmwareSource.includes('SPI.begin(' + pinsFor(['SCK', 'MISO', 'MOSI']) + ')'))
assert(firmwareSource.includes('InlineCurrentSense current(0.01f,20.f,' + pinsFor(['IA', 'IB']) + ')'))
console.log(
  'Verified guide references, individual downloads, inventory CSV, PCB dimensions and firmware pins',
)

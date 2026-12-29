import { init, rad, step, header } from './sim.js'
import { preset } from './profile.js'
// Record inputs at the numerical step where they become effective, independent of render timing.
export function tape() {
  return { format: 'PB01/1', version: '1.3', initial: 'trim+0.78deg', dt: 0.002, events: [], ticks: 0 }
}
export function capture(t, s, p, c, rate) {
  const prev = t.events.at(-1)
  const changed = (a, b) => !a || Object.keys(b).some((k) => a[k] !== b[k])
  if (!prev || changed(prev.p, p) || changed(prev.c, c) || s.push !== t.lastPush || rate !== prev.rate)
    t.events.push({ at: s.ticks, p: { ...p }, c: { ...c }, push: s.push, rate })
}
export function finish(t, s) {
  t.ticks = s.ticks
  t.lastPush = s.push
  t.reason = s.fall
}
export function validate(t) {
  if (
    t?.format !== 'PB01/1' ||
    (t.initial !== undefined && !['trim+0.78deg', 'upright-0.78deg'].includes(t.initial)) ||
    t.dt !== 0.002 ||
    !Number.isInteger(t.ticks) ||
    t.ticks < 1 ||
    t.ticks > 1800000 ||
    !Array.isArray(t.events) ||
    !t.events.length ||
    t.events[0].at !== 0
  )
    throw Error('实验格式不匹配或超出 60 分钟')
  let last = -1
  const safe = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
  for (const e of t.events) {
    if (
      !Number.isInteger(e.at) ||
      e.at <= last ||
      e.at >= t.ticks ||
      ![0.25, 0.5, 1, 2].includes(e.rate) ||
      !safe(e.push, -10, 10) ||
      !safe(e.c.speed, -0.5, 0.5) ||
      !safe(e.c.steer, -25, 25) ||
      typeof e.c.on !== 'boolean' ||
      !['demo', 'bench'].includes(e.p.kind)
    )
      throw Error('无效事件')
    last = e.at
    const p = preset(e.p.kind)
    for (const k of Object.keys(p)) {
      if (k === 'kind' || e.p[k] === undefined) continue
      if (!safe(e.p[k], k === 'lateral' ? -15 : 0, 1e6)) throw Error('参数超出范围')
      p[k] = e.p[k]
    }
    for (const [k, [lo, hi]] of Object.entries({
      lateral: [-15, 15],
      driveOn: [0, 1],
      driveV: [0, 6],
      rolling: [0, 0.1],
      grip: [0, 1.2],
      frontShare: [0.01, 0.99],
      shellLength: [80, 120],
      shellDia: [54, 90],
      wall: [1.2, 3.2],
      packMass: [30, 130],
      packShift: [0, 8],
      boardInside: [0, 1],
      mass: [150, 1600],
      h: [35, 260],
      J: [1, 12],
      R: [0.1, 30],
      radius: [44, 55],
      base: [170, 215],
      r: [12, 20],
      a: [57, 70],
      b: [54, 68],
      Kt: [0.001, 1],
      bus: [6, 16],
      Ke: [0, 0.3],
      internal: [0, 3],
      maxSpeed: [0, 0.5],
      maxSteer: [0, 25],
      lag: [0, 40],
      kp: [0, 6],
      kd: [0, 0.6],
      kw: [0, 0.6],
      limit: [1, 100],
      rpmMax: [100, 5000],
    }))
      if (!safe(p[k], lo, hi)) throw Error('无效参数 ' + k)
    if (![0, 1].includes(p.driveOn)) throw Error('驱动状态无效')
    if (![0, 1].includes(p.boardInside)) throw Error('板卡位置无效')
    if (p.kind === 'bench' && (p.limit > 25 || p.rpmMax > 800)) throw Error('超过台架限制')
    e.p = p
    e.c = { speed: e.c.speed, steer: e.c.steer, on: e.c.on }
  }
  return t
}
export function applyEvent(s, p, c, e) {
  Object.assign(p, e.p)
  Object.assign(c, e.c)
  s.push = e.push
}
export function runCase(p, scenario) {
  const s = init(p),
    c = { speed: scenario.v, steer: scenario.steer, on: true }
  let square = 0,
    last = 0,
    sat = 0,
    peak = 0,
    roll = 0
  for (let i = 0; i < 2000; i++) {
    if (i === 500) s.push = scenario.push
    step(s, p, c)
    let err = Math.abs((s.tilt - s.ref) / rad)
    square += err ** 2
    if (i >= 500 && err > 0.2) last = s.t - 1
    sat += s.limited
    peak = Math.max(peak, (Math.abs(s.omega) * 30) / Math.PI)
    roll = Math.max(roll, Math.abs(s.tilt / rad))
    if (s.fall) break
  }
  return {
    ...scenario,
    time: s.t,
    trip: s.fall,
    endSpeed: s.v,
    tracking: Math.abs(s.v - scenario.v) <= 0.025 && Math.abs(s.steer / rad - scenario.steer) <= 1.5,
    peak,
    marginRPM: p.rpmMax - peak,
    roll,
    rms: Math.sqrt(square / s.ticks),
    recovery: last,
    clip: (100 * sat) / s.ticks,
  }
}
export function cases(p) {
  const v = Math.min(0.24, p.maxSpeed),
    u = p.pulse
  return [
    { name: '静止', v: 0, steer: 0, push: 0 },
    { name: '右推', v, steer: 0, push: u },
    { name: '左推', v, steer: 0, push: -u },
    { name: '倒车', v: -0.12, steer: 0, push: u * 0.5 },
    { name: '左转', v: 0.14, steer: -8, push: 0 },
    { name: '右转', v: 0.14, steer: 8, push: 0 },
    { name: '随机扰动', v: 0.12, steer: 0, push: 0, random: Math.max(1, p.random), seed: p.seed + 17 },
  ]
}
export function batch(p) {
  return cases(p).map((c) => runCase(c.random ? { ...p, random: c.random, seed: c.seed } : p, c))
}
export function search(p) {
  let trials = []
  for (let kp of [2, 2.8, 3.2, 4, 5])
    for (let kd of [0.16, 0.22, 0.26, 0.32, 0.4]) {
      const results = batch({ ...p, kp, kd })
      const fails = results.filter((r) => r.trip || !r.tracking || r.recovery >= 2.8).length
      const score = results.reduce((a, r) => a + r.rms + 0.1 * r.recovery + 0.02 * r.clip, 0) / results.length
      trials.push({ kp, kd, fails, score, results, peak: Math.max(...results.map((r) => r.peak)) })
    }
  return trials.sort((a, b) => a.fails - b.fails || a.score - b.score)
}
export function encode(data, p, meta) {
  let m = meta || {
    source: 'sim',
    kind: p.kind,
    limit: p.limit,
    rpmMax: p.rpmMax,
    signal: 'estimated',
    version: '1.3',
  }
  return [
    '#PB01,' + [m.source, m.kind, m.limit, m.rpmMax, m.signal, 's', m.version].join(','),
    header,
    ...data.map((a) => a.map((x) => (x == null ? '' : x.toFixed(6))).join(',')),
  ].join('\n')
}
export function decode(text, legacy) {
  const lines = text
    .trim()
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
  let meta
  if (lines[0].startsWith('#PB01,')) {
    const [, source, kind, limit, rpm, signal, time, version] = lines.shift().split(',')
    if (
      !['firmware', 'sim', 'legacy'].includes(source) ||
      !['demo', 'bench'].includes(kind) ||
      !(+limit > 0 && +limit <= 500 && +rpm > 0 && +rpm <= 100000) ||
      !['command', 'estimated', 'measured', 'unknown'].includes(signal) ||
      !['s', 'ms-to-s'].includes(time) ||
      !/^\d+(\.\d+)*$/.test(version)
    )
      throw Error('无效元数据')
    meta = { source, kind, limit: +limit, rpmMax: +rpm, signal, version }
  } else {
    if (!legacy) throw Error('缺少元数据，请先指定旧日志的限制配置')
    const p = preset(legacy)
    meta = {
      source: 'legacy',
      kind: legacy,
      limit: p.limit,
      rpmMax: p.rpmMax,
      signal: 'unknown',
      version: '1.0',
    }
  }
  const keys = lines.shift().split(','),
    idx = header.split(',').map((k) => keys.indexOf(k))
  if (idx.slice(0, 6).includes(-1) || lines.length < 2 || lines.length > 50000)
    throw Error('CSV 表头不符或记录数超出 2～50000')
  let prev = -Infinity
  const data = lines.map((l) => {
    const v = l.split(','),
      a = idx.map((i) => (i < 0 || !v[i]?.trim() ? null : Number(v[i])))
    if (
      a.some((x, i) => (x === null ? i < 6 : !Number.isFinite(x))) ||
      a[0] <= prev ||
      ![null, 0, 1].includes(a[16]) ||
      (a[17] != null && a[17] <= 0) ||
      (a[18] != null && a[18] <= 0)
    )
      throw Error('请检查时间顺序和数值')
    prev = a[0]
    return a
  })
  return { data, meta }
}

// Align the first available samples, interpolate on the simulator clock and
// measure only the overlapping interval. No extrapolation or inferred commands.
export function compareLogs(sim, log, offset = 0) {
  if (sim.length < 2 || log.length < 2) throw Error('需要至少两行数据')
  const actual = [],
    reference = []
  let j = 1
  for (const r of sim) {
    const t = r[0] - sim[0][0],
      target = t + log[0][0] + offset
    if (target < log[0][0]) continue
    while (j < log.length && log[j][0] < target) j++
    if (j >= log.length) break
    const a = log[j - 1],
      b = log[j],
      f = (target - a[0]) / (b[0] - a[0])
    actual.push(a.map((v, k) => (!k ? t : v == null || b[k] == null ? null : v + (b[k] - v) * f)))
    reference.push([t, ...r.slice(1)])
  }
  if (actual.length < 2) throw Error('重叠数据不足，请调整对齐偏移或延长仿真')
  const recovery = (rows) => {
    if (rows.some((r) => r[7] == null)) return null
    const last = rows.findLastIndex((r) => Math.abs(r[1] - r[7]) > 0.2)
    return last === rows.length - 1 ? null : rows[last + 1][0]
  }
  const peak = (rows) => rows.reduce((v, r) => Math.max(v, Math.abs(r[3])), 0)
  return {
    actual,
    reference,
    angleRMSE: Math.sqrt(actual.reduce((v, r, i) => v + (r[1] - reference[i][1]) ** 2, 0) / actual.length),
    simulatedPeak: peak(reference),
    loggedPeak: peak(actual),
    simSettled: recovery(reference),
    logSettled: recovery(actual),
  }
}

import { advance, ratio, footGap } from './transmission.js'
import { preset, limits } from './profile.js'
export const defaults = preset('demo')
export const rad = Math.PI / 180,
  clamp = (x, b) => Math.max(-b, Math.min(b, x))
export const init = (p = defaults) => ({
  t: 0,
  tilt: 0.78 * rad - Math.atan2(p.lateral, p.h),
  rate: 0,
  omega: 0,
  flyAngle: 0,
  v: 0,
  steer: 0,
  spin: 0,
  frontSpin: 0,
  axle: 0,
  duty: 0,
  want: 0,
  integral: 0,
  driveA: 0,
  motorNm: 0,
  axleNm: 0,
  driveWatts: 0,
  slip: 0,
  force: 0,
  accel: 0,
  load: 0,
  torque: 0,
  x: 0,
  z: 0,
  dist: 0,
  yaw: 0,
  push: 0,
  fall: '',
  ticks: 0,
  ref: -Math.atan2(p.lateral, p.h),
  history: [],
  volts: p.bus,
  current: 0,
  emf: 0,
  cmd: 0,
  limited: 0,
  rng: 0,
  derate: false,
})
export const header =
  'time_s,theta_deg,gyro_dps,wheel_rpm,torque_mNm,speed_mps,steer_deg,ref_deg,x_m,z_m,heading_deg,dist_m,bus_V,emf_V,current_A,torque_cmd_mNm,limited,limit_mNm,limit_rpm,rear_rpm,gearbox_rpm,drive_A,drive_W,axle_mNm,traction_N,slip_mps,rear_load_N,pwm'
function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0
  return (s.rng / 4294967296) * 2 - 1
}
export function step(s, p, c) {
  const q = limits(p),
    dt = 0.002,
    m = p.mass * 0.001,
    h = Math.hypot(p.h, p.lateral) * 0.001,
    trim = Math.atan2(p.lateral, p.h),
    J = p.J * 1e-5,
    I = m * h * h + 0.0011
  if (!s.ticks) s.rng = p.seed >>> 0
  s.ticks++
  s.t = s.ticks * dt
  s.derate = (Math.abs(s.omega) * 30) / Math.PI >= q.rpmMax * q.soft
  const ay = advance(s, p, c, q, dt)
  const ref = Math.atan2(ay, 9.81) - trim
  // Reproducible, bounded error in the estimated roll and angular velocity.
  const noise = p.noise * rad
  s.history.push([s.tilt + noise * random(s), s.rate + noise * random(s) * 8])
  if (s.history.length > 21) s.history.shift()
  const [tilt, rate] = s.history[Math.max(0, s.history.length - 1 - Math.round(p.lag / 2))]
  const impulse = random(s)
  if (p.random && s.ticks % 750 === 0) s.push += impulse * p.random * 0.04
  const demand = c.on ? p.kp * (tilt - ref) + p.kd * rate + p.kw * 0.001 * s.omega : 0
  s.cmd = clamp(demand, q.limit * 0.001)
  // Signed quasi-static q-axis model. No regenerative increase in pack voltage is credited.
  s.emf = p.Ke * s.omega
  const aux = 0.16 + s.driveWatts / Math.max(1, s.volts) + 0.04 * Math.abs(s.steer)
  s.volts = Math.max(0, p.bus - p.internal * (aux + Math.abs(s.current)))
  const vMax = Math.min(q.voltageLimit, s.volts)
  const vQ = clamp((s.cmd / q.Kt) * p.R + s.emf, vMax)
  const target = c.on ? clamp((vQ - s.emf) / p.R, (q.limit * 0.001) / q.Kt) : 0
  s.limited = Number(Math.abs(demand) > q.limit * 0.001 || Math.abs(target * q.Kt - s.cmd) > 1e-7)
  s.current += 0.42 * (target - s.current)
  s.torque = q.Kt * s.current
  const tr = s.torque - s.omega * 0.000002
  const disturb =
    p.wind * (0.0013 * Math.sin(5 * s.t) + 0.0008 * Math.sin(12 * s.t) + 0.0014 * Math.sin(s.spin * 2)) +
    s.push
  s.push *= 0.937
  const acc =
    (m * h * (9.81 * Math.sin(s.tilt + trim) - ay * Math.cos(s.tilt + trim)) -
      tr -
      0.007 * s.rate +
      disturb) /
    I
  s.rate += acc * dt
  s.tilt += s.rate * dt
  s.omega += (tr / J - acc) * dt
  s.flyAngle += s.omega * dt
  s.ref = ref
  if ((Math.abs(s.omega) * 30) / Math.PI >= q.rpmMax) s.fall = '动量轮超速保护'
  if (footGap(p, s.spin, s.tilt) <= 0) s.fall = '踏板触地，已停机'
  if (Math.abs(s.tilt) > q.tiltRad) s.fall = '车身失衡，已停机'
}
export const row = (s, p = defaults) => [
  s.t,
  s.tilt / rad,
  s.rate / rad,
  (s.omega * 30) / Math.PI,
  s.torque * 1000,
  s.v,
  s.steer / rad,
  s.ref / rad,
  s.x,
  s.z,
  s.yaw / rad,
  s.dist,
  s.volts,
  s.emf,
  s.current,
  s.cmd * 1000,
  s.limited,
  p.limit,
  p.rpmMax,
  (s.axle * 30) / Math.PI,
  (ratio * s.axle * 30) / Math.PI,
  s.driveA,
  s.driveWatts,
  s.axleNm * 1000,
  s.force,
  s.slip,
  s.load,
  s.duty,
]
export function stats(rows, p) {
  const max = (k) => rows.reduce((m, r) => Math.max(m, Math.abs(r[k])), 0)
  const rms = Math.sqrt(rows.reduce((v, r) => v + r[1] ** 2, 0) / rows.length)
  let clip =
    (100 * rows.filter((r) => r[16] ?? Math.abs(r[4]) >= 0.98 * (r[17] ?? p.limit)).length) / rows.length
  const tips = []
  if (rows.some((r) => Math.abs(r[3]) >= (r[18] ?? p.rpmMax) * 0.8))
    tips.push('飞轮接近上限，检查配重、零点与卸载反馈。')
  if (clip > 2) tips.push('出现输出限幅，检查电压余量、重心和可用力矩。')
  if (max(1) > 8) tips.push('倾角偏大，核对反馈方向与初始姿态。')
  if (max(2) > 20 && clip < 2) tips.push('角速度较高，可比较不同阻尼和传感器延迟。')
  if (!tips.length) tips.push('当前窗口内未见明显限幅或超速。')
  return { max, rms, clip, tips }
}

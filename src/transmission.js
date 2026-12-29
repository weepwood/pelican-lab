// mm, shaft centres relative to rear axle. +Z is the visible side.
// One constrained degree of freedom: positive spin rolls the rear wheel forward.
const pi = Math.PI
export const shafts = [
  { name: '电机小齿轮', x: -24, y: 18, n: 20, bore: 1.55 },
  { name: '后轮驱动齿轮', x: 0, y: 0, n: 40, bore: 2.05 },
  { name: '惰轮', x: 35, y: 0, n: 30, bore: 2.1 },
  { name: '曲柄齿轮', x: 70, y: 0, n: 40, bore: 2.05 },
]
export const ratio = shafts[1].n / shafts[0].n
export const gearZ = 19
export const solidParts = [
  'shell_front',
  'shell_rear',
  'drive_jig',
  'crank_1',
  'crank_-1',
  'thigh_1',
  'shin_1',
  'gear_0',
  'gear_1',
  'gear_2',
  'gear_3',
  'motor_mount',
  'stay_left',
  'stay_drive',
  'steering_link',
]
export function footGap(p, spin, tilt) {
  // Includes the pedal block and the outer end of each spindle.
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const height = 4.8 * (1 - c) + p.radius * c
  const low = Math.abs(p.r * Math.sin(spin) * c + 35 * s)
  return height - low - Math.max(4.5 * c + 6 * Math.abs(s), 1.55 * c + 11 * Math.abs(s))
}
const alpha = Math.atan2(shafts[0].y, shafts[0].x)
// Tooth centre meets a gap at the pitch point on every external mesh.
export function angles(spin) {
  return [
    (1 + ratio) * alpha - pi / shafts[0].n + ratio * spin,
    -spin,
    (pi + shafts[1].n * spin) / shafts[2].n,
    (-spin * shafts[1].n) / shafts[3].n,
  ]
}
export function linkage(p, phase) {
  const x = 22 + p.r * Math.cos(phase),
    y = -86 + p.r * Math.sin(phase)
  const d = Math.hypot(x, y)
  const a =
    Math.atan2(y, x) + Math.acos(Math.max(-1, Math.min(1, (p.a ** 2 + d ** 2 - p.b ** 2) / (2 * p.a * d))))
  const u = p.a * Math.cos(a),
    v = p.a * Math.sin(a)
  return { x, y, u, v, a, b: Math.atan2(y - v, x - u) }
}
// Rear contact impulse solves no-slip unless the required force exceeds
// available friction. After saturation the axle retains its own momentum.
const clamp = (x, b) => Math.max(-b, Math.min(b, x))
export function advance(s, p, c, q, dt) {
  const r = p.radius * 0.001,
    m = p.mass * 0.001,
    L = p.base * 0.001,
    g = 9.81
  const speed = s.derate ? 0 : clamp(c.speed, q.maxSpeed)
  const steer = s.derate ? 0 : (clamp(c.steer, q.maxSteer) * pi) / 180
  s.steer += clamp(steer - s.steer, ((q.steerRate * pi) / 180) * dt)
  const bench = p.kind === 'bench'
  const rail = Math.min(p.driveV, Math.max(0, s.volts - 0.6))
  const limit = bench ? 600 / 1023 : 1
  // DC gearmotor equivalent at the gearbox output, before the exposed 2:1 stage.
  const ke = 0.16,
    kt = 0.116,
    resistance = 11
  const enabled = p.driveOn === 1
  if (!enabled) {
    s.duty = 0
    s.integral = 0
    s.want = 0
  } else if (!bench || s.ticks % 10 === 1) {
    const period = bench ? 0.02 : dt
    s.want += clamp(speed - s.want, q.accel * period)
    const err = s.want - s.axle * r
    const ff = bench ? 0 : (ke * ratio * s.want) / r / Math.max(rail, 0.1)
    const gain = bench ? 2 : 6
    const next = clamp(s.integral + err * gain * period, bench ? 0.35 : 0.8)
    const demand = ff + err * 2.4 + next
    if (Math.abs(demand) <= limit || demand * err < 0) s.integral = next
    s.duty = clamp(demand, limit)
    if (bench && Math.abs(s.want) < 0.005) {
      s.integral = 0
      s.duty = 0
    }
  }
  const voltage = rail * s.duty
  const closed = enabled && rail > 0 && (!bench || s.duty !== 0)
  const current = closed ? clamp((voltage - ke * ratio * s.axle) / resistance, 0.48) : 0
  s.driveA = current
  s.motorNm = current * kt
  s.driveWatts = Math.max(0, voltage * current) / 0.9
  // Signed reflected gear torque. A back-driven train dissipates power.
  const tau = ratio * s.motorNm * (s.motorNm * s.axle >= 0 ? 0.94 : 1 / 0.94)
  const wheelJ = 0.032 * (r / 0.05) ** 2 * 0.72 * r * r
  const inertia = wheelJ + 0.000027 + 0.01 * (0.001 * p.r) ** 2
  const effectiveMass = m + wheelJ / (r * r)
  const oldV = s.v,
    oldOmega = s.axle
  const free = s.axle + (tau * dt) / inertia
  const bearing = 0.00058 + 0.000033 * Math.abs(free)
  const omega = free - clamp(free, (bearing * dt) / inertia)
  const normal = m * g
  const aero = 0.018 * s.v * Math.abs(s.v)
  const v = s.v - (aero * dt) / effectiveMass
  const brake = normal * Math.min(p.rolling, p.grip)
  const curvature = Math.tan(s.steer) / L
  const ay = clamp(v * v * curvature, p.grip * g)
  const rear = Math.max(0, Math.min(1, 1 - p.frontShare + (s.accel * p.h) / p.base))
  const traction = normal * Math.max(0, rear) * Math.sqrt(Math.max(0, p.grip ** 2 - (ay / g) ** 2))
  // Static rolling resistance can hold the system still at low speed.
  const lockedMass = effectiveMass + inertia / (r * r)
  const sharedVelocity = (effectiveMass * v + (inertia * omega) / r) / lockedMass
  const lockedV = sharedVelocity - clamp(sharedVelocity, (brake * dt) / lockedMass)
  const impulse = clamp(((omega - lockedV / r) * inertia) / r, traction * dt)
  const freeV = v + impulse / effectiveMass
  s.v = freeV - clamp(freeV, (brake * dt) / effectiveMass)
  s.axle = omega - (impulse * r) / inertia
  s.force = impulse / dt
  s.axleNm = tau
  s.slip = s.axle * r - s.v
  if (Math.abs(s.slip) < 1e-10) {
    s.slip = 0
    s.axle = s.v / r
  }
  s.accel = (s.v - oldV) / dt
  s.load = rear * normal
  s.spin += (oldOmega + s.axle) * 0.5 * dt
  const mean = (oldV + s.v) * 0.5
  const bend = mean === 0 ? curvature : clamp(curvature, (p.grip * g) / (mean * mean))
  const dyaw = mean * bend * dt
  s.frontSpin += (mean * Math.hypot(1, L * bend) * dt) / r
  s.x += mean * Math.cos(s.yaw + dyaw / 2) * dt
  s.z += mean * Math.sin(s.yaw + dyaw / 2) * dt
  s.yaw += dyaw
  s.dist += Math.abs(mean) * dt
  return mean * mean * bend
}

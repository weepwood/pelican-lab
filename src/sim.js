export const defaults = {
  mass: 601,
  h: 125.6,
  J: 6.1,
  kp: 3.2,
  kd: 0.26,
  kw: 0.18,
  limit: 60,
  rpmMax: 2400,
  radius: 50,
  base: 180,
  r: 17,
  a: 60,
  b: 57,
  wind: 1,
}
export const rad = Math.PI / 180,
  clamp = (x, b) => Math.max(-b, Math.min(b, x))
export const init = () => ({
  t: 0,
  tilt: rad * 0.78,
  rate: 0,
  omega: 0,
  flyAngle: 0,
  v: 0,
  steer: 0,
  spin: 0,
  frontSpin: 0,
  torque: 0,
  x: 0,
  z: 0,
  dist: 0,
  yaw: 0,
  push: 0,
  fall: '',
  ticks: 0,
})
export const header =
  'time_s,theta_deg,gyro_dps,wheel_rpm,torque_mNm,speed_mps,steer_deg,ref_deg,x_m,z_m,heading_deg,dist_m'
export function step(s, p, c) {
  const dt = 0.002,
    m = p.mass / 1000,
    h = p.h / 1000,
    J = p.J * 1e-5,
    I = m * h * h + 0.0011
  s.ticks++
  s.t = s.ticks * dt
  s.v += clamp((c.speed - s.v) * 6, 0.65) * dt
  s.steer += clamp((c.steer * rad - s.steer) * 9, 1.8) * dt
  const yawRate = (s.v * Math.tan(s.steer)) / (p.base * 0.001),
    ay = s.v * yawRate,
    ref = Math.atan2(ay, 9.81)
  s.yaw += yawRate * dt
  s.x += s.v * Math.cos(s.yaw) * dt
  s.z += s.v * Math.sin(s.yaw) * dt
  s.dist += Math.abs(s.v) * dt
  s.spin += (s.v * 1000 * dt) / p.radius
  s.frontSpin += (s.v * 1000 * dt) / p.radius / Math.cos(s.steer)
  const u = c.on ? clamp(p.kp * (s.tilt - ref) + p.kd * s.rate + p.kw * 0.001 * s.omega, p.limit * 0.001) : 0
  const drag = s.omega * 0.000002
  s.torque += 0.42 * (u - s.torque)
  const tr = s.torque - drag
  const disturb =
    p.wind * (0.0013 * Math.sin(5 * s.t) + 0.0008 * Math.sin(12 * s.t) + 0.0014 * Math.sin(s.spin * 2)) +
    s.push
  s.push *= 0.937
  const acc = (m * h * (9.81 * Math.sin(s.tilt) - ay * Math.cos(s.tilt)) - tr - 0.007 * s.rate + disturb) / I
  s.rate += acc * dt
  s.tilt += s.rate * dt
  s.omega += (tr / J - acc) * dt
  s.flyAngle += s.omega * dt
  s.ref = ref
  if ((Math.abs(s.omega) * 30) / Math.PI >= p.rpmMax) s.fall = '动量轮超速保护'
  if (Math.abs(s.tilt) > rad * 29) s.fall = '车身失衡，已停机'
}
export const row = (s) => [
  s.t,
  s.tilt / rad,
  s.rate / rad,
  (s.omega * 30) / Math.PI,
  s.torque * 1000,
  s.v,
  s.steer / rad,
  (s.ref || 0) / rad,
  s.x,
  s.z,
  s.yaw / rad,
  s.dist,
]
export function stats(rows, p) {
  let max = (k) => Math.max(...rows.map((a) => Math.abs(a[k]))),
    rms = Math.sqrt(rows.reduce((v, r) => v + r[1] ** 2, 0) / rows.length),
    clip = (100 * rows.filter((r) => Math.abs(r[4]) >= 0.98 * p.limit).length) / rows.length
  let tips = []
  if (max(3) > p.rpmMax * 0.8) tips.push('飞轮转速接近上限。检查横向配重和传感器零点，减少持续外力。')
  if (clip > 2) tips.push('输出频繁限幅。减小扰动或降低重心，核实电机可用力矩。')
  if (max(1) > 8) tips.push('倾角较大。先确认平衡已开启、反馈方向正确，再在小扰动下调整比例和阻尼。')
  if (max(2) > 20 && clip < 2) tips.push('角速度峰值偏高。可小幅提高 Kd，在相同扰动下比较。')
  if (!tips.length) tips.push('这段记录中未见明显限幅或超速。可用相同侧推比较不同参数的恢复过程。')
  return { max, rms, clip, tips }
}

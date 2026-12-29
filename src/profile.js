// Shared source of truth. The build writes the firmware header, never the hardware enable flag.
export const units = {
  limit: 'mN m',
  rpmMax: 'rpm',
  tiltRad: 'rad',
  soft: 'ratio',
  maxSpeed: 'm/s',
  maxSteer: 'deg',
  accel: 'm/s^2',
  steerRate: 'deg/s',
  Kt: 'N m/A',
  bus: 'V',
  voltageLimit: 'V',
  base: 'mm',
  radius: 'mm',
  kp: 'N m/rad',
  kd: 'N m s/rad',
  kw: 'mN m s/rad',
  periodUs: 'us',
  timeoutMs: 'ms',
}
export const bench = Object.freeze({
  limit: 25,
  rpmMax: 800,
  tiltRad: 0.14,
  soft: 0.8,
  maxSpeed: 0.2,
  maxSteer: 10,
  accel: 0.45,
  steerRate: 60,
  Kt: 0.042,
  bus: 11.1,
  voltageLimit: 3,
  base: 180,
  radius: 50,
  kp: 3.2,
  kd: 0.26,
  kw: 0.18,
  periodUs: 2000,
  timeoutMs: 300,
})
export function firmwareHeader() {
  return (
    '#pragma once\nnamespace pb {\n' +
    Object.entries(bench)
      .map(
        ([k, v]) =>
          'constexpr ' +
          (Number.isInteger(v) ? 'int' : 'float') +
          ' ' +
          k +
          '=' +
          v +
          (Number.isInteger(v) ? '' : 'f') +
          '; // ' +
          units[k],
      )
      .join('\n') +
    '\n}\n'
  )
}
export const demo = {
  ...bench,
  limit: 60,
  rpmMax: 2400,
  tiltRad: (29 * Math.PI) / 180,
  soft: 1,
  maxSpeed: 0.5,
  maxSteer: 25,
  accel: 0.65,
  steerRate: 103,
  voltageLimit: 11.1,
}
export function preset(kind) {
  return {
    ...(kind === 'bench' ? bench : demo),
    kind,
    shellLength: 94,
    shellDia: 66,
    wall: 2,
    packMass: 65,
    packShift: 4,
    boardInside: 0,
    mass: 626,
    h: 124.8,
    lateral: 2.53,
    J: 3.4,
    driveOn: 1,
    driveV: 6,
    rolling: 0.018,
    grip: 0.65,
    frontShare: 0.2648,
    r: 17,
    a: 60,
    b: 57,
    wind: 1,
    R: 3.4,
    Ke: 0.042,
    internal: 0.22,
    noise: kind === 'bench' ? 0.025 : 0.008,
    lag: kind === 'bench' ? 4 : 0,
    seed: 37,
    random: 0,
    pulse: 0.1,
  }
}
export function limits(p) {
  return p.kind === 'bench'
    ? { ...bench, limit: Math.min(bench.limit, p.limit), rpmMax: Math.min(bench.rpmMax, p.rpmMax) }
    : p
}

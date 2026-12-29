import { layout, profile } from './engineering.js'
import { shafts, gearZ, angles, linkage } from './transmission.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
const pi = Math.PI,
  tau = pi * 2
const col = {
  white: 0xf5f2ec,
  blue: 0x1769de,
  navy: 0x082159,
  red: 0xe83520,
  dred: 0x942214,
  rubber: 0x222831,
  black: 0x131925,
  silver: 0xc9d3dc,
  gold: 0xffab12,
  amber: 0xe5670c,
  mouth: 0x832d14,
  pcb: 0x147267,
}
function mat(c) {
  return new T.MeshStandardMaterial({
    color: col[c] ?? c,
    roughness: c == 'silver' ? 0.26 : c == 'rubber' ? 0.81 : 0.36,
    metalness: c == 'silver' ? 0.78 : c == 'red' ? 0.12 : 0,
  })
}
const group = (p, x = 0, y = 0, z = 0) => {
  const o = new T.Group()
  p.add(o)
  o.position.set(x, y, z)
  return o
}
function mesh(p, g, c, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(g, typeof c == 'object' ? c : mat(c))
  o.position.set(x, y, z)
  p.add(o)
  o.castShadow = true
  o.receiveShadow = true
  return o
}
const sph = (p, c, x, y, z, a, b, d) => {
  let o = mesh(p, new T.SphereGeometry(1, 36, 24), c, x, y, z)
  o.scale.set(a, b, d)
  return o
}
const box = (p, c, x, y, z, w, h, d, r = 1.2) => mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z)
function rod(p, c, x, y, z, r, l, axis = 'z', r2 = r, n = 32) {
  let o = mesh(p, new T.CylinderGeometry(r2, r, l, n), c, x, y, z)
  if (axis == 'z') o.rotation.x = pi / 2
  if (axis == 'x') o.rotation.z = -pi / 2
  return o
}
function bar(p, c, A, B, r, r2 = r) {
  let a = new T.Vector3(...A),
    b = new T.Vector3(...B),
    o = rod(p, c, ...a.clone().lerp(b, 0.5).toArray(), r, a.distanceTo(b), 'y', r2)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return o
}
const tube = (p, c, points, r) =>
  mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))), 36, r, 10, false),
    c,
  )
function bolt(p, x, y, z, s = 1, r = 3) {
  rod(p, 'silver', x, y, z, r, 2)
  rod(p, 'black', x, y, z + s * 1.02, r * 0.44, 0.15, 'z', r * 0.44, 6)
}
function ring(p, c, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 12, 72), c, x, y, z)
}
function hole(s, x, y, r) {
  let path = new T.Path()
  path.absarc(x, y, r, 0, tau, false)
  s.holes.push(path)
}
function plate(s, t, b = 0.35) {
  let g = new T.ExtrudeGeometry(s, {
    depth: t - b * 2,
    bevelSegments: 2,
    steps: 1,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    curveSegments: 28,
  })
  g.translate(0, 0, -t / 2 + b)
  return g
}
// D-flat on driven ends, round journals at bearings. Left crank is indexed 180 degrees.
function flatShape(radius, flat, turn = 0) {
  const shape = new T.Shape(),
    a = Math.acos(flat / radius)
  shape.absarc(0, 0, radius, turn + a, turn + tau - a, false)
  shape.closePath()
  return shape
}
function link(len, r, t, h = 1.65, key = 0) {
  let s = new T.Shape()
  s.absarc(0, 0, r, pi / 2, pi * 1.5, false)
  s.absarc(len, 0, r, -pi / 2, pi / 2, false)
  s.closePath()
  if (key) {
    s.holes.push(flatShape(2.05, 1.6, key === -1 ? pi : 0))
    hole(s, len, 0, 1.65)
    return plate(s, t, 0)
  }
  hole(s, 0, 0, h + 0.35)
  hole(s, len, 0, h + 0.35)
  return plate(s, t)
}
export function gearProfile(n) {
  const s = new T.Shape(),
    R = n / 2,
    rb = R * Math.cos(pi / 9),
    rf = R - 1.25,
    ra = R + 1,
    inv = (r) => {
      let t = Math.sqrt(Math.max(0, (r * r) / rb / rb - 1))
      return t - Math.atan(t)
    },
    angle = (r) => (pi / 2 - 0.08) / n + inv(R) - inv(r)
  for (let j = 0; j < n; j++) {
    let o = (j * tau) / n
    const pt = (r, t, first = false) =>
      s[first ? 'moveTo' : 'lineTo'](r * Math.cos(o + t), r * Math.sin(o + t))
    pt(rf, -angle(rf), !j)
    for (let i = 0; i <= 6; i++) {
      let r = Math.max(rb, rf) + ((ra - Math.max(rb, rf)) * i) / 6
      pt(r, -angle(r))
    }
    for (let i = 6; i >= 0; i--) {
      let r = Math.max(rb, rf) + ((ra - Math.max(rb, rf)) * i) / 6
      pt(r, angle(r))
    }
    pt(rf, angle(rf))
  }
  s.closePath()
  return s
}
function gear(n, bore) {
  const s = gearProfile(n),
    R = n / 2
  if (n === 30) hole(s, 0, 0, bore)
  else s.holes.push(flatShape(bore, n === 20 ? 1.2 : 1.6))
  if (n >= 30)
    for (let i = 0; i < 6; i++)
      hole(s, R * 0.59 * Math.cos((i * pi) / 3), R * 0.59 * Math.sin((i * pi) / 3), R * 0.19)
  return plate(s, 4, 0)
}
function wheel(k = 1, driven = false) {
  let s = new T.Shape()
  s.absarc(0, 0, 42, 0, tau)
  if (driven) s.holes.push(flatShape(2.05 / k, 1.6 / k))
  else hole(s, 0, 0, 2.1 / k)
  for (let i = 0; i < 12; i++) {
    let a = (i * pi) / 6,
      p = new T.Path()
    p.absarc(0, 0, 38, a + 0.033, a + pi / 6 - 0.033, false)
    p.absarc(0, 0, 8, a + pi / 6 - 0.135, a + 0.135, true)
    p.closePath()
    s.holes.push(p)
  }
  return plate(s, 6, 0)
}
function beak(top) {
  const geom = new T.BufferGeometry(),
    pos = [],
    idx = [],
    N = 44,
    M = 40
  for (let i = 0; i <= N; i++) {
    let u = i / N,
      x = 6 + 66 * u,
      q = Math.pow(Math.max(0.00001, Math.sin(u * pi)), 0.47),
      w = q * (18 - 5 * u),
      a = top ? 6.8 : 20
    for (let j = 0; j < M; j++) {
      let t = (tau * j) / M
      pos.push(
        x,
        -3 -
          u * 4 +
          u * u * 5 +
          (top ? 0.38 : -0.38) +
          Math.sin(t) * q * ((top ? 1 : -1) * Math.sin(t) > 0 ? a * (1 - 0.27 * u) : 0.55),
        Math.cos(t) * w,
      )
      let v = i * M + j,
        l = i * M + ((j + 1) % M)
      if (i < N) idx.push(v, v + M, l, l, v + M, l + M)
    }
  }
  for (let j = 1; j < M - 1; j++) idx.push(0, j, j + 1, N * M, N * M + j + 1, N * M + j)
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  return geom
}
export function createBike(parent, P) {
  const root = group(parent),
    body = group(root),
    parts = {},
    mov = [],
    tag = (obj, name, dir) => {
      obj.name = name
      mov.push([obj, obj.position.clone(), dir])
      return obj
    },
    part = (name, g) => {
      parts[name] = g
      return g
    }
  const R = P.radius,
    L = P.base,
    A = -L / 2,
    F = L / 2,
    X = A + 70,
    H = X - 22,
    Y = R + 86
  const assembly = layout(P)
  const mark = (o, id) => {
    o.userData.part = id
    return o
  }
  const frame = tag(group(body), '车架', [0, 0, 0])
  const fork = tag(group(body, F, 0), '前叉', [36, 0, 0])
  const bearing = (parent, x, y, z) => {
    const race = new T.Shape()
    race.absarc(0, 0, 4.5, 0, tau, false)
    hole(race, 0, 0, 2)
    return mark(mesh(parent, plate(race, 4, 0), 'silver', x, y, z), 'bearing')
  }
  let wheels = []
  for (let k = 0; k < 2; k++) {
    const w = tag(group(k ? fork : body, k ? 0 : A, R), k ? '前轮' : '后轮', [k ? 19 : -48, -8, 0])
    wheels.push(w)
    mark(w, 'wheel')
    for (const side of [-1, 1]) {
      if (k) {
        bearing(w, 0, 0, side * 5.1)
        const socket = new T.Shape()
        socket.absarc(0, 0, 6.4, 0, tau, false)
        hole(socket, 0, 0, 4.55)
        mesh(w, part('front_bearing_cup', plate(socket, 4.1, 0)), 'navy', 0, 0, side * 5.05)
      } else {
        bearing(frame, A, R, side * 12)
        bearing(frame, X, R, side * 12)
        rod(w, 'navy', 0, 0, side * 5, 5, 4)
        bolt(w, 3, 0, side * 7, side, 1)
      }
    }
    let rim = mesh(w, part('wheel_' + k, wheel(R / 50, k === 0)), 'rubber')
    rim.scale.x = rim.scale.y = R / 50
    parts['wheel_' + k] = rim.geometry.clone().scale(R / 50, R / 50, 1)
    let tire = ring(w, 'rubber', 0, 0, 0, R - 4.8, 4.8)
    tire.scale.z = 1.32
    for (let s of [-1, 1]) {
      ring(w, 'silver', 0, 0, s * 3.2, R * 0.81, 0.85)
      ring(w, 'black', 0, 0, s * 4.8, R - 7, 0.75)
      if (k) rod(fork, 'silver', 0, R, s * 7, 1.95, 14)
    }
    let valve = box(w, 'gold', 0, R - 11, 0, 2.5, 4, 3, 0.5)
  }
  const rear = tag(group(frame, A - 33, R), '后箱', [-25, 40, 0])
  for (let s of [-1, 1]) {
    let z = s * 12
    bar(frame, 'red', [A + 6, R + 5, z], [H + 1, R + 59, z / 2], 3.7)
    // Fixed plates support both live axles, with a stationary idler pin on the gear side.
    const stay = new T.Shape()
    stay.absarc(0, 0, 7, pi / 2, pi * 1.5, false)
    stay.absarc(70, 0, 7, -pi / 2, pi / 2, false)
    stay.closePath()
    for (const pos of [0, 70]) hole(stay, pos, 0, 4.55)
    if (s === 1) hole(stay, 35, 0, 2.05)
    mesh(frame, part(s === 1 ? 'stay_drive' : 'stay_left', plate(stay, 4, 0)), 'red', A, R, z)
    bar(frame, 'red', [A - 3, R + 5, z], [A - 12, R + 56, z], 2.7)
    bar(frame, 'red', [A + 4, R + 5, z], [A - 6, R + 56, z], 2.6)
    ring(frame, 'dred', A, R, z + s * 2, 5.5, 0.8)
    bar(fork, 'red', [0, R, z], [0, R + 60, z], 4.2, 5)
    bolt(fork, 0, R, s * 14, s, 4.2)
  }
  bar(frame, 'red', [H, R + 74, 0], [X, R, 0], 5)
  bar(frame, 'red', [H + 4, R + 59, 0], [F, R + 68, 0], 5)
  // Raise the down tube before crossing the steered front tyre envelope.
  bar(frame, 'red', [X, R + 7, 0], [F - 64, R + 59, 0], 5)
  bar(frame, 'red', [F - 64, R + 59, 0], [F, R + 69, 0], 4)
  rod(frame, 'dred', F, R + 71, 0, 7, 10, 'y')
  bar(frame, 'silver', [H, R + 70, 0], [H, R + 84, 0], 4)
  box(frame, 'black', H, R + 81, 0, 33, 6, 22, 3)
  for (const z of [-6, 6]) box(frame, 'navy', H - 3, R + 86, z, 16, 5.4, 4, 1)
  // Stationary end plate ties the motor stator to a lower cradle.
  const saddle = mark(group(body, assembly.x + 14, assembly.y, 0), 'motor')
  box(saddle, 'silver', 0, 0, 0, 3, 35, 18, 1)
  for (const side of [-1, 1]) {
    bar(saddle, 'navy', [0, -14, side * 6], [-5, -P.shellDia / 2 + 3, side * 6], 1.6)
    bolt(saddle, 0, 12, side * 9, side, 1.5)
  }
  for (const s of [-1, 1]) bar(frame, 'red', [A - 5, R + 4, s * 12], [A - 55, R + 56, s * 12], 2.7)
  const pack = mark(tag(group(body, ...assembly.pack), '电池', [-40, 24, -39]), 'pack')
  box(pack, 'navy', 0, 0, 0, 54, 16, 28, 2)
  for (const dx of [-14, 14]) box(pack, 'gold', dx, 0, 0, 4, 16.2, 28.2)
  const pcb = mark(tag(group(body, ...assembly.pcb), '控制板', [-28, 48, 48]), 'pcb')
  box(pcb, 'pcb', -6.2, 0, 0, 1.6, 51.4, 62, 0.25)
  box(pcb, 'navy', -0.6, 0, 0, 5, 25.4, 56.24)
  box(pcb, 'silver', 4.4, 0, 21, 5, 18, 25.5)
  for (const y of [-6.4, 6.4]) box(pcb, 'silver', 4, y, -30, 5, 9, 9)
  for (const s of [-1, 1])
    for (let i = 0; i < 22; i++) rod(pcb, 'gold', -1, s * 11.43, 27 - i * 2.54, 0.65, 10, 'x', 0.65, 8)
  if (!P.boardInside) for (const s of [-1, 1]) box(frame, 'black', A - 69, R + 70, s * 14, 4, 16, 4)
  if (!P.boardInside) {
    for (let i = 0; i < 4; i++)
      tube(
        frame,
        i === 0 ? 'red' : 'black',
        [
          [A - 75, R + 91, 6 + i * 1.4],
          [A - 64, R + 94, 6 + i * 1.4],
          [A - 38, R + 94, 6 + i * 1.4],
          [A - 22, R + 88, 6 + i * 1.4],
          [A - 22, R + 84, 6 + i * 1.4],
        ],
        0.58,
      )
  }
  // The servo case is fixed to the chassis. Two equal horns and the tie rod
  // form a parallelogram about vertical steering axes 34 mm apart.
  const servo = mark(group(frame, F - 34, R + 80, 0), 'servo')
  box(servo, 'blue', -4, 0, 0, 23, 12, 12)
  box(servo, 'black', -4, -7, 0, 28, 2, 14)
  rod(servo, 'silver', 0, 7, 0, 3, 4, 'y')
  for (const dx of [-14, 6]) box(servo, 'dred', dx, -10, 0, 4, 5, 9)
  const horn = group(servo, 0, 9, 0)
  const arm = mark(group(fork, 0, R + 89, 0), 'servo')
  for (const lever of [horn, arm]) {
    box(lever, 'navy', 0, 0, 7, 4, 2, 16)
    rod(lever, 'gold', 0, 1, 14, 1.55, 6, 'y')
  }
  const tie = mark(group(frame), 'servo')
  bar(tie, 'silver', [0, 0, 0], [34, 0, 0], 1.2)
  for (const end of [0, 34]) rod(tie, 'black', end, 0, 0, 2.3, 2.1, 'y')
  box(rear, 'dred', 0, 57, 0, 67, 4, 35, 1)
  box(rear, 'red', 0, 70, 0, 66, 23, 36, 4)
  box(rear, 'dred', 0, 79, 0, 66.7, 2, 36.6, 0.9)
  box(rear, 'red', 0, 82, 0, 68, 6, 38, 2.4)
  for (let i = 0; i < 3; i++) box(rear, 0xef4323, 0, 63 + i * 5, 0, 66.4, 2, 36.5, 0.8)
  box(rear, 'black', 0, 76, 18.6, 11, 8, 2)
  box(rear, 'silver', 0, 76, 20, 6, 4, 1)
  box(rear, 0xff6529, -33, 72, 0, 2, 6, 21)
  box(fork, 'red', 0, R + 60, 0, 11, 8, 30, 3)
  rod(fork, 'red', 0, R + 62, 0, 6, 5, 'y')
  rod(fork, 'silver', 0, R + 80, 0, 4, 40, 'y')
  for (let y of [65, 78]) rod(fork, 'black', 0, R + y, 0, 6, 2, 'y')
  for (const z of [-7, 7]) bar(fork, 'navy', [0, R + 70, 0], [14, R + 74, z], 1.8)
  const basket = tag(group(fork, 24, R + 88, 0), '前篮', [18, 35, 0])
  basket.rotation.z = 0.09
  box(basket, 'amber', 0, -14, 0, 29, 4, 36)
  for (let side of [-1, 1]) {
    box(basket, 'gold', 0, 0, side * 17, 30, 30, 2)
    box(basket, 'gold', side * 14, 0, 0, 2, 30, 36)
  }
  for (let i = 0; i < 6; i++) {
    let y = -11 + i * 5
    for (let s of [-1, 1]) {
      box(basket, 0xff9412, 0, y, s * 18, 32, 3, 2)
      box(basket, 0xff9412, s * 15, y, 0, 2, 3, 37)
    }
  }
  for (let s of [-1, 1]) {
    box(basket, 'gold', 0, 15, s * 18, 34, 4, 4)
    box(basket, 'gold', s * 15, 15, 0, 4, 4, 38)
  }
  box(basket, 'amber', 0, 1, 0, 25, 5, 28)
  tube(
    fork,
    'silver',
    [
      [-18, R + 101, -31],
      [-12, R + 101, -18],
      [0, R + 98, 0],
      [-12, R + 101, 18],
      [-18, R + 101, 31],
    ],
    2.2,
  )
  for (let s of [-1, 1]) rod(fork, 'black', -17, R + 101, s * 27, 3.9, 15)
  tube(
    frame,
    'black',
    [
      [A - 8, R + 62, 9],
      [A + 30, R + 54, 9],
      [A + 40, R + 69, 7],
      [H + 10, R + 80, 0],
    ],
    1.3,
  )
  tube(
    frame,
    'black',
    [
      [F - 47, R + 80, 0],
      [F - 54, R + 69, 6],
      [H + 9, R + 63, 7],
      [A + 25, R + 57, 9],
      [A - 8, R + 65, 9],
    ],
    1.1,
  )
  const gears = shafts.map(({ x, y, n, name, bore }, i) => {
    const g = mark(tag(group(frame, A + x, R + y, gearZ), name, [0, 0, 26 + i * 12]), 'gear')
    const disc = mesh(g, part('gear_' + i, gear(n, bore)), ['gold', 'navy', 'dred', 'navy'][i])
    disc.userData.teeth = n
    rod(g, i === 2 ? 'silver' : 'black', 0, 0, 0, i === 2 ? 3.8 : 5, 6)
    // Radial index marks make rotation direction visible at low speed.
    const stripe = group(g)
    stripe.rotation.z = pi / 6
    box(stripe, i === 0 ? 'navy' : 'gold', n * 0.35, 0, 2.15, n * 0.15, 1.2, 0.3, 0.12)
    if (i === 1 || i === 3) {
      for (let side of [-1, 1]) bolt(g, 0, side * 4.1, 3, 1, 1)
    }
    return g
  })
  const axles = []
  for (const x of [A, X]) {
    const axle = mark(group(frame, x, R, 0), 'gear')
    axles.push(axle)
    const shaft = flatShape(2, 1.55)
    mesh(axle, plate(shaft, x === X ? 60 : 39, 0), 'silver', 0, 0, x === X ? 0 : 3.5)
    for (const side of [-1, 1]) rod(axle, 'silver', 0, 0, side * 12, 2, 4)
    for (const s of [-1, 1]) rod(axle, 'gold', 0, 0, s * 15, 3.6, 1.6)
  }
  rod(frame, 'silver', A + 35, R, 17, 2, 14)
  bolt(frame, A + 35, R, 23, 1, 3)
  // Pinion faces inward. The motor is bolted to a stationary bridge, outside
  // the wheel, not to a shaft running through the spokes.
  const drive = mark(tag(group(frame, A - 24, R + 18, 0), '行驶电机', [0, 0, 89]), 'drive')
  const mount = new T.Shape()
  mount.moveTo(-17, -12)
  mount.lineTo(10, -12)
  mount.lineTo(10, 17)
  mount.lineTo(-17, 17)
  mount.closePath()
  hole(mount, 0, 0, 3.1)
  for (const sign of [-1, 1]) {
    hole(mount, sign * 5, 0, 1)
    bolt(drive, sign * 5, 0, 24, -1, 1.5)
  }
  for (const y of [-8, 13]) {
    hole(mount, -14, y, 1.65)
    rod(drive, 'silver', -14, y, 18, 2.7, 12)
    bolt(drive, -14, y, 28, 1, 2.3)
    bar(frame, 'dred', [A - 38, R + 18 + y, 12], [A - 24, R + 24, 12], 3.2)
  }
  bar(frame, 'red', [A - 24, R + 24, 12], [A - 5, R + 5, 12], 3)
  mesh(drive, part('motor_mount', plate(mount, 4, 0)), 'navy', 0, 0, 26)
  box(drive, 'gold', 0, 0, 32, 15, 13, 8)
  box(drive, 'silver', 0, 0, 44, 13, 11, 16, 2)
  box(drive, 'pcb', 0, 0, 53, 14, 12, 2)
  rod(drive, 'black', 0, 0, 55, 4, 2)
  mesh(gears[0], plate(flatShape(1.5, 1.15), 13, 0), 'silver', 0, 0, 3)
  // External 6 V buck and H-bridge, short leads to the geared drive.
  const driver = mark(group(frame, A - 38, R + 53, 24), 'drive')
  for (const dx of [-10, 10]) bar(frame, 'navy', [A - 38 + dx, R + 57, 16], [A - 38 + dx, R + 57, 24], 1.5)
  box(driver, 'pcb', 0, 0, 0, 27, 15, 2)
  box(driver, 'black', 5, 0, 2.5, 10, 9, 3)
  rod(driver, 'silver', -7, 0, 3, 4.5, 4)
  for (const s of [-1, 1]) {
    const color = s === 1 ? 'red' : 'black'
    tube(
      frame,
      color,
      [
        [A - 38 + s * 3, R + 66, 10],
        [A - 38 + s * 3, R + 63, 22],
        [A - 38 + s * 3, R + 57, 24],
      ],
      0.8,
    )
    tube(
      frame,
      color,
      [
        [A - 34 + s * 2, R + 49, 26],
        [A - 39 + s * 2, R + 42, 42],
        [A - 34 + s * 2, R + 32, 54],
        [A - 24 + s * 3, R + 23, 54],
      ],
      0.75,
    )
  }
  const crankCase = new T.Shape()
  crankCase.absarc(0, 0, 9, 0, tau, false)
  hole(crankCase, 0, 0, 3)
  mesh(frame, plate(crankCase, 19, 0), 'black', X, R, 0)
  rod(frame, 'silver', H, Y, 0, 1.55, 76)
  for (const side of [-1, 1]) bar(frame, 'navy', [H, R + 79, side * 9], [H, Y, side * 33], 2.3)
  // Side plate and bearing bores for the transmission test fixture
  const support = new T.Shape()
  support.absarc(0, 0, 12, pi / 2, pi * 1.5, false)
  support.absarc(70, 0, 12, -pi / 2, pi / 2, false)
  support.closePath()
  for (let x of [0, 35, 70]) hole(support, x, 0, 2.1)
  for (let x of [12, 58]) for (let y of [-7, 7]) hole(support, x, y, 1.65)
  part('drive_jig', plate(support, 4, 0))
  part('fork_leg', link(60, 5.5, 5, 2.1))
  part('frame_top', link(Math.hypot(L - 52, 9), 5.5, 6))
  part('frame_down', link(Math.hypot(L - 134, 52), 6, 6))
  part('frame_head', link(Math.hypot(64, 10), 5, 5))
  part('steering_link', link(34, 3.2, 2.1, 1.6))
  const legs = []
  for (const s of [-1, 1]) {
    const g = tag(group(body, 0, 0, s * 35), '腿部 ' + s, [0, 0, s * 39])
    mark(g, 'legs')
    const crank = mesh(g, part('crank_' + s, link(P.r, 5, 5, 2.05, s)), 'black', X, R, -s * 8)
    const up = mesh(g, part('thigh_' + s, link(P.a, 5.4, 5)), 'gold', H, Y, 0)
    const lo = mesh(g, part('shin_' + s, link(P.b, 4.8, 4.5)), 'gold', 0, 0, s * 5)
    const knee = group(g),
      foot = group(g)
    bolt(g, H, Y, s * 4, s)
    rod(knee, 'silver', 0, 0, s * 2.5, 1.55, 11)
    bolt(knee, 0, 0, s * 8, s)
    rod(foot, 'silver', 0, 0, 0, 1.55, 22)
    box(foot, 'black', 0, -3, 0, 17, 3, 12)
    sph(foot, 'gold', 3, 0, 0, 10, 3.4, 6)
    for (let i = -1; i <= 1; i++) sph(foot, 'gold', 10, 0, i * 3.9, 6, 2.6, 2.1)
    bolt(foot, 0, 0, s * 9.8, s, 2.5)
    legs.push({ s, up, lo, knee, foot, crank })
  }
  const belly = tag(group(body, H, assembly.y, 0), '鸟身', [0, 48, -42])
  const contour = [...profile(P), ...profile(P, true).reverse(), profile(P)[0]].map(
    ([x, r]) => new T.Vector2(r, x),
  )
  for (const s of [-1, 1]) {
    const half = new T.LatheGeometry(contour, 48)
    half.rotateZ((-s * pi) / 2)
    // The profile is traversed from equator to tip and back along the inner wall.
    mesh(belly, part(s > 0 ? 'shell_front' : 'shell_rear', half), 'white', -3)
  }
  for (let j = 0; j < 3; j++) {
    sph(belly, 'white', -43, 4 + j * 7, 0, 23 - j * 2, 6.7, 10).rotation.z = -0.2 - j * 0.13
  }
  const neck = tag(group(body, H + 20, Y + 20, 0), '头颈', [0, 74, 0])
  tube(
    neck,
    'white',
    [
      [0, 0, 0],
      [9, 23, 0],
      [15, 46, 0],
      [22, 67, 0],
    ],
    12.4,
  )
  sph(neck, 'white', 4, 12, 0, 17, 22, 16).rotation.z = -0.4
  const head = group(neck, 24, 69, 0)
  sph(head, 'white', 0, 0, 0, 21.8, 21.3, 20)
  mesh(head, beak(false), 0xffa412)
  mesh(head, beak(true), 0xffbf1b)
  sph(head, 'mouth', 39, -3.25, 0, 31, 0.83, 15.2).rotation.z = 0.013
  for (let s of [-1, 1]) {
    sph(head, 'black', 9.6, 2, s * 17.2, 4.15, 4.75, 2.2).rotation.y = s * 0.39
    sph(head, 'white', 10.6, 3.65, s * 19, 1.25, 1.25, 0.76)
    sph(head, 0xe38e09, 26, 1.1, s * 9, 2.5, 0.95, 1)
    tube(
      head,
      'navy',
      [
        [-14, 11, s * 14],
        [-10, -2, s * 18.5],
        [-2, -14, s * 15],
        [1, -18, s * 11],
      ],
      1.55,
    )
  }
  const hat = tag(group(head, -3, 11, 0), '头盔', [0, 29, 0])
  hat.rotation.z = 0.04
  mesh(hat, new T.SphereGeometry(23.8, 48, 24, 0, tau, 0, pi * 0.525), 'blue').scale.set(1, 0.69, 0.95)
  sph(hat, 'navy', 1, -0.8, 0, 24.5, 2.3, 23)
  sph(hat, 'blue', 8, 0.6, 0, 23.3, 2.1, 22)
  for (let s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      let x = (i - 1) * 11
      sph(hat, 'navy', x, 10.7, s * (16.4 - Math.abs(x) * 0.32), 2, 1.27, 4).rotation.x = -s * 0.48
    }
  const arms = []
  for (let s of [-1, 1]) {
    const wing = tag(group(body, H + 17, Y + 26, s * 23), '翅膀', [15, 44, s * 31])
    const len = F - 17 - H - 17
    tube(
      wing,
      'white',
      [
        [0, 0, 0],
        [len * 0.32, 3, s * 8],
        [len * 0.65, -2, s * 9],
        [len, -11, s * 4],
      ],
      6.8,
    )
    sph(wing, 'white', 13, 1, s * 4, 24, 10, 8)
    for (let j = 0; j < 3; j++) {
      sph(wing, 0xfff8eb, 18 + j * 7, 4 - j * 5, s * 11, 17, 3.8, 2.3).rotation.z = -0.2
    }
    sph(wing, 'white', len, -11, s * 4, 8, 7.4, 8)
    arms.push({ wing, s, len })
  }
  const motor = mark(tag(group(body, assembly.x, assembly.y, 0), '平衡电机', [0, 22, 51]), 'motor')
  rod(motor, 'black', 1, 0, 0, 22, 23, 'x')
  rod(motor, 'silver', -12, 0, 0, 2, 6, 'x')
  const guard = new T.Shape()
  guard.absarc(0, 0, 26.6, 0, tau, false)
  hole(guard, 0, 0, 26)
  const shroud = mesh(motor, plate(guard, 9.4, 0), 'navy', -17)
  shroud.rotation.y = pi / 2
  const fly = mark(group(motor, -17, 0, 0), 'fly')
  const rimShape = new T.Shape()
  rimShape.absarc(0, 0, 25, 0, tau, false)
  hole(rimShape, 0, 0, 19)
  mesh(fly, plate(rimShape, 9.4, 0), 'silver').rotation.y = pi / 2
  rod(fly, 'navy', 0, 0, 0, 19, 1.8, 'x')
  rod(fly, 'black', 0, 0, 0, 5, 10, 'x')
  rod(fly, 'rubber', -5.8, 0, 0, 17, 2.4, 'x')
  for (let i = 0; i < 6; i++)
    rod(fly, 'silver', -7, 11 * Math.cos((i * pi) / 3), 11 * Math.sin((i * pi) / 3), 2.1, 1, 'x')
  for (const [o, id] of [
    [belly, 'shell'],
    [neck, 'head'],
    [frame, 'frame'],
    [fork, 'fork'],
    [basket, 'basket'],
    [rear, 'box'],
  ])
    mark(o, id)
  for (const { wing } of arms) mark(wing, 'wings')
  const marker = group(root)
  mesh(
    marker,
    new T.SphereGeometry(3.8, 20, 12),
    new T.MeshBasicMaterial({ color: 0xc02a6c, depthTest: false, transparent: true }),
  ).renderOrder = 100
  mesh(
    marker,
    new T.TorusGeometry(6, 0.9, 8, 40),
    new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }),
  ).renderOrder = 101
  marker.visible = false
  marker.position.set(...assembly.center)
  const owners = new Map()
  body.traverse((o) => {
    if (!o.isMesh) return
    let parent = o
    while (parent && !parent.userData.part) parent = parent.parent
    owners.set(o, parent?.userData.part)
  })
  function focus(id, cg) {
    marker.visible = cg
    for (const [object, key] of owners) object.material.emissive.setHex(key === id ? 0x007a73 : 0)
  }
  const shellParts = [shroud, rear, belly, neck, ...mov.filter((a) => a[0].name == '翅膀').map((a) => a[0])]
  let isolated = false
  const ghosts = new Map()
  function isolate(v) {
    if (isolated === v) return
    isolated = v
    if (v) {
      for (const [obj, id] of owners) {
        if (['gear', 'bearing'].includes(id)) continue
        if (legs.some((l) => l.crank === obj)) continue
        ghosts.set(obj, [
          obj.material.transparent,
          obj.material.opacity,
          obj.material.depthWrite,
          obj.castShadow,
        ])
        obj.material.transparent = true
        obj.material.opacity = id === 'drive' ? 0.16 : id === 'wheel' ? 0.28 : 0.055
        obj.material.depthWrite = false
        obj.castShadow = false
        obj.material.needsUpdate = true
      }
    } else {
      for (const [obj, values] of ghosts) {
        ;[obj.material.transparent, obj.material.opacity, obj.material.depthWrite, obj.castShadow] = values
        obj.material.needsUpdate = true
      }
      ghosts.clear()
      lastCut = undefined
    }
  }
  let lastCut
  function setCut(cut) {
    if (cut === lastCut || isolated) return
    lastCut = cut
    for (const o of shellParts)
      o.traverse((m) => {
        if (!m.isMesh) return
        m.material.transparent = cut
        m.material.opacity = cut ? 0.12 : 1
        m.material.depthWrite = !cut
        m.castShadow = !cut
        m.material.needsUpdate = true
      })
  }
  function pose(S, e, cut) {
    marker.position.set(...assembly.center).applyAxisAngle(new T.Vector3(1, 0, 0), S.tilt)
    // Rolling a rounded tyre lifts the contact plane slightly.
    body.position.y = 4.8 * (1 - Math.cos(S.tilt))
    body.rotation.x = S.tilt
    fork.rotation.y = -S.steer
    wheels[0].rotation.z = -S.spin
    wheels[1].rotation.z = -S.frontSpin
    horn.rotation.y = -S.steer
    tie.position.set(F - 34 - 14 * Math.sin(S.steer), R + 91, 14 * Math.cos(S.steer))
    const theta = angles(S.spin)
    gears.forEach((g, j) => (g.rotation.z = theta[j]))
    axles[0].rotation.z = theta[1]
    axles[1].rotation.z = theta[3]
    fly.rotation.x = S.flyAngle
    for (const { wing, s, len } of arms) {
      let th = S.steer,
        dx = F - H - 17 - 17 * Math.cos(th) - s * 27 * Math.sin(th),
        dz = -17 * Math.sin(th) + s * (27 * Math.cos(th) - 23)
      wing.rotation.y = Math.atan2(s * 4, len) - Math.atan2(dz, dx)
      wing.scale.x = Math.hypot(dx, dz) / Math.hypot(len, 4)
    }
    for (let { s, up, lo, knee, foot, crank } of legs) {
      const ph = theta[3] + (s < 0 ? pi : 0)
      const joint = linkage(P, ph)
      const { a, b } = joint,
        u = H + joint.u,
        v = Y + joint.v,
        x = H + joint.x,
        y = Y + joint.y
      up.rotation.z = a
      lo.position.set(u, v, s * 5)
      lo.rotation.z = b
      knee.position.set(u, v, 0)
      foot.position.set(x, y, 0)
      crank.rotation.z = ph
    }
    for (let [o, p, d] of mov) o.position.copy(p).addScaledVector(new T.Vector3(...d), e)
    setCut(cut)
  }
  const exporter = new STLExporter()
  function stl(o) {
    let v = exporter.parse(o, { binary: true })
    return new Uint8Array(v.buffer)
  }
  function files() {
    const prev = mov.map(([o]) => o.position.clone()),
      tilt = body.rotation.x,
      dy = body.position.y
    body.position.y = 0
    body.rotation.x = 0
    mov.forEach(([o, p]) => o.position.copy(p))
    body.updateWorldMatrix(true, true)
    let out = {}
    for (let [name, g] of Object.entries(parts)) out[name + '.stl'] = stl(new T.Mesh(g))
    out['assembly_reference.stl'] = stl(body)
    for (let [name, obj] of [
      ['frame', frame],
      ['fork', fork],
      ['pelican', belly],
      ['head', neck],
      ['basket', basket],
      ['tailbox', rear],
    ])
      out[name + '_reference.stl'] = stl(obj)
    body.rotation.x = tilt
    body.position.y = dy
    mov.forEach(([o], i) => o.position.copy(prev[i]))
    return out
  }
  function dispose() {
    root.removeFromParent()
    root.traverse((m) => {
      m.geometry?.dispose()
      m.material?.dispose()
    })
  }
  return {
    root,
    pose,
    files,
    dispose,
    focus,
    owners,
    setCut,
    isolate,
    partFiles: () => Object.fromEntries(Object.entries(parts).map(([name, g]) => [name, stl(new T.Mesh(g))])),
  }
}

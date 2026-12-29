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
function link(len, r, t, h = 1.65) {
  let s = new T.Shape()
  s.absarc(0, 0, r, pi / 2, pi * 1.5, false)
  s.absarc(len, 0, r, -pi / 2, pi / 2, false)
  s.closePath()
  hole(s, 0, 0, h + 0.35)
  hole(s, len, 0, h + 0.35)
  return plate(s, t)
}
function gear(n, bore) {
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
  hole(s, 0, 0, bore)
  if (n > 30) for (let i = 0; i < 6; i++) hole(s, 14 * Math.cos((i * pi) / 3), 14 * Math.sin((i * pi) / 3), 5)
  return plate(s, 4, 0)
}
function wheel(k = 1) {
  let s = new T.Shape()
  s.absarc(0, 0, 42, 0, tau)
  hole(s, 0, 0, 2.1 / k)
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
  const frame = tag(group(body), '车架', [0, 0, 0])
  const fork = tag(group(body, F, 0), '前叉', [36, 0, 0])
  let wheels = []
  for (let k = 0; k < 2; k++) {
    const w = tag(group(k ? fork : body, k ? 0 : A, R), k ? '前轮' : '后轮', [k ? 19 : -48, -8, 0])
    wheels.push(w)
    let rim = mesh(w, part('wheel_' + k, wheel(R / 50)), 'rubber')
    rim.scale.x = rim.scale.y = R / 50
    parts['wheel_' + k] = rim.geometry.clone().scale(R / 50, R / 50, 1)
    let tire = ring(w, 'rubber', 0, 0, 0, R - 4.8, 4.8)
    tire.scale.z = 1.32
    for (let s of [-1, 1]) {
      ring(w, 'silver', 0, 0, s * 3.2, R * 0.81, 0.85)
      ring(w, 'black', 0, 0, s * 4.8, R - 7, 0.75)
      rod(w, 'silver', 0, 0, s * 4, 6, 3)
      rod(w, 'red', 0, 0, s * 6, 4, 2)
    }
    let valve = box(w, 'gold', 0, R - 11, 0, 2.5, 4, 3, 0.5)
  }
  const rear = tag(group(frame, A, R), '后箱', [-25, 40, 0])
  for (let s of [-1, 1]) {
    let z = s * 10
    bar(frame, 'red', [A, R, z], [H + 1, R + 59, z / 2], 3.7)
    bar(frame, 'red', [A, R, z], [X, R, z], 4.2)
    bar(frame, 'red', [A, R, z], [A - 12, R + 56, z], 2.7)
    bar(frame, 'red', [A, R, z], [A + 21, R + 56, z], 2.6)
    bolt(frame, A, R, s * 12, s, 4.4)
    bar(fork, 'red', [0, R, z], [0, R + 50, z], 4.2, 5)
    bolt(fork, 0, R, s * 14, s, 4.2)
  }
  bar(frame, 'red', [H, R + 74, 0], [X, R, 0], 5)
  bar(frame, 'red', [H + 4, R + 59, 0], [F, R + 68, 0], 5)
  bar(frame, 'red', [X, R, 0], [F, R + 58, 0], 6)
  bar(frame, 'silver', [H, R + 70, 0], [H, R + 89, 0], 4)
  box(frame, 'black', H, R + 79, 0, 33, 6, 22, 3)
  box(rear, 'dred', 0, 57, 0, 67, 4, 35, 1)
  box(rear, 'red', 0, 70, 0, 66, 23, 36, 4)
  box(rear, 'dred', 0, 79, 0, 66.7, 2, 36.6, 0.9)
  box(rear, 'red', 0, 82, 0, 68, 6, 38, 2.4)
  for (let i = 0; i < 3; i++) box(rear, 0xef4323, 0, 63 + i * 5, 0, 66.4, 2, 36.5, 0.8)
  box(rear, 'black', 0, 76, 18.6, 11, 8, 2)
  box(rear, 'silver', 0, 76, 20, 6, 4, 1)
  box(rear, 0xff6529, -33, 72, 0, 2, 6, 21)
  box(fork, 'red', 0, R + 50, 0, 11, 8, 30, 3)
  rod(fork, 'red', 0, R + 62, 0, 7, 22, 'y')
  rod(fork, 'silver', 0, R + 86, 0, 4, 28, 'y')
  for (let y of [52, 73, 76]) rod(fork, 'black', 0, R + y, 0, 6, 2, 'y')
  const basket = tag(group(fork, 12, R + 88, 0), '前篮', [18, 35, 0])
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
      [A + 12, R + 60, 4],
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
      [F - 9, R + 97, 8],
      [F - 2, R + 79, 11],
      [F - 14, R + 68, 7],
      [H + 6, R + 69, 0],
    ],
    1.1,
  )
  let gears = []
  for (let j = 0; j < 3; j++) {
    let g = tag(group(frame, A + j * 35, R, 16), '传动 ' + j, [0, 0, 24])
    gears.push(g)
    mesh(g, part('gear_' + j, gear(j == 1 ? 50 : 20, j == 1 ? 1.57 : 2.08)), j == 1 ? 'dred' : 'black')
    rod(g, 'silver', 0, 0, 0, 4, 6)
  }
  box(frame, 'rubber', A + 35, R, -14, 15, 13, 22, 2)
  box(frame, 'gold', A + 35, R, 1, 14, 12, 9, 1)
  box(frame, 'pcb', A + 35, R, -26, 15, 13, 2)
  rod(frame, 'black', X, R, 0, 11, 40)
  rod(frame, 'silver', X, R, 0, 3, 57)
  // Side plate and bearing bores for the transmission test fixture
  const support = new T.Shape()
  support.absarc(0, 0, 12, pi / 2, pi * 1.5, false)
  support.absarc(70, 0, 12, -pi / 2, pi / 2, false)
  support.closePath()
  for (let x of [0, 35, 70]) hole(support, x, 0, x === 35 ? 1.65 : 2.1)
  for (let x of [12, 58]) for (let y of [-7, 7]) hole(support, x, y, 1.65)
  part('drive_jig', plate(support, 4, 0))
  part('fork_leg', link(50, 5.5, 5, 2.1))
  part('frame_top', link(Math.hypot(L - 52, 9), 5.5, 6))
  part('frame_down', link(Math.hypot(L - 70, 58), 6, 6))
  part('chainstay', link(70, 6, 5, 2.1))
  const legs = []
  for (const s of [-1, 1]) {
    const g = tag(group(body, 0, 0, s * 33), '腿部 ' + s, [0, 0, s * 39])
    const crank = mesh(g, part('crank_' + s, link(P.r, 5, 5, 2.05)), 'black', X, R, -s * 8)
    const up = mesh(g, part('thigh_' + s, link(P.a, 5.4, 5)), 'gold', H, Y, 0)
    const lo = mesh(g, part('shin_' + s, link(P.b, 4.8, 4.5)), 'gold', 0, 0, s * 5)
    const knee = group(g),
      foot = group(g)
    bolt(g, H, Y, s * 4, s)
    bolt(knee, 0, 0, s * 8, s)
    rod(foot, 'silver', 0, 0, 0, 2, 19)
    box(foot, 'black', 0, -3, 0, 17, 3, 12)
    sph(foot, 'gold', 3, 0, 0, 10, 3.4, 6)
    for (let i = -1; i <= 1; i++) sph(foot, 'gold', 10, 0, i * 3.9, 6, 2.6, 2.1)
    bolt(foot, 0, 0, s * 9.8, s, 2.5)
    legs.push({ s, up, lo, knee, foot, crank })
  }
  const belly = tag(group(body, H, Y + 19, 0), '鸟身', [0, 48, -42])
  const shell = sph(belly, 'white', -3, 0, 0, 47, 33, 32)
  for (let j = 0; j < 3; j++) {
    sph(belly, 'white', -43, 4 + j * 7, 0, 23 - j * 2, 6.7, 10).rotation.z = -0.2 - j * 0.13
  }
  const neck = tag(group(body, H + 20, Y + 12, 0), '头颈', [0, 74, 0])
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
  const motor = tag(group(body, H, Y + 20, 0), '动量轮', [0, 22, 51])
  rod(motor, 'black', -4, 0, 0, 22, 29, 'x')
  rod(motor, 'pcb', 14, 0, 0, 23, 2, 'x')
  box(motor, 'silver', 16, 0, 0, 3, 19, 16)
  const fly = group(motor, -19, 0, 0)
  for (let i = 0; i < 2; i++) rod(fly, 'silver', i * 5, 0, 0, 25, 4.4, 'x')
  rod(fly, 'rubber', -3, 0, 0, 17, 3, 'x')
  for (let i = 0; i < 6; i++)
    rod(fly, 'silver', -5, 11 * Math.cos((i * pi) / 3), 11 * Math.sin((i * pi) / 3), 2.1, 2, 'x')
  const shellParts = [belly, neck, ...mov.filter((a) => a[0].name == '翅膀').map((a) => a[0])]
  function pose(S, e, cut) {
    body.rotation.x = S.tilt
    fork.rotation.y = -S.steer
    wheels[0].rotation.z = -S.spin
    wheels[1].rotation.z = -S.frontSpin
    for (let j = 0; j < 3; j++) gears[j].rotation.z = j == 1 ? S.spin * 0.4 + pi / 50 : -S.spin
    fly.rotation.x = S.flyAngle
    for (const { wing, s, len } of arms) {
      let th = S.steer,
        dx = F - H - 17 - 17 * Math.cos(th) - s * 27 * Math.sin(th),
        dz = -17 * Math.sin(th) + s * (27 * Math.cos(th) - 23)
      wing.rotation.y = Math.atan2(s * 4, len) - Math.atan2(dz, dx)
      wing.scale.x = Math.hypot(dx, dz) / Math.hypot(len, 4)
    }
    for (let { s, up, lo, knee, foot, crank } of legs) {
      let ph = -S.spin + (s < 0 ? pi : 0),
        x = X + P.r * Math.cos(ph),
        y = R + P.r * Math.sin(ph),
        dx = x - H,
        dy = y - Y,
        d = Math.hypot(dx, dy),
        a =
          Math.atan2(dy, dx) +
          Math.acos(T.MathUtils.clamp((P.a ** 2 + d * d - P.b ** 2) / (2 * P.a * d), -1, 1)),
        u = H + P.a * Math.cos(a),
        v = Y + P.a * Math.sin(a)
      up.rotation.z = a
      lo.position.set(u, v, s * 5)
      lo.rotation.z = Math.atan2(y - v, x - u)
      knee.position.set(u, v, 0)
      foot.position.set(x, y, 0)
      crank.rotation.z = ph
    }
    for (let [o, p, d] of mov) o.position.copy(p).addScaledVector(new T.Vector3(...d), e)
    for (let o of shellParts)
      o.traverse((m) => {
        if (m.isMesh) {
          m.material.transparent = cut
          m.material.opacity = cut ? 0.12 : 1
          m.material.depthWrite = !cut
          m.castShadow = !cut
        }
      })
  }
  const exporter = new STLExporter()
  function stl(o) {
    let v = exporter.parse(o, { binary: true })
    return new Uint8Array(v.buffer)
  }
  function files() {
    const prev = mov.map(([o]) => o.position.clone()),
      tilt = body.rotation.x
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
  return { root, pose, files, dispose }
}

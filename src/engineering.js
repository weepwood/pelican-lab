// Vehicle frame in mm, positive x towards the front, y up, z across the axles.
export function profile(p, inner = false) {
  const d = inner ? p.wall : 0,
    length = p.shellLength / 2 - d,
    radius = p.shellDia / 2 - d
  const stop = Math.acos(4 / radius)
  return Array.from({ length: 13 }, (_, i) => [
    length * Math.sin((stop * i) / 12),
    radius * Math.cos((stop * i) / 12),
  ])
}
function volume(points) {
  return points.slice(1).reduce((sum, [x, r], i) => {
    const [x0, r0] = points[i]
    return sum + (Math.PI * (x - x0) * (r * r + r * r0 + r0 * r0)) / 3
  }, 0)
}
export function layout(p) {
  const A = -p.base / 2,
    R = p.radius,
    x = A + 45,
    y = R + 105
  const pcb = p.boardInside ? [x + 23, y, 0] : [A - 78, R + 70, 0]
  const pack = [A - 37 + p.packShift, R + 70, 0]
  const shellMass = 2 * (volume(profile(p)) - volume(profile(p, true))) * 1.24e-3
  const items = {}
  const add = (id, label, dimensions, material, source, qty, mass, center, cost) => {
    items[id] = { id, label, dimensions, material, source, qty, mass, center, cost }
  }
  add(
    'shell',
    '鹈鹕分体壳',
    p.shellLength + ' × Ø' + p.shellDia + '，壁厚 ' + p.wall,
    'PLA',
    '两半试印 · 轴向 Ø8 走线孔',
    2,
    shellMass,
    [x, y, 0],
    12,
  )
  add(
    'head',
    '头颈与头盔',
    '头部 Ø44，喙长 66',
    '轻质树脂',
    '空心打印 · 轻量填充',
    1,
    38,
    [x + 53, y + 57, 0],
    15,
  )
  add('wings', '双翼', p.base - 82 + ' 长', 'TPU', '柔性打印 · 端部可动', 2, 16, [x + 61, y + 7, 0], 8)
  add('motor', '平衡电机', 'Ø44 × 23', '铜 / 铝', '无刷云台电机 · 实测 Kt 和相阻', 1, 78, [x + 1, y, 0], 95)
  add('fly', '动量轮', 'Ø50 × 9.4', '铝 / 钢', '定制机加工 · 需动平衡及独立护罩', 1, 62, [x - 17, y, 0], 65)
  add(
    'pcb',
    'PB01 控制板',
    '51.4 × 62 × 1.6，含模块厚 14',
    'FR-4',
    'ESP32-S3-DevKitC-1 · 核实排针间距',
    1,
    29,
    pcb,
    55,
  )
  add('pack', '动力电池', '54 × 16 × 28', '锂电池', '3S 11.1 V · 以实物尺寸为准', 1, p.packMass, pack, 48)
  add('box', '后箱与板架', '68 × 30 × 38', 'PETG', '后轴延伸支架 · 试配', 1, 22, [A - 33, R + 70, 0], 10)
  add(
    'wheel',
    '前后轮',
    'Ø' + 2 * R + ' × 13',
    'TPU / 尼龙',
    '轮芯试印 · 另配胎圈',
    2,
    64 * (R / 50) ** 2,
    [0, R, 0],
    32,
  )
  add('bearing', '轮毂轴承', '4 × 9 × 4', '轴承钢', 'MR94ZZ · 内径 4 mm', 4, 5, [0, R, 0], 12)
  add(
    'drive',
    '驱动减速电机',
    '15 × 13 × 26',
    '钢 / 铜',
    'N20 带编码器 · 定制支架',
    1,
    24,
    [A + 35, R, -25],
    32,
  )
  add(
    'servo',
    '转向舵机',
    '23 × 12 × 23',
    '金属齿 / ABS',
    '9 g 微型舵机 · 核对行程',
    1,
    9,
    [-A - 26, R + 62, 0],
    23,
  )
  add(
    'gear',
    '传动齿轮',
    '模数 1，20 / 50 / 20 齿',
    'POM',
    '中心距 35 · 检查轴孔',
    3,
    17,
    [A + 35, R, 16],
    21,
  )
  add(
    'legs',
    '腿部与曲柄',
    [p.a, p.b, p.r].join(' / ') + ' 孔距',
    'PETG',
    '镜像装配 · M3 轴套',
    6,
    30,
    [x + 32, R + 42, 0],
    16,
  )
  add(
    'frame',
    '车架与紧固件',
    '轴距 ' + p.base,
    '铝 / 尼龙',
    'M3 紧固件 · 按装配图试配',
    1,
    72,
    [0, R + 38, 0],
    38,
  )
  add('fork', '前叉与车把', '叉臂孔距 60', '铝 / 橡胶', '车把宽约 69 · 转轴 Ø8', 1, 21, [-A, R + 60, 0], 13)
  add('basket', '前篮', '32 × 34 × 38', 'PLA', '编织外观试印', 1, 11, [-A + 12, R + 88, 0], 5)
  const list = Object.values(items)
  const mass = list.reduce((a, o) => a + o.mass, 0)
  const center = [0, 1, 2].map((i) => list.reduce((a, o) => a + o.center[i] * o.mass, 0) / mass)
  const front = (center[0] / p.base + 0.5) * 100
  return { items, list, mass, center, front, pcb, pack, x, y, cost: list.reduce((s, o) => s + o.cost, 0) }
}
export function inspect(p) {
  const { pcb, pack, x, y } = layout(p),
    R = p.radius,
    A = -p.base / 2
  const rows = []
  const check = (label, gap, at = '') => rows.push({ label, gap, at })
  // Inner radius on each conical segment, accounting for the inscribed 48-gon.
  const curve = profile(p, true)
  const cavity = (ax) => {
    const i = curve.findIndex(([d]) => d >= ax)
    if (i < 0) return -(ax - curve.at(-1)[0])
    if (!i) return curve[0][1] * Math.cos(Math.PI / 48)
    const [a, b] = curve[i - 1],
      [c, d] = curve[i]
    return (b + ((d - b) * (ax - a)) / (c - a)) * Math.cos(Math.PI / 48)
  }
  check('飞轮扫掠 / 壳内壁', Math.min(cavity(21.7) - 25, cavity(24) - 17))
  check('护罩 / 壳内壁', cavity(21.7) - 26.6)
  check('动量轮 / 护罩', 26 - 25)
  check('轴承 / 轮芯端面', 5.1 - 2 - 3)
  check('轴承 / 前叉内面', 12 - 4.2 - 5.1 - 2)
  check('叉桥 / 胎顶', 60 - 4 - R)
  check('平衡电机 / 壳内壁', cavity(12.5) - 22)
  check('飞轮 / 电机端面', 12.3 - 10.5)
  if (p.boardInside) {
    check('板卡远角 / 壳内壁', cavity(30) - Math.hypot(25.7, 31))
    check('板卡 / 电机端面', 16 - 12.5)
    check('USB 直插 / 壳内壁', cavity(30) - Math.hypot(31 + 20, 6), '预留 20 mm，需另开插口')
    check('板端排线 / 壳内壁', cavity(30) - Math.hypot(25.7 + 6, 11))
  } else {
    check('板卡 / 后箱', Math.abs(pcb[0] - (A - 33)) - 7 - 34)
    check('USB 直插 / 后箱', Math.abs(pcb[0] - (A - 33)) - 7 - 34, '沿 −Z 预留 20 mm')
    check('排线 / 箱盖', 88 - 85 - 0.58, '不计穿线端')
    check('板卡 / 后轮', Math.abs(pcb[0] - A) - 7 - R)
  }
  check('电池 / 箱内壁', Math.min(31 - 27 - Math.abs(pack[0] - A + 33), 9.5 - 8, 16 - 14))
  check('后箱 / 后轮', 55 - R)
  const outer = profile(p)
  // Backmost shell point at the top of the rear rack.
  const j = outer.findIndex(([, r]) => r < 20),
    [x0, r0] = outer[j - 1],
    [x1, r1] = outer[j]
  check('后箱 / 鸟身', x - (x0 + ((20 - r0) * (x1 - x0)) / (r1 - r0)) - (A + 1))
  check('腿部伸展', p.a + p.b - Math.hypot(22, 86) - p.r)
  let thigh = Infinity,
    thighAt = ''
  let ground = Infinity,
    tire = Infinity,
    where = '',
    at = ''
  for (let angle = 0; angle < 360; angle += 5)
    for (const s of [-1, 1]) {
      const phase = (angle * Math.PI) / 180 + (s < 0 ? Math.PI : 0)
      const fx = A + 70 + p.r * Math.cos(phase),
        fy = R + p.r * Math.sin(phase)
      const mark = (s < 0 ? '左' : '右') + '脚 · 曲柄 ' + angle + '°'
      const dx = fx - (A + 48),
        dy = fy - (R + 86),
        d = Math.hypot(dx, dy)
      const theta =
        Math.atan2(dy, dx) + Math.acos(Math.min(1, (p.a * p.a + d * d - p.b * p.b) / (2 * p.a * d)))
      for (let k = 0; k <= 20; k++) {
        const sx = 3 + (p.a * Math.cos(theta) * k) / 20,
          sy = -19 + (p.a * Math.sin(theta) * k) / 20
        // Lower bound on centreline separation from the enclosing ellipsoid,
        // using the smaller semi-axis to convert normalized distance to mm.
        const gap =
          ((Math.hypot((2 * sx) / p.shellLength, (2 * sy) / p.shellDia, 70 / p.shellDia) - 1) *
            Math.min(p.shellLength, p.shellDia)) /
            2 -
          5.4
        if (gap < thigh) {
          thigh = gap
          thighAt = mark
        }
      }
      if (fy - 4.5 < ground) {
        ground = fy - 4.5
        at = mark
      }
      for (const steer of [-p.maxSteer, 0, p.maxSteer]) {
        const t = (steer * Math.PI) / 180
        // Foot enclosed by a 15 mm sphere. Distance to tilted wheel torus.
        const dx = fx + 4 + A,
          dz = s * 35
        const radial = Math.hypot(dx * Math.cos(t) + dz * Math.sin(t), fy - R)
        const gap = Math.hypot(radial - (R - 4.8), dz * Math.cos(t) - dx * Math.sin(t)) - 6.4 - 15
        if (gap < tire) {
          tire = gap
          where = mark + ' · 舵角 ' + steer + '°'
        }
      }
    }
  check('大腿包络 / 鸟身', thigh, thighAt)
  check('双脚 / 前轮', tire, where)
  check('踏板 / 地面', ground, at)
  return rows
}
export function bom(p) {
  return (
    '\ufeff部件,尺寸 mm,材料,选型参考,数量,合计 g,重心 X mm,重心 Y mm,重心 Z mm,估算合计 CNY\n' +
    layout(p)
      .list.map((o) =>
        [o.label, o.dimensions, o.material, o.source, o.qty, o.mass.toFixed(2), ...o.center, o.cost].join(
          ',',
        ),
      )
      .join('\n')
  )
}

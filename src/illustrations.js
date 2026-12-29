// Self-contained component illustrations. Pin numbers are taken from the
// board outline. Decorative copper is not a fabrication drawing.
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const rect = (x, y, w, h, c, r = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const disc = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const label = (x, y, s, c = '#fff', n = 9) =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-family="Consolas,Microsoft YaHei,sans-serif" font-size="${n}">${s}</text>`
const gold = '#f0bc66',
  ink = '#142d34',
  dark = '#151f2a',
  silver = '#a3b3bd'
const drill = (x, y, r = 4) => disc(x, y, r, gold) + disc(x, y, r * 0.55, ink)
const pins = (n, x, y, dx = 15) => many(n, (i) => drill(x + dx * i, y))
const chip = (x, y, n, code = '') =>
  `<g transform="translate(${x} ${y})">` +
  many(
    4,
    (j) =>
      `<g transform="rotate(${90 * j})">` +
      many(10, (k) => rect(n * (k / 10 - 0.48), -n * 0.6, n * 0.055, n * 0.15, silver, 0)) +
      '</g>',
  ) +
  rect(-n / 2, -n / 2, n, n, dark, 3) +
  disc(-n * 0.38, -n * 0.38, n * 0.04, '#b2bdbe') +
  label(0, n * 0.045, code, '#d6e2e7', n * 0.145) +
  '</g>'
const cap = (x, y) => rect(x, y, 12, 6, '#c6d1d5') + rect(x + 2, y, 8, 6, '#c59a68')
const usb = (y) =>
  rect(388, y, 42, 44, '#192937', 4) +
  rect(390, y, 42, 42, '#bcc9d1', 3) +
  rect(395, y + 3, 35, 7, '#e6eaeb') +
  rect(400, y + 15, 10, 3, '#6a7981') +
  rect(400, y + 24, 10, 3, '#6a7981') +
  rect(428, y + 3, 5, 37, '#748691')
const mod = () =>
  rect(50, 43, 146, 104, '#152935', 3) +
  '<path d="M59 56v74h10V60h10v70h10V60h10v70h10V55" stroke="#cb9c50" stroke-width="3" fill="none"/>' +
  many(2, (k) => many(14, (i) => rect(94 + i * 7.5, 41 + k * 104, 4, 5, gold))) +
  rect(86, 48, 108, 94, '#899ba5', 5) +
  rect(87, 48, 106, 90, '#d1dbe0', 4) +
  '<path d="M87 50h105L87 111Z" fill="#e7eef1" opacity=".6"/>' +
  label(140, 83, 'ESP32-S3', '#334b55', 15) +
  label(140, 99, 'WROOM-1', '#475e65', 11) +
  label(140, 121, 'CE  ▦  Ⓡ', '#7b8b92', 11)
const board = () =>
  rect(86, 24, 342, 147, '#0b292c', 6) +
  rect(86, 21, 342, 147, '#184644', 6) +
  many(
    8,
    (i) =>
      `<path d="M190 ${60 + 9 * i}h${18 + i * 5}l25 ${i < 4 ? -20 : 20}h95" stroke="#32625a" stroke-width="1.4" fill="none"/>`,
  ) +
  pins(22, 93, 28, 14.3) +
  pins(22, 93, 161, 14.3) +
  mod() +
  chip(310, 95, 43, 'USB') +
  chip(223, 75, 25) +
  many(4, (j) => cap(214 + j * 15, 109) + cap(214 + j * 15, 120) + cap(273 + j * 14, 57)) +
  many(
    2,
    (j) =>
      rect(345, 45 + j * 67, 29, 29, silver, 3) +
      disc(359.5, 59 + j * 67, 10, dark) +
      label(359, 84 + j * 23, j ? 'BOOT' : 'RST', '#e8f2ef', 7),
  ) +
  many(2, (j) => rect(255, 66 + 20 * j, 13, 14, dark) + cap(277, 84 + j * 16)) +
  rect(225, 130, 14, 10, '#e7c689') +
  disc(232, 135, 3, '#ff8060') +
  usb(43) +
  usb(106) +
  label(310, 136, 'DevKitC-1', '#c9dfdd', 9) +
  [
    '3V3  3V3  RST   4    5    6    7   15   16   17   18    8    3   46    9   10   11   12   13   14   5V   G',
    ' G   TX   RX    1    2   42   41   40   39   38   37   36   35   0   45   48   47   21   20   19   G    G',
  ]
    .map((row, j) =>
      row
        .trim()
        .split(/ +/)
        .map((v, i) => label(93 + i * 14.3, j ? 38 : 153, v, '#ecf4e4', 7))
        .join(''),
    )
    .join('')
function device(a) {
  const bg = a === 'bridge' ? '#613b80' : a === 'imu' ? '#225db4' : '#08746d'
  if (a === 'dev') return board()
  if (a === 'module') return '<g transform="translate(70 -36) scale(1.4)">' + mod() + '</g>'
  if (a === 'chip' || a === 'uart') return chip(240, 95, 120, a === 'uart' ? 'CP2102N' : 'IC')
  if (a === 'tssop' || a === 'lga')
    return (
      many(7, (i) => rect(165 + i * 23, 12, 10, 165, silver)) +
      rect(150, 38, 180, 114, dark, 5) +
      disc(163, 51, 5, silver) +
      label(240, 102, a === 'tssop' ? 'AS5048A' : 'ICM-42688-P', '#e8ecee', 17)
    )
  if (a === 'ldo')
    return (
      rect(198, 9, 84, 65, silver) +
      many(3, (i) => rect(178 + i * 54, 118, 16, 62, silver)) +
      rect(155, 48, 170, 87, ink, 6) +
      label(240, 100, 'SGM2212', '#e8ecee', 22)
    )
  if (a === 'led')
    return (
      rect(158, 14, 164, 164, '#bbc8cc', 8) +
      rect(161, 17, 158, 158, '#eef1ef', 8) +
      disc(240, 96, 64, '#e3dbbd') +
      disc(215, 112, 15, '#df6955') +
      disc(265, 112, 15, '#2cab84') +
      disc(240, 70, 15, '#5586ea')
    )
  if (a === 'cutoff')
    return (
      rect(154, 108, 172, 55, ink, 8) +
      rect(186, 65, 108, 46, '#a62516') +
      rect(137, 90, 206, 25, '#fac83c', 5) +
      rect(162, 26, 156, 47, '#bb2612', 14) +
      rect(165, 21, 150, 36, '#eb4929', 14) +
      label(240, 46, 'STOP', '#fff', 20)
    )
  if (a === 'interlock')
    return (
      many(3, (i) => rect(154 + i * 76, 121, 18, 53, silver)) +
      rect(124, 62, 228, 89, ink, 6) +
      rect(154, 51, 20, 13, '#f45c3c') +
      '<path d="M325 59L142 33" stroke="#90a7b1" stroke-width="9"/>' +
      [146, 330].map((x) => drill(x, 102, 12)).join('')
    )
  if (a === 'stand')
    return (
      [135, 345]
        .map(
          (x) =>
            rect(x - 44, 151, 88, 20, ink, 3) +
            rect(x - 13, 40, 26, 111, silver) +
            rect(x - 30, 27, 60, 31, ink) +
            drill(x, 42, 9),
        )
        .join('') + rect(180, 150, 120, 12, silver)
    )
  if (a === 'guard')
    return (
      disc(240, 95, 87, ink) +
      disc(240, 95, 76, '#dde9ec') +
      many(13, (i) => {
        const x = (i - 6) * 11,
          y = Math.sqrt(72 ** 2 - x * x)
        return rect(237 + x, 95 - y, 6, 2 * y, ink, 3)
      })
    )
  if (a === 'usb' || a === 'harness')
    return (
      (a === 'usb' ? [ink] : [ink, '#d24c30', '#d6a229', '#147e82'])
        .map(
          (c, i) =>
            '<path d="M118 ' +
            (82 + i * 10) +
            ' C235 242 241 -55 362 ' +
            (82 + i * 10) +
            '" fill="none" stroke="' +
            c +
            '" stroke-width="' +
            (a === 'usb' ? 15 : 7) +
            '"/>',
        )
        .join('') +
      [0, 1]
        .map(
          (i) =>
            '<g transform="translate(' +
            (i ? 480 : 0) +
            ' 0) scale(' +
            (i ? -1 : 1) +
            ' 1)">' +
            rect(56, 72, 47, 39, silver) +
            rect(82, 62, 56, 59, ink, 7) +
            rect(88, 67, 44, 6, '#59727e') +
            '</g>',
        )
        .join('')
    )
  if (a === 'passive')
    return many(
      2,
      (j) =>
        rect(107, 58 + 67 * j, 266, 5, silver) +
        rect(152, 41 + 67 * j, 176, 40, '#dbc28e', 11) +
        ['#88381a', ink, '#b34031', gold].map((c, i) => rect(176 + i * 38, 41 + 67 * j, 12, 40, c)).join(''),
    )
  if (a === 'charger')
    return (
      rect(116, 39, 216, 119, dark, 12) +
      [64, 110].map((y) => rect(332, y, 50, 13, silver)).join('') +
      disc(148, 71, 6, '#4ae4ae') +
      many(5, (i) => rect(172 + 24 * i, 113, 10, 25, '#49606f'))
    )
  if (a === 'basket' || a === 'box')
    return (
      rect(137, 44, 206, 122, a === 'box' ? '#be4931' : '#e9a024', 14) +
      many(4, (i) => rect(132, 62 + i * 26, 216, 10, a === 'box' ? '#ec6e4b' : gold, 4)) +
      rect(124, 28, 232, 24, a === 'box' ? '#ed6748' : '#ffc54c', 8) +
      (a === 'box' ? rect(220, 40, 40, 29, ink, 4) : '')
    )
  if (a === 'head')
    return (
      rect(173, 82, 62, 96, '#c1d0db', 22) +
      disc(204, 80, 60, '#d4e0e8') +
      '<path d="M136 66Q201 -52 276 66Z" fill="#255cc3"/><path d="M246 86Q333 66 381 89Q321 164 245 107Z" fill="#e49b22"/>' +
      rect(133, 58, 150, 11, '#204896', 5) +
      disc(226, 85, 12, ink) +
      disc(223, 82, 4, '#fff')
    )
  if (a === 'wings')
    return many(
      2,
      (i) =>
        '<path transform="translate(0 ' +
        i * 73 +
        ')" d="M99 29Q179 -12 382 92Q170 96 111 63Z" fill="#d3e2e9" stroke="#9eb5c1" stroke-width="4"/>',
    )
  if (['bridge', 'foc', 'mag', 'imu', 'buck', 'carrier'].includes(a))
    return (
      rect(130, 23, 220, 150, '#13443f', 9) +
      rect(130, 18, 220, 150, bg, 9) +
      many(
        2,
        (j) =>
          pins(12, 157, 29 + j * 128) +
          disc(142, 29 + j * 128, 6, '#dfc588') +
          disc(338, 29 + j * 128, 6, '#dfc588'),
      ) +
      (a === 'carrier'
        ? pins(22, 148, 54, 8.7) + pins(22, 148, 132, 8.7) + label(238, 96, 'PB-01', '#d3e9da', 21)
        : chip(230, 95, 58, a === 'imu' ? 'IMU' : a === 'mag' ? 'SPI' : a === 'bridge' ? 'H BR' : 'PWM') +
          many(5, (i) => cap(177, 59 + i * 16) + cap(278, 59 + i * 16)) +
          (a === 'buck'
            ? disc(306, 92, 27, dark) + disc(306, 92, 20, silver)
            : many(4, (i) => rect(300, 54 + i * 21, 18, 12, dark))))
    )
  if (a === 'gear' || a === 'ring' || a === 'wheel') {
    const n = a === 'gear' ? 24 : 12
    return (
      disc(240, 95, 79, ink) +
      disc(240, 95, 69, silver) +
      disc(240, 95, 61, '#ecf4f5') +
      many(
        n,
        (i) =>
          `<g transform="rotate(${(i * 360) / n} 240 95)">` +
          (a === 'gear'
            ? rect(235, 7, 10, 17, ink)
            : a === 'wheel'
              ? rect(237, 31, 6, 62, ink)
              : disc(240, 42, 8, '#728898')) +
          '</g>',
      ) +
      disc(240, 95, 46, a === 'wheel' ? ink : '#899ca4') +
      disc(240, 95, 23, '#dae5e9')
    )
  }
  if (a === 'motor')
    return (
      rect(105, 87, 269, 17, silver) +
      rect(150, 24, 165, 143, ink, 9) +
      rect(175, 20, 118, 151, '#425665', 8) +
      many(9, (i) => rect(151, 32 + i * 15, 29, 7, '#ca7942')) +
      rect(306, 33, 16, 125, dark, 4) +
      rect(322, 60, 9, 70, silver)
    )
  if (a === 'drive')
    return (
      rect(112, 53, 177, 90, '#889da7', 12) +
      rect(117, 59, 167, 62, '#cbd6db', 10) +
      rect(117, 65, 170, 14, '#ecf1f2', 7) +
      rect(271, 48, 62, 100, gold, 5) +
      rect(277, 52, 49, 92, '#b77a2d', 3) +
      many(4, (i) => disc(286 + (i % 2) * 30, 62 + Math.floor(i / 2) * 72, 5, dark)) +
      rect(333, 80, 12, 30, silver) +
      rect(345, 87, 54, 16, '#617783') +
      rect(105, 53, 14, 90, ink, 3)
    )
  if (a === 'pack' || a === 'servo')
    return (
      rect(125, 43, 230, 110, a === 'pack' ? '#283d5d' : '#265ba9', 9) +
      rect(134, 48, 212, 15, '#ffffff23', 6) +
      rect(157, 43, 15, 110, gold) +
      rect(306, 43, 15, 110, gold) +
      label(240, 105, a === 'pack' ? 'PB–01' : 'SERVO', '#dcecf7', 18)
    )
  if (a === 'shell')
    return '<ellipse cx="240" cy="95" rx="111" ry="77" fill="#a0b8c6"/><ellipse cx="240" cy="89" rx="108" ry="73" fill="#d2e1e7"/><path d="M240 16Q198 89 240 162" stroke="#90abba" fill="none" stroke-width="3"/>'
  if (a === 'pins')
    return (
      rect(109, 66, 262, 53, ink, 5) +
      many(12, (i) => rect(117 + i * 21, 43, 7, 106, gold, 1) + rect(117 + i * 21, 67, 7, 53, '#bac3ca'))
    )
  if (a === 'rod')
    return (
      rect(76, 81, 328, 28, '#617781', 9) +
      rect(76, 85, 328, 11, '#d3dee4', 4) +
      rect(102, 73, 18, 44, ink) +
      rect(366, 73, 18, 44, ink)
    )
  return (
    rect(103, 60, 274, 75, '#b8572a', 33) +
    rect(103, 51, 274, 75, '#e9932d', 33) +
    [139, 340].map((x) => drill(x, 88, 22)).join('')
  )
}
export function art(a, small = false) {
  return (
    '<svg aria-hidden="true" viewBox="' +
    (small ? '36 0 408 190' : '0 0 480 190') +
    '">' +
    device(a) +
    '</svg>'
  )
}
export function devDiagram() {
  return `<svg role="img" aria-label="ESP32-S3-DevKitC-1 尺寸示意图，排针中心距 22.86 毫米" viewBox="0 0 680 282">
 <g transform="translate(80 49)">${board()}</g>
 <g stroke="#19817b" stroke-width="1" fill="none">
 <path d="M166 223v33m342-33v33M166 248h342M162 252l8-8m334 8 8-8M514 70h60m-60 147h60m-7-147v147m-4-143 8-8m-8 155 8-8"/>
 <path d="M197 93V36H64M440 111V33h80M152 77H87v40m0 54v39h65" stroke-dasharray="3 2"/>
 </g>
 ${disc(197, 93, 3, '#0a8277') + disc(440, 111, 3, '#0a8277') + label(119, 26, 'PCB 天线', '#43646a', 13) + label(480, 24, '复位按键', '#43646a', 13) + label(338, 269, '62.74 mm', '#07675f', 15) + label(614, 149, '25.40 mm', '#07675f', 14) + label(88, 139, '排针中心距', '#43646a', 12) + label(88, 157, '22.86 mm', '#07675f', 13)}
 </svg>`
}
// Orthographic preview of the actual millimetre STL, with painter-sorted
// faces and a shallow oblique view to show bores and plate thickness.
export function drawPart(canvas, bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const faces = []
  let l = Infinity,
    r = -Infinity,
    t = Infinity,
    b = -Infinity
  for (let i = 84; i < bytes.length; i += 50) {
    const f = (j) => d.getFloat32(i + j * 4, true)
    const pts = [3, 6, 9].map((j) => {
      const x = f(j),
        y = f(j + 1),
        z = f(j + 2)
      const a = 0.972 * x + 0.235 * y,
        v = 0.235 * x - 0.972 * y
      const h = 0.91 * v - 0.415 * z
      l = Math.min(l, a)
      r = Math.max(r, a)
      t = Math.min(t, h)
      b = Math.max(b, h)
      return [a, h, 0.91 * z + 0.415 * v]
    })
    const light = 55 + Math.round(20 * f(2) + 12 * f(1) - 13 * f(0))
    faces.push([pts.reduce((n, p) => n + p[2], 0), pts, 'hsl(178 43% ' + (light - 28) + '%)'])
  }
  const w = 1320,
    h = 540,
    s = Math.min((w - 100) / (r - l), (h - 78) / (b - t))
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.translate(w / 2, h / 2)
  ctx.scale(s, s)
  ctx.translate(-(l + r) / 2, -(t + b) / 2)
  ctx.lineWidth = 0.75 / s
  ctx.lineJoin = 'round'
  for (const [, pts, c] of faces.sort((a, b) => a[0] - b[0])) {
    ctx.beginPath()
    for (const [x, y] of pts) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.strokeStyle = ctx.fillStyle = c
    ctx.fill()
    ctx.stroke()
  }
}

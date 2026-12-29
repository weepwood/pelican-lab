import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const save = (n, d) => fs.writeFileSync(new URL(n, import.meta.url), d)
const pins = {
  '三相 PWM / 使能': '4, 5, 6 / 7',
  '相电流 A、B': '1, 2',
  '有刷 IN1 / IN2': '15, 16',
  '有刷 nSLEEP': '14',
  '舵机 PWM': '17',
  '后轮编码器 A、B': '18, 8',
  'SPI 时钟 / MOSI / MISO': '12, 11, 13',
  'IMU / 磁编片选': '9 / 10',
  '联锁 / 故障输入': '42 / 41',
}
save('pins.json', JSON.stringify(pins, null, 2))
const wrap = (s, w = 860, h = 505) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
  w +
  ' ' +
  h +
  '" font-family="Arial,Microsoft YaHei,sans-serif">' +
  s +
  '</svg>'
let svg = '<rect width="860" height="505" rx="16" fill="#f3f7f8"/>'
function label(x, y, s, size = 14, c = '#203943', anchor = 'middle') {
  return (
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" text-anchor="' +
    anchor +
    '" font-size="' +
    size +
    '">' +
    s +
    '</text>'
  )
}
function box(x, y, w, h, t, sub, dark = false) {
  return (
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="' +
    (dark ? '#116963' : 'white') +
    '" rx="8" stroke="#bfd4d4"/>' +
    label(x + w / 2, y + h / 2 - 4, t, 16, dark ? 'white' : '#142f32') +
    label(x + w / 2, y + h / 2 + 20, sub, 13, dark ? '#bde8df' : '#546c7b')
  )
}
svg += box(310, 50, 240, 298, 'ESP32-S3', 'DevKitC-1 · 3.3 V', true)
for (let [i, x] of [0, 1].entries())
  for (let j = 0; j < 3; j++) {
    let [t, sub, net] = [
      ['ICM-42688-P', '车身姿态 · 3.3 V', 'SPI / CS 9'],
      ['AS5048A', '转子位置 · 3.3 V', 'SPI / CS 10'],
      ['安全联锁', 'KEY 低有效 · nFAULT 低有效', '42 / 41'],
      ['三相 FOC → 动量轮', 'PWM 4,5,6 · EN 7 · IA/IB 1,2', 'PWM / ADC'],
      ['DRV8833 → N20', 'IN 15,16 · nSLEEP 14', 'AB 18,8'],
      ['前叉舵机', '独立 5 V 支路 · 位置控制', 'PWM 17'],
    ][i * 3 + j]
    let y = 50 + 112 * j
    svg +=
      box(i ? 636 : 18, y, 206, 74, t, sub) +
      '<path stroke="#138d85" stroke-width="2" d="M' +
      (i ? 550 : 224) +
      ' ' +
      (y + 38) +
      'h86"/>' +
      label(i ? 593 : 267, y + 29, net, 12)
  }
svg +=
  label(430, 26, 'SPI 共享总线　SCK 12　MOSI 11　MISO 13　·　所有逻辑口共地') +
  box(18, 390, 210, 72, '电池 → 保险 → 急停', '受保护的 3S 电源') +
  box(254, 390, 172, 72, '原电压支路', 'FOC · 回生保护') +
  box(451, 390, 166, 72, '6 V 降压', '后驱 H 桥') +
  box(641, 390, 201, 72, '独立稳压供电', '主控与舵机分别供电') +
  '<path d="M123 390V373H741V390M340 373V390M534 373V390" fill="none" stroke="#e18631" stroke-width="2"/>' +
  label(430, 490, '动力回流独立布线 · EN 和 nSLEEP 应在驱动板下拉 · 硬件急停独立切断动力', 13, '#9a521a')
save('wiring.svg', wrap(svg))
const left = [
  '3V3',
  '3V3',
  'RESET',
  'U',
  'V',
  'W',
  'EN_FOC',
  'IN1',
  'IN2',
  'STEER',
  'EA',
  'EB',
  '',
  '',
  'CS_IMU',
  'CS_MAG',
  'MOSI',
  'SCK',
  'MISO',
  'nSLEEP',
  '',
  'GND',
]
const right = ['GND', '', '', 'IA', 'IB', 'KEY', 'nFAULT', ...Array(13).fill(''), 'GND', 'GND']
// DevKitC-1 v1.1, 25.40 mm outline with each header 1.27 mm inboard.
const xL = 14.27,
  xR = 37.13
let groups = [
  ['J1', xL, 0, left],
  ['J2', xR, 0, right],
  ['J3', 4, 3, left.slice(3, 7)],
  ['J4', 4, 7, left.slice(7, 12)],
  ['J5', 4, 14, left.slice(14, 20)],
  ['J6', 47.4, 3, right.slice(3, 7)],
  ['J7', 4, 0, ['3V3', '3V3']],
  ['J8', 47.4, 20, ['GND', 'GND']],
  ['J9', 4, 21, ['GND']],
]
const nets = ['', ...new Set([...left, ...right].filter(Boolean))]
let pcb =
  '(kicad_pcb (version 20211014) (generator pcbnew) (general (thickness 1.6)) (paper "A4") (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (36 "B.SilkS" user "b.silkscreen") (37 "F.SilkS" user "f.silkscreen") (44 "Edge.Cuts" user)) (setup (pad_to_mask_clearance 0))\n'
pcb += nets.map((s, i) => '(net ' + i + ' "' + s + '")').join('\n')
let lines = [],
  pads = [],
  layout =
    '<rect x="98" y="12" rx="4" width="514" height="620" fill="#11635a"/><rect x="211" y="42" width="288" height="568" fill="#114e49" stroke="#94c1be"/>' +
    label(355, 307, 'PB-01', 25, 'white') +
    label(355, 337, 'DevKitC-1', 17, '#b1dcd6') +
    label(355, 586, 'USB ↓', 16, 'white')
const Y = (i) => +(4 + i * 2.54).toFixed(2)
const l = (n, a, b, c, d, layer = 'F.Cu') => {
  lines.push([n, a, b, c, d, layer])
  pcb +=
    '\n(segment (start ' +
    a +
    ' ' +
    b +
    ') (end ' +
    c +
    ' ' +
    d +
    ') (width 0.32) (layer "' +
    layer +
    '") (net ' +
    nets.indexOf(n) +
    '))'
  layout +=
    '<line x1="' +
    (98 + a * 10) +
    '" y1="' +
    (12 + b * 10) +
    '" x2="' +
    (98 + c * 10) +
    '" y2="' +
    (12 + d * 10) +
    '" stroke="' +
    (layer == 'F.Cu' ? '#edb652' : '#82ccf3') +
    '" stroke-width="3"/>'
}
for (let [id, x, i, ns] of groups.slice(2))
  ns.forEach((n, j) => l(n, x, Y(i + j), x < xL ? xL : xR, Y(i + j)))
l('3V3', xL, Y(0), xL, Y(1), 'B.Cu')
l('GND', xR, Y(0), 34, Y(0), 'B.Cu')
l('GND', 34, Y(0), 34, Y(20), 'B.Cu')
l('GND', 34, Y(20), xR, Y(20), 'B.Cu')
l('GND', xR, Y(20), xR, Y(21), 'B.Cu')
l('GND', xL, Y(21), xR, Y(21), 'B.Cu')
let csv = ['Connector,Pin,Signal,x_mm,y_mm'],
  schem =
    'EESchema Schematic File Version 4\nLIBS:PB01-cache\nEELAYER 29 0\nEELAYER END\n$Descr A4 11693 8268\nSheet 1 1\nTitle "PB-01 Logic Carrier"\n$EndDescr\n',
  lib = 'EESchema-LIBRARY Version 2.4\n#encoding utf-8\n'
let defined = new Set()
for (let [id, x, i, ns] of groups) {
  let count = ns.length,
    ref = 'HDR_' + count,
    num = Number(id.slice(1)),
    sx = 1500 + ((num - 1) % 3) * 3400,
    sy = 700 + Math.floor((num - 1) / 3) * 2400
  if (!defined.has(ref)) {
    lib +=
      '#\n# ' +
      ref +
      '\n#\nDEF ' +
      ref +
      ' J 0 40 Y Y 1 F N\nF0 "J" -100 150 50 H V C CNN\nF1 "' +
      ref +
      '" 200 150 50 H V C CNN\nDRAW\nS -100 50 100 ' +
      (-count * 100 + 50) +
      ' 0 1 10 f\n' +
      ns
        .map((_, k) => 'X P' + (k + 1) + ' ' + (k + 1) + ' 300 ' + -k * 100 + ' 200 L 40 40 1 1 P')
        .join('\n') +
      '\nENDDRAW\nENDDEF\n'
    defined.add(ref)
  }
  schem +=
    '$Comp\nL PB01:' +
    ref +
    ' ' +
    id +
    '\nU 1 1 61ABCD0' +
    num +
    '\nP ' +
    sx +
    ' ' +
    sy +
    '\nF 0 "' +
    id +
    '" H ' +
    sx +
    ' ' +
    (sy - 160) +
    ' 50  0000 C CNN\nF 1 "' +
    ref +
    '" H ' +
    sx +
    ' ' +
    (sy - 85) +
    ' 50  0000 C CNN\n\t1    ' +
    sx +
    ' ' +
    sy +
    '\n\t1    0    0    -1\n$EndComp\n'
  pcb +=
    '\n(footprint "PB01:' +
    ref +
    '" (layer "F.Cu") (at ' +
    x +
    ' ' +
    Y(i) +
    ') (attr through_hole) (fp_text reference "' +
    id +
    '" (at ' +
    (x > 25 ? -3 : 3) +
    ' 0) (layer "F.SilkS") (effects (font (size 1 1)(thickness 0.15)))) (fp_text value "' +
    ref +
    '" (at 0 -2) (layer "F.SilkS") hide (effects (font (size 1 1)(thickness 0.15))))'
  ns.forEach((n, k) => {
    let y = Y(i + k),
      px = 98 + x * 10,
      py = 12 + y * 10
    pads.push([n, x, y])
    schem += n
      ? 'Text Label ' + (sx + 300) + ' ' + (sy + k * 100) + ' 0    50   ~ 0\n' + n + '\n'
      : 'NoConn ~ ' + (sx + 300) + ' ' + (sy + k * 100) + '\n'
    pcb +=
      '\n(pad "' +
      (k + 1) +
      '" thru_hole ' +
      (k ? 'circle' : 'rect') +
      ' (at 0 ' +
      (k * 2.54).toFixed(2) +
      ') (size 1.7 1.7) (drill 1) (layers "*.Cu" "*.Mask") ' +
      (n ? '(net ' + nets.indexOf(n) + ' "' + n + '")' : '') +
      ')'
    layout +=
      '<circle cx="' +
      px +
      '" cy="' +
      py +
      '" r="8" fill="#f5d192"/><circle cx="' +
      px +
      '" cy="' +
      py +
      '" r="4.5" fill="#113037"/>'
    if (num > 2) layout += label(x < 10 ? 86 : 625, py + 5, n, 14, '#173840', x < 10 ? 'end' : 'start')
    if (!k) layout += label(px + (x > 25 ? -28 : 28), py - 5, id, 13, 'white')
    csv.push([id, k + 1, n, x, y].join(','))
  })
  pcb += ')'
}
pcb += '\n(gr_rect (start 0 0)(end 51.4 62)(layer "Edge.Cuts")(width 0.1)(fill none)))'
save('PB01.kicad_pcb', pcb)
save('PB01.sch', schem + '$EndSCHEMATC\n')
save('PB01-cache.lib', lib + '#End Library\n')
save(
  'sym-lib-table',
  '(sym_lib_table (lib (name "PB01")(type "Legacy")(uri "${KIPRJMOD}/PB01-cache.lib")(options "")(descr "")))',
)
save('header.csv', csv.join('\n'))
save('layout.svg', wrap(layout, 728, 650))
for (let [n, x, y] of pads)
  for (let [m, a, b, c, d] of lines)
    if (
      n !== m &&
      Math.hypot(
        x - Math.max(Math.min(x, Math.max(a, c)), Math.min(a, c)),
        y - Math.max(Math.min(y, Math.max(b, d)), Math.min(b, d)),
      ) < 1.3
    )
      throw Error('collision ' + n + ' ' + m)

import { shafts, angles, ratio } from './transmission.js'

// A vector drawing uses the same centres and phases as the assembly.
// Circles are pitch lines, not outside diameters.
export function diagram(spin = 0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 310 152" role="img" aria-label="行驶电机通过二十齿小齿轮驱动后轴四十齿大齿轮，再经三十齿惰轮带动四十齿曲柄齿轮">
  <rect width="310" height="152" fill="#f3f7f9" rx="12"/>
  ${shafts
    .map(({ x, y, n }, i) => {
      const color = ['#b96a07', '#067c73', '#b54934', '#26456a'][i]
      const cx = 79 + x * 2.2,
        cy = 80 - y * 2.2
      return `<g transform="translate(${cx} ${cy})">
      <g transform="rotate(${(-angles(spin)[i] * 180) / Math.PI})" id="pitch${i}">
      <circle r="${n * 1.1 - 2}" fill="${color}" fill-opacity=".075" stroke="${color}" stroke-width="4" stroke-dasharray="${(Math.PI * (n * 1.1 - 2)) / n} ${(Math.PI * (n * 1.1 - 2)) / n}"/>
      <path d="M0 0H${n * 0.95}" stroke="${color}" stroke-width="2.6"/></g>
      <circle r="${i === 0 ? 14 : 19}" fill="${color}"/><text y="4" fill="white" font-size="12" text-anchor="middle" font-weight="600">${n}T</text></g>`
    })
    .join('')}
  <g fill="#334956" font-size="12" text-anchor="middle"><text x="26" y="13">电机</text><text x="79" y="142">后轮</text><text x="156" y="142">惰轮</text><text x="233" y="142">踏板</text><text x="228" y="20">模数 1 · 总减速 2∶1</text></g></svg>`
}
export function updateDrive(s, p) {
  const $ = (id) => document.getElementById(id)
  if (!$('driveState')) return
  const theta = angles(s.spin)
  theta.forEach((a, i) => $('pitch' + i).setAttribute('transform', 'rotate(' + (-a * 180) / Math.PI + ')'))
  const rpm = (s.axle * 30) / Math.PI
  const state = s.fall
    ? '保护触发 · 末帧'
    : Math.abs(s.slip) > 0.005
      ? '后轮打滑'
      : !p.driveOn
        ? '断电滑行'
        : !p.driveV
          ? '驱动无电压'
          : s.motorNm * s.axle < 0
            ? '电机制动'
            : Math.abs(s.axle) < 0.01
              ? '静止'
              : '行驶中'
  $('driveState').textContent = state
  $('driveState').classList.toggle('warn', Math.abs(s.slip) > 0.005)
  const vals = [
    (rpm * ratio).toFixed(1) + ' rpm',
    rpm.toFixed(1) + ' rpm',
    (s.axleNm * 1000).toFixed(1) + ' mN·m',
    s.force.toFixed(3) + ' N',
    s.v.toFixed(3) + ' m/s',
    s.slip.toFixed(3) + ' m/s',
    s.driveA.toFixed(3) + ' A',
    s.driveWatts.toFixed(2) + ' W',
  ]
  vals.forEach((v, i) => ($('driveValue' + i).textContent = v))
}
export function drivePanel(p, toggle, range, btn) {
  const labels = [
    '减速箱输出',
    '后轮 / 曲柄',
    '后轴驱动力矩',
    '接地牵引力',
    '实际车速',
    '轮周速度差',
    '行驶电流',
    '驱动输入功率',
  ]
  return (
    '<div class="powertrain">' +
    toggle('driveOn', '行驶电机供电', !!p.driveOn) +
    '<div class="row"><b>3S 电池 → 降压 → H 桥</b><span id="driveState"></span></div>' +
    diagram() +
    '<div class="driveReadings">' +
    labels.map((t, i) => '<div><small>' + t + '</small><b id="driveValue' + i + '"></b></div>').join('') +
    '</div>' +
    '<div class="buttons">' +
    btn('coast', null, '断电滑行') +
    btn('backdrive', null, '反向行驶') +
    '</div>' +
    btn('inspectDrive', null, '传动特写', 'wide') +
    range('speed', '目标速度', -p.maxSpeed, p.maxSpeed, 0.01, 'm/s', '后退', '前进') +
    range('driveV', '行驶降压输出', 0, 6, 0.1, 'V') +
    range('grip', '轮胎附着系数', 0, 1.2, 0.01) +
    range('rolling', '滚阻系数', 0, 0.08, 0.001) +
    '<p class="note">行驶电机带动后轮，后轮经过惰轮带动两侧曲柄。两脚相差半圈，滑行时继续随轮转动。图示转速按前进方向计正。</p><p class="note">关掉行驶供电后，平衡电机与转向舵机仍工作。鸟身内的动量轮负责横滚平衡，前叉由固定舵机和等长摇臂驱动。</p></div>'
  )
}

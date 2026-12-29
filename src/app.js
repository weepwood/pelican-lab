import { showGuide } from './guide.js'
import { inventoryCSV, catalog } from './catalog.js'
import { createBike } from './model.js'
import { Scene } from 'three'
import { diagram, updateDrive, drivePanel } from './driveView.js'
import { shafts, solidParts } from './transmission.js'
import { layout, inspect, bom } from './engineering.js'
import { stepSolid } from './step.js'
import { viewport } from './scene.js'
import { defaults, init, step, row, stats, header, clamp } from './sim.js'
import { zipSync, strToU8 } from 'fflate'
import {
  Box,
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  Camera,
  Maximize,
  Grid3x3,
  Layers,
  Columns3,
  SlidersHorizontal,
  Settings2,
  ChartNoAxesCombined,
  Cpu,
  CodeXml,
  Download,
  CircleHelp,
  Activity,
  Timer,
  Gauge,
  Axis3D,
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  X,
  Radio,
  MousePointer2,
  Move3d,
  Rotate3d,
  CircleStop,
  Compass,
  ChevronRight,
  FileDown,
  Upload,
  TriangleAlert,
  Expand,
  Focus,
  ChartSpline,
  ScanLine,
  Cuboid,
  Wind,
} from 'lucide'
import { preset } from './profile.js'
import {
  tape,
  capture,
  finish,
  validate,
  applyEvent,
  encode,
  decode,
  batch,
  search,
  compareLogs,
} from './experiment.js'
let recording = tape(),
  replay = null,
  cursor = 0,
  logMeta = null
const $ = (id) => document.getElementById(id)
const ic = (icon, n = 17) =>
  '<svg width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icon
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
const btn = (id, ico, text = '', cls = '', title = text) =>
  '<button id="' +
  id +
  '" class="' +
  cls +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  (ico ? ic(ico) : '') +
  text +
  '</button>'
const logo =
  '<svg viewBox="0 0 46 46"><rect x="1" y="1" width="44" height="44" rx="13" fill="#007f77"/><path d="M7 24q10 4 14-3Q17 9 27 9q6 0 6 6l-6 3q1 4 3 9c4 12-19 14-23-3" fill="white"/><circle cx="29" cy="13" r="1.7" fill="#14313d"/><path d="M27 16h15q-4 10-15 2" fill="#ffb426"/><path d="M13 27q8 5 13-1" fill="none" stroke="#007f77" stroke-width="2.3" stroke-linecap="round"/></svg>'
const sections = ['仿真运行', '机械结构', '电控设计', '控制固件', '数据分析', '制作指南']
const metrics = [
  ['车身倾角', '°', 1, '#008c82', Axis3D, 2],
  ['动量轮转速', 'rpm', 3, '#477ee6', Rotate3d, 0],
  ['行驶速度', 'm/s', 5, '#de8722', Gauge, 2],
  ['输出力矩', 'mN·m', 4, '#9060dc', Activity, 2],
]
window.bootHtml =
  '<!doctype html>' +
  document.documentElement.outerHTML.replace(/<script>window\.phoneLinks=.*?<\/script>/, '')
document.body.innerHTML = `<header><div class="logo">${logo}Pelican Lab</div><nav>${sections.map((n, i) => btn('n' + i, [Box, Layers, Cpu, CodeXml, ChartNoAxesCombined, BookOpen][i], n)).join('')}</nav><div class="right">${btn('help', CircleHelp, '', 'flat', '操作帮助')}${btn('export', Download, '导出工程', 'primary')}</div></header>
<main><div class="workspace"><section class="stage" id="stage"><div id="viewport"></div><div id="hitNote" hidden></div>
<div class="title"><div class="line"><h1>鹈鹕自平衡自行车</h1><span class="badge" id="status">运行中</span></div><div class="muted" style="margin-top:4px">PB-01 · v1.4　/　<span id="caption">动力学仿真</span></div></div>
<div id="session" class="session"></div><div class="tools">${btn('home', Focus, '', 'square', '恢复视角')}${btn('grid', Grid3x3, '', 'square on', '显示或隐藏网格')}${btn('cut', ScanLine, '', 'square', '透视外壳')}${btn('snap', Camera, '', 'square', '保存模型截图')}${btn('full', Maximize, '', 'square', '全屏')}</div>
<div class="viewbar">${['视角', '侧视', '正视', '俯视'].map((n, i) => btn('view' + i, i ? null : Box, i ? n : '3D', i ? '' : 'on')).join('')}</div>
<div class="tool">${btn('play', Pause, '', 'primary square', '暂停仿真')}${btn('reset', RotateCcw, '', 'square', '重置仿真')}<span class="mono" id="timer">00:00.00</span><i></i><select aria-label="仿真倍率" id="rate"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1.0×</option><option value="2">2.0×</option></select></div>
<svg class="axis" viewBox="0 0 85 80" width="83"><g stroke-width="2.2" fill="none" stroke-linecap="round"><path stroke="#27975c" d="M39 46V14"/><path stroke="#e26550" d="M39 46l29 10"/><path stroke="#5388cf" d="M39 46L16 62"/></g><g font-size="11" font-weight="700"><text x="35" y="11" fill="#299657">Y</text><text x="70" y="62" fill="#d85443">X</text><text x="7" y="70" fill="#477bc7">Z</text></g><circle cx="39" cy="46" r="4" fill="#536c78"/></svg>
<div id="alarm" class="alarm" hidden></div></section><section id="detail" class="stage details" hidden></section>
<aside id="aside"></aside></div>
<section class="panel"><div class="row"><h2>${ic(Activity, 20)}实时遥测<span class="live" id="hz">100 Hz</span></h2>${btn('openLog', ChartSpline, '查看分析', 'flat')}</div>
<div class="cards">${metrics.map(([label, unit, k, color, icon], i) => `<div class="metric"><span><i style="color:${color}">${ic(icon, 16)}</i>${label}</span><div class="number"><b id="m${i}">0</b><small>${unit}</small></div><div class="graph"><canvas id="c${i}"></canvas></div></div>`).join('')}</div></section></main><main hidden id="buildGuide"></main><dialog id="modal"></dialog>`
const P = { ...defaults },
  C = { speed: 0.24, steer: 0, on: true }
let S = init(),
  running = true,
  rows = [],
  scene,
  tab = 0,
  tuning = false,
  drivetrain = false,
  closeup = false,
  explosion = 0,
  cut = false,
  imported = null,
  chosen = 0,
  last = 0,
  remain = 0,
  prev = 0
function on(id, fn) {
  $(id).onclick = fn
}
function download(data, name, type = 'application/octet-stream') {
  let a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([data], { type }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}
function archive(files, name) {
  download(
    zipSync(
      Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v == 'string' ? strToU8(v) : v])),
      { level: 4 },
    ),
    name + '.zip',
    'application/zip',
  )
}
function csv(data = rows) {
  return encode(data, P, data === imported ? logMeta : null)
}
const title = (ico, t, extra = '') =>
  '<div class="row head"><h2>' + ic(ico, 19) + t + '</h2>' + extra + '</div>'
function popup(name, content) {
  $('modal').innerHTML =
    '<div class="row"><h2>' + name + '</h2>' + btn('close', X, '', 'flat', '关闭') + '</div>' + content
  on('close', () => $('modal').close())
  $('modal').showModal()
}
function range(k, title, min, max, d, unit = '', lo = min, hi = max) {
  let v = (k in C ? C : P)[k],
    f = ('' + d).split('.')[1]?.length || 0
  return `<label class="range"><div class="row">${title}<output id="o${k}">${v.toFixed(f)} ${unit}</output></div><input aria-label="${title}" id="r${k}" type="range" min="${min}" max="${max}" step="${d}" data-d="${f}" data-u="${unit}" style="--p:${((v - min) * 100) / (max - min)}%" value="${v}"><div class="row"><small>${lo}</small><small>${hi}</small></div></label>`
}
function sync(k) {
  const input = $('r' + k)
  if (!input) return
  let val = (k in C ? C : P)[k]
  input.value = val
  input.style.setProperty('--p', ((val - input.min) * 100) / (input.max - input.min) + '%')
  $('o' + k).textContent = val.toFixed(+input.dataset.d) + ' ' + input.dataset.u
}
function toggle(id, label, v) {
  return (
    '<div class="row toggle">' +
    label +
    '<button aria-label="' +
    label +
    '" role="switch" aria-checked="' +
    v +
    '" class="switch" id="' +
    id +
    '"></button></div>'
  )
}
function setPlay(v) {
  running = v
  $('play').innerHTML = ic(v ? Pause : Play)
  $('play').title = S.fall ? '重新开始' : v ? '暂停仿真' : '继续仿真'
  $('play').setAttribute('aria-label', $('play').title)
  $('status').classList.toggle('off', !v)
  $('status').textContent = S.fall ? '已停机' : v ? '运行中' : '已暂停'
  $('alarm').hidden = !S.fall
  $('alarm').textContent = S.fall + ' · 点击重置'
  $('hz').textContent = v ? '100 Hz' : '已暂停'
  if (tab == 4) analysis()
}
function reset() {
  recording = tape()
  replay = null
  cursor = 0
  imported = null
  logMeta = null
  showSession()
  S = init(P)
  remain = 0
  rows = [row(S, P)]
  setPlay(true)
}
const play = () => (S.fall ? reset() : setPlay(!running))
on('play', play)
on('reset', reset)
on('openLog', () => navigate(4))
const setCut = (v) => {
  cut = v
  scene.cut(v)
  $('cut').classList.toggle('on', v)
  $('see')?.setAttribute('aria-checked', v)
}
on('cut', () => setCut(!cut))
on('grid', () => scene.grid($('grid').classList.toggle('on')))
function view(i) {
  closeup = i === 4
  if ($('inspectDrive')) $('inspectDrive').textContent = closeup ? '返回整车' : '传动特写'
  scene.reset(['persp', 'side', 'front', 'top', 'drive'][i])
  for (let j = 0; j < 4; j++) $('view' + j).classList.toggle('on', i === j)
}
for (let i = 0; i < 4; i++) on('view' + i, () => view(i))
on('home', () => view(0))
on('full', async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  try {
    await $('stage').requestFullscreen()
  } catch {
    $('stage').classList.toggle('large')
  }
})
on('snap', () => {
  let a = document.createElement('a')
  a.href = scene.photo()
  a.download = 'PB01.png'
  a.click()
})
function setCommand(v, w) {
  C.speed = clamp(v, P.maxSpeed)
  C.steer = clamp(w, P.maxSteer)
  sync('steer')
  sync('speed')
}
function control() {
  return (
    title(
      SlidersHorizontal,
      '仿真控制',
      '<div class="line"><select class="profile" aria-label="模式" id="profile"><option value="demo">演示模式</option><option value="bench" ' +
        (P.kind === 'bench' ? 'selected' : '') +
        '>台架约束</option></select>' +
        btn('restore', RotateCcw, '', 'flat', '恢复默认参数') +
        '</div>',
    ) +
    `<div class="tab">${btn('drive', null, '骑行控制', tuning || drivetrain ? '' : 'active')}${btn('train', null, '动力传动', drivetrain ? 'active' : '')}${btn('tune', null, '物理参数', tuning ? 'active' : '')}</div>` +
    (drivetrain
      ? drivePanel(P, toggle, range, btn)
      : tuning
        ? range('mass', '整车质量', 300, 950, 1, 'g') +
          range('h', '重心高度', 70, 175, 0.1, 'mm') +
          range('J', '飞轮惯量', 1, 12, 0.1, '×10⁻⁵ kg·m²') +
          range('kp', '倾角增益 Kp', 0.1, 6, 0.05) +
          range('kd', '角速度阻尼 Kd', 0, 0.6, 0.01) +
          range('kw', '轮速反馈 Kw', 0, 0.6, 0.01, '×10⁻³') +
          range('limit', '力矩上限', 10, P.kind === 'bench' ? 25 : 100, 1, 'mN·m') +
          range('rpmMax', '转速保护', 400, P.kind === 'bench' ? 800 : 5000, 50, 'rpm') +
          range('wind', '周期扰动', 0, 4, 0.1, '×') +
          range('bus', '开路电压', 8, 12.6, 0.1, 'V') +
          range('internal', '电池内阻', 0, 1, 0.01, 'Ω') +
          range('R', '电机等效电阻', 0.5, 12, 0.1, 'Ω') +
          range('Ke', '反电动势常数', 0.01, 0.1, 0.001, 'V·s/rad') +
          range('noise', '姿态噪声幅度', 0, 0.2, 0.001, '°') +
          range('lag', '传感延迟', 0, 40, 2, 'ms') +
          range('random', '随机侧推幅度', 0, 3, 0.1, '×') +
          range('seed', '随机种子', 1, 999, 1) +
          '<p class="note">种子从重置后生效。电气参数是假设值，不能作为硬件额定值。</p>'
        : '<div class="drive">' +
          toggle('balance', '自平衡系统', C.on) +
          range('speed', '目标速度', -P.maxSpeed, P.maxSpeed, 0.01, 'm/s', '后退', '前进') +
          range('steer', '前轮转角', -P.maxSteer, P.maxSteer, 1, '°', '左转', '右转') +
          '<div class="buttons">' +
          btn('stop', CircleStop, '停车') +
          btn('center', Compass, '回正') +
          '</div><div class="divide"><div class="row"><h3>侧向扰动</h3><select class="profile" id="pulse" aria-label="侧推强度">' +
          [0.02, 0.04, 0.06, 0.08, 0.1, 0.12]
            .map(
              (v) =>
                '<option value="' +
                v +
                '" ' +
                (v === P.pulse ? 'selected' : '') +
                '>' +
                v.toFixed(2) +
                ' N·m</option>',
            )
            .join('') +
          '</select></div><div class="buttons">' +
          btn('left', ArrowLeft, '向左推') +
          btn('right', ArrowRight, '向右推') +
          '</div><div class="row touchPush"><label for="pressMode">点选模型</label><select class="profile" id="pressMode"><option value="0">查看部件</option><option value="-1">向左施力</option><option value="1">向右施力</option></select></div><p class="note" id="pushInfo" hidden></p></div><div class="divide">' +
          toggle('explode', '爆炸视图', !!explosion) +
          btn('remote', Gamepad2, '虚拟遥控器', 'remote') +
          '</div></div>')
  )
}
function links() {
  for (let input of $('aside').querySelectorAll('input[type=range]'))
    input.oninput = () => {
      let k = input.id.slice(1),
        o = k in C ? C : P
      o[k] = +input.value
      sync(k)
      if (tab === 1) {
        scene.rebuild()
        geoCheck()
      }
    }
}
function explode(n) {
  explosion = n
  scene.explode(n)
  $('explode')?.setAttribute('aria-checked', !!n)
}
function push(s) {
  if (S.fall) return
  S.push += s * P.pulse
  setPlay(true)
}
function showSession() {
  $('session').innerHTML =
    '<div class="line">' +
    btn('experiment', Timer, replay ? '回放中 · 结束' : '实验记录', 'flat') +
    '<span class="muted" id="power"></span></div>'
  on('experiment', () => {
    if (replay) {
      replay = null
      setPlay(false)
      recording = tape()
      reset()
    } else sessions()
  })
}
function sessions() {
  popup(
    '实验记录',
    '<p>自动记录本次重置以来的每次输入、参数改动、随机种子和倍率。回放会从初始状态重新计算并在末尾暂停。旧版本实验按新版动力学计算，结果可能不同。</p><div class="buttons">' +
      btn('saveTrial', Download, '保存 JSON', 'primary') +
      btn('loadTrial', Upload, '导入实验') +
      btn('replayTrial', Play, '重播本次') +
      '</div><input type="file" hidden accept=".json" id="trialFile"><p class="warning" hidden id="trialError"></p>',
  )
  on('saveTrial', () => download(JSON.stringify(recording), 'PB01-experiment.json', 'application/json'))
  on('replayTrial', () => startReplay(structuredClone(recording)))
  on('loadTrial', () => $('trialFile').click())
  $('trialFile').onchange = async (e) => {
    try {
      let f = e.target.files[0]
      if (!f) return
      if (f.size > 32e6) throw Error()
      startReplay(JSON.parse(await f.text()))
    } catch {
      trialError('请使用本项目导出的实验 JSON（不超过 32 MB）')
    }
  }
}
function trialError(msg) {
  $('trialError').hidden = false
  $('trialError').textContent = msg
}
function startReplay(t) {
  try {
    validate(t)
  } catch (e) {
    trialError('无法回放，请检查版本、工况和时长。')
    return
  }
  $('modal').close()
  reset()
  replay = t
  S = init(t.events[0].p)
  rows = [row(S, t.events[0].p)]
  showSession()
  navigate(0)
}
function replayInput() {
  const e = replay.events[cursor]
  if (e?.at === S.ticks) {
    const rebuild = Object.keys(P).some((k) => P[k] !== e.p[k])
    applyEvent(S, P, C, e)
    $('rate').value = e.rate
    if (rebuild) scene.rebuild()
    if (tab === 0) {
      if (cursor === 0 || rebuild) controls()
      else {
        sync('steer')
        sync('speed')
        $('balance')?.setAttribute('aria-checked', C.on)
      }
    }
    cursor++
  }
}
function controls() {
  $('viewport').style.cursor = ''
  $('aside').innerHTML = control()
  links()
  on('train', () => {
    drivetrain = true
    tuning = false
    explode(0)
    view(4)
    controls()
    $('aside').scrollTop = 0
  })
  on('drive', () => {
    if (closeup) view(0)
    drivetrain = false
    tuning = false
    controls()
  })
  on('tune', () => {
    if (closeup) view(0)
    drivetrain = false
    tuning = true
    controls()
  })
  $('profile').onchange = () => {
    const kind = $('profile').value
    const design = Object.fromEntries(
      [...dimensions, 'mass', 'h', 'frontShare', 'lateral'].map((k) => [k, P[k]]),
    )
    Object.assign(P, preset(kind), design)
    C.on = true
    setCommand(Math.min(P.maxSpeed, 0.24), 0)
    scene.rebuild()
    controls()
    reset()
  }
  on('restore', () => {
    Object.assign(P, preset(P.kind))
    setCommand(0.24, 0)
    C.on = true
    setCut(false)
    explode(0)
    scene.rebuild()
    controls()
    reset()
  })
  if (drivetrain) {
    const setPower = (v) => {
      P.driveOn = +v
      $('driveOn').setAttribute('aria-checked', !!v)
      $('coast').textContent = v ? '断电滑行' : '恢复供电'
      updateDrive(S, P)
    }
    setPower(P.driveOn)
    $('inspectDrive').textContent = closeup ? '返回整车' : '传动特写'
    on('inspectDrive', () => view(closeup ? 0 : 4))
    for (const id of ['driveOn', 'coast']) on(id, () => setPower(!P.driveOn))
    on('backdrive', () => {
      setPower(true)
      setCommand(C.speed < 0 ? 0.2 : -0.2, 0)
    })
  } else if (!tuning) {
    const hint = () => {
      const active = +$('pressMode').value
      if (active) explode(0)
      $('viewport').style.cursor = active ? 'crosshair' : ''
      $('pushInfo').hidden = !active
      $('pushInfo').textContent =
        '点击车轮或头盔比较力臂。横向力 ' + ((P.pulse * 1000) / P.h).toFixed(2) + ' N，作用高度决定初始力矩。'
    }
    $('pressMode').onchange = hint
    $('pulse').onchange = () => {
      P.pulse = +$('pulse').value
      hint()
    }
    on('balance', () => {
      C.on = !C.on
      $('balance').setAttribute('aria-checked', C.on)
    })
    on('left', () => push(-1))
    on('right', () => push(1))
    on('stop', () => setCommand(0, C.steer))
    on('center', () => setCommand(C.speed, 0))
    on('explode', () => {
      if (!explosion) {
        $('pressMode').value = '0'
        hint()
      }
      explode(1 - explosion)
    })
    on('remote', remote)
  }
}
function remote() {
  popup(
    '虚拟遥控器',
    '<p>拖动摇杆控制车速与方向，松手停车回正。键盘也可用 W A S D。</p><div class="joy" id="joy"><i></i></div><div id="joydata" class="mono" style="text-align:center"></div>' +
      btn('brake', CircleStop, '停车', 'primary wide') +
      '<p class="note">正在操控当前仿真。实车遥控网页随固件一同导出。</p>',
  )
  if (window.phoneLinks?.length) {
    let note = document.createElement('p')
    note.className = 'note'
    note.style.overflowWrap = 'anywhere'
    note.textContent = '手机连同一 Wi-Fi 打开 ' + window.phoneLinks.join(' 或 ')
    $('modal').append(note)
  }
  let joy = $('joy'),
    id = null
  function command(x, y) {
    joy.firstChild.style.transform = 'translate(' + x * 78 + 'px,' + y * 78 + 'px)'
    setCommand(-Math.round(y * 50) / 100, Math.round(x * 25))
    $('joydata').textContent = C.speed.toFixed(2) + ' m/s　' + C.steer + '°'
  }
  const end = () => {
    id = null
    command(0, 0)
  }
  end()
  on('brake', end)
  $('modal').onclose = () => {
    end()
    $('modal').onclose = null
  }
  joy.onpointerdown = (e) => {
    id = e.pointerId
    joy.setPointerCapture(id)
    joy.onpointermove(e)
  }
  joy.onpointermove = (e) => {
    if (id !== e.pointerId) return
    let b = joy.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      d = Math.max(78, Math.hypot(x, y))
    command(x / d, y / d)
  }
  joy.onlostpointercapture = end
}
function graph(canvas, data, k, color, big = false, overlay = []) {
  let w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h || !data.length) return
  let g = canvas.getContext('2d')
  canvas.width = w * 2
  canvas.height = h * 2
  g.scale(2, 2)
  let low = Infinity,
    hi = -Infinity
  for (let r of overlay.length ? data.concat(overlay) : data) {
    low = Math.min(low, r[k])
    hi = Math.max(hi, r[k])
  }
  let span = Math.max(hi - low, 0.002),
    off = big ? 64 : 0,
    top = big ? 14 : 5,
    bot = big ? h - 26 : h - 3
  if (big) {
    g.font = '12px Consolas'
    g.fillStyle = '#677682'
    g.strokeStyle = '#e4ebed'
    for (let i = 0; i < 5; i++) {
      let y = top + ((bot - top) * i) / 4
      g.fillText((low + span * (1 - i / 4)).toFixed(3), 0, y + 3)
      g.beginPath()
      g.moveTo(off, y)
      g.lineTo(w, y)
      g.stroke()
      let t = data[0][0] + (i * (data.at(-1)[0] - data[0][0])) / 4
      g.fillText(t.toFixed(2) + 's', off + ((w - off - 60) * i) / 4, h - 3)
    }
  }
  const xAt = (r) => off + ((w - off) * (r[0] - data[0][0])) / (data.at(-1)[0] - data[0][0] || 1)
  if (overlay.length) {
    g.beginPath()
    g.strokeStyle = '#b74779'
    g.lineWidth = 2
    for (const r of overlay) g.lineTo(xAt(r), bot - ((r[k] - low) / span) * (bot - top))
    g.stroke()
  }
  let fade = g.createLinearGradient(0, top, 0, bot)
  fade.addColorStop(0, color + '32')
  fade.addColorStop(1, color + '03')
  g.beginPath()
  g.strokeStyle = color
  g.lineWidth = big ? 1.7 : 1.5
  g.lineJoin = 'round'
  for (let i = 0; i < data.length; i++) {
    let x = xAt(data[i]),
      y = bot - ((data[i][k] - low) / span) * (bot - top)
    g.lineTo(x, y)
  }
  g.stroke()
  g.lineTo(w, bot + 2)
  g.lineTo(off, bot + 2)
  g.closePath()
  g.fillStyle = fade
  g.fill()
}
function ensureScene() {
  if (!scene) {
    scene = viewport($('viewport'), P)
    scene.onPick(pickModel)
  }
}
const inGuide = () => /^#guide(?:\/|$)/.test(location.hash)
let cachedKey = '',
  cache
function offlineFiles(single = false) {
  const bike = createBike(new Scene(), P)
  try {
    if (single) return bike.partFiles()
    bike.pose(S, 0, false)
    return bike.files()
  } finally {
    bike.dispose()
  }
}
function preview(name) {
  const key = JSON.stringify(P)
  if (!cache || key !== cachedKey) {
    cache = offlineFiles(true)
    cachedKey = key
  }
  return cache[name]
}
function jump(kind, id) {
  selectedPart = id || 'shell'
  panel = id ? 'parts' : 'dimensions'
  navigate(1)
  setCut(['pack', 'motor', 'fly'].includes(id) || (id === 'pcb' && !!P.boardInside))
  explode(kind === 'assembly' ? 1 : 0)
  view(0)
  geoCheck()
  if (innerWidth <= 800) $('stage').scrollIntoView()
}
function navigate(i) {
  if (i === 5 && !inGuide()) {
    location.hash = 'guide'
    return
  }
  if (i !== 5 && inGuide()) history.pushState(null, '', location.href.split('#')[0])
  const guide = i === 5
  document.querySelector('main').hidden = guide
  $('buildGuide').hidden = !guide
  document.body.classList.toggle('reading', guide)
  document.title = guide ? '物料与制作指南 · Pelican Lab' : 'Pelican Lab · 鹈鹕自平衡自行车'
  if (!guide) ensureScene()
  if (tab === 5 || guide) window.scrollTo(0, 0)
  $('viewport').style.cursor = ''
  if (closeup && i !== 0) view(0)
  tab = i
  if (i !== 1) scene?.focus(null, false)
  for (let j = 0; j < sections.length; j++) $('n' + j).classList.toggle('selected', j === i)
  $('stage').hidden = i > 1
  $('detail').hidden = i < 2
  $('aside').scrollTop = 0
  $('detail').scrollTop = 0
  $('caption').textContent = i ? '装配与尺寸' : '动力学仿真'
  if (guide) {
    showGuide({ P, ic, archive, download, subset, parts, preview, assembly, popup, jump })
    if (innerWidth <= 800 && location.hash.split('/').length === 3)
      $('gMain').scrollIntoView({ block: 'start' })
    return
  }
  window.onbeforeprint = null
  if (i === 0) controls()
  else if (i === 1) mechanical()
  else if (i === 2) electric()
  else if (i === 3) firmware()
  else analysis()
}
for (let i = 0; i < sections.length; i++) on('n' + i, () => navigate(i))
on('help', () =>
  popup(
    '操作帮助',
    '<p>左键拖动旋转模型，滚轮或双指缩放。使用 W / S 前进和后退，A / D 控制方向，松键停止对应动作。空格暂停，R 重启。</p><p>在「动力传动」关闭行驶供电，观察滑行与齿轮联动。在「点选模型」选择施力方向，试着推头盔和车轮。触发保护后先开启平衡，再点重置。</p><h3>仿真边界</h3><p>固定 2 ms 步长，模型包含单自由度横滚、动量轮反馈、简化力矩响应、低速单轨运动和双连杆逆运动学。跟车视角下地面相对移动。附着力限制驱动和转弯。模拟纵向打滑，未模拟完整侧滑、结构弹性与电池热衰减。空载时的微振来自可调周期扰动。</p><p>数据为模拟计算。机械、电路与固件均属原型，未通过实物验证。</p>',
  ),
)
const held = new Set()
function key(e) {
  if (replay || tab > 1 || e.target.matches('input,select') || e.ctrlKey || e.metaKey) return
  let k = e.key.toLowerCase()
  if (e.type === 'keydown' && !e.repeat && !$('modal').open) {
    if (k === ' ') {
      e.preventDefault()
      play()
    }
    if (k === 'r') reset()
  }
  if (!['a', 'd', 'w', 's'].includes(k)) return
  if (e.type === 'keydown') held.add(k)
  else held.delete(k)
  setCommand(
    'ws'.includes(k) ? 0.35 * (held.has('w') - held.has('s')) : C.speed,
    'ad'.includes(k) ? 16 * (held.has('d') - held.has('a')) : C.steer,
  )
}
window.onkeydown = window.onkeyup = key
window.onblur = () => {
  if (held.size) {
    held.clear()
    setCommand(0, 0)
  }
}
function frame(now) {
  let dt = Math.min(0.12, (now - last) * 0.001)
  last = now
  if (tab === 5) {
    requestAnimationFrame(frame)
    return
  }
  if (running) {
    remain += dt * Number($('rate').value)
    while (remain >= 0.002) {
      if (replay) replayInput()
      capture(recording, S, P, C, Number($('rate').value))
      step(S, P, C)
      finish(recording, S)
      remain -= 0.002
      if (S.ticks % 5 === 0 || S.fall) {
        rows.push(row(S, P))
        if (rows.length > 2000) rows.shift()
      }
      if (replay && (S.ticks >= replay.ticks || S.fall)) {
        replay = null
        showSession()
        setPlay(false)
        if (tab === 0) controls()
        break
      }
      if (S.fall) {
        setPlay(false)
        break
      }
    }
  }
  if (tab < 2) scene.draw(S)
  if ($('aside').inert !== !!replay) $('aside').inert = !!replay
  if (now - prev >= 70) {
    prev = now
    updateDrive(S, P)
    $('timer').textContent =
      String(Math.floor(S.t / 60)).padStart(2, '0') + ':' + (S.t % 60).toFixed(2).padStart(5, '0')
    $('power').textContent =
      (S.derate ? '降速 · ' : '') +
      S.volts.toFixed(2) +
      ' V  /  ' +
      S.current.toFixed(2) +
      ' A  /  ' +
      S.emf.toFixed(2) +
      ' V 反电势'
    let d = rows.slice(-500),
      v = row(S)
    metrics.forEach(([, unit, k, color, , dec], i) => {
      $('m' + i).textContent = v[k].toFixed(dec)
      graph($('c' + i), d, k, color)
    })
    if (tab === 4 && !imported && running && now - analysisLast > 350) report()
  }
  requestAnimationFrame(frame)
}

const dimensions = [
  'base',
  'radius',
  'a',
  'b',
  'r',
  'shellLength',
  'shellDia',
  'wall',
  'packShift',
  'packMass',
  'boardInside',
]
let selectedPart = 'shell',
  showCG = true,
  panel = 'dimensions'
let hitTimer
function pickModel(id, point, x, y) {
  if (!id || replay) return
  const direction = Number($('pressMode')?.value)
  if (direction && tab === 0) {
    if (S.fall || explosion) return
    const lever = Math.max(0, point.y)
    push((direction * lever) / P.h)
    const popup = $('hitNote')
    popup.textContent =
      (direction > 0 ? '右推' : '左推') +
      ' · ' +
      Math.round(lever) +
      ' mm · ' +
      ((P.pulse * lever) / P.h).toFixed(3) +
      ' N·m'
    popup.style.left = Math.max(8, Math.min(x - 70, $('stage').clientWidth - 193)) + 'px'
    popup.style.top = Math.max(10, y - 42) + 'px'
    popup.hidden = false
    clearTimeout(hitTimer)
    hitTimer = setTimeout(() => (popup.hidden = true), 1600)
    return
  }
  selectedPart = id
  panel = 'parts'
  navigate(1)
}
const mm = (n) => n.toFixed(1)
function geoCheck() {
  const g = layout(P),
    checks = inspect(P),
    risk = checks.filter((r) => r.gap <= 0)
  const worst = checks.reduce((a, b) => (a.gap < b.gap ? a : b))
  $('geo').className = risk.length ? 'warning' : 'note'
  $('geo').innerHTML =
    (risk.length ? '<b>' + risk.length + ' 项接触或干涉</b>' : '<b>所查项目均有余量</b>') +
    '<br>' +
    worst.label +
    '　' +
    mm(worst.gap) +
    ' mm'
  $('inspect').setAttribute('aria-expanded', panel === 'inspect')
  $('weight').innerHTML =
    '<div class="row"><b>' +
    mm(g.mass) +
    ' g</b><span>前轮 ' +
    mm(g.front) +
    '% · 后轮 ' +
    mm(100 - g.front) +
    '%</span></div>重心 X / Y / Z　' +
    g.center.map(mm).join(' / ') +
    ' mm'
  $('applyMass').textContent =
    +mm(g.center[1]) === P.h &&
    Math.round(g.mass) === P.mass &&
    +g.center[2].toFixed(2) === P.lateral &&
    +(g.front / 100).toFixed(4) === P.frontShare
      ? '已用于仿真'
      : '应用质量、重心与轮荷'
  scene.focus(panel === 'parts' ? selectedPart : null, showCG && !explosion)
}
function mechanical() {
  const g = layout(P),
    part = g.items[selectedPart]
  const body =
    panel === 'parts'
      ? '<select id="pick" class="wide profile" aria-label="选择部件">' +
        g.list
          .map(
            (o) =>
              '<option value="' +
              o.id +
              '" ' +
              (o.id === selectedPart ? 'selected' : '') +
              '>' +
              o.label +
              '</option>',
          )
          .join('') +
        '</select>' +
        '<div class="spec"><h3>' +
        part.label +
        ' × ' +
        part.qty +
        '</h3><p>' +
        part.dimensions +
        ' mm<br>' +
        part.material +
        ' · 共 ' +
        mm(part.mass) +
        ' g<br>' +
        part.source +
        '</p><div class="row">本组约 ¥' +
        part.cost +
        '<span>整车约 ¥' +
        g.cost +
        '</span></div></div>' +
        '<p class="note">点击模型可选中部件。透视后可点选电池和电机。重量与材料费为设计估计，未含运费、工时和外部工具。</p>' +
        btn('viewCatalog', BookOpen, '查看对应物料与规格', 'wide') +
        btn('bom', FileDown, '下载 ' + g.list.length + ' 组物料 CSV', 'wide')
      : panel === 'inspect'
        ? '<div class="checks">' +
          inspect(P)
            .map(
              (q) =>
                '<div class="row ' +
                (q.gap <= 0 ? 'danger' : '') +
                '"><span>' +
                q.label +
                (q.at ? '<br><small>' + q.at + '</small>' : '') +
                '</span><b>' +
                mm(q.gap) +
                ' mm</b></div>',
            )
            .join('') +
          '</div>' +
          '<p class="note">零或负值表示接触或干涉。以装配状态为准，检查壳体截面、器件包络、直立地隙及 72 个曲柄相位下的左右脚与前轮，转向取两端与中位。未覆盖全部零件、线束和动态变形。</p>'
        : '<h3>鸟身与设备</h3>' +
          toggle('inside', '板卡移入鸟身', !!P.boardInside) +
          range('shellLength', '鸟身长度', 80, 120, 1, 'mm') +
          range('shellDia', '壳体外径', 54, 90, 1, 'mm') +
          range('wall', '标称壁厚', 1.2, 3.2, 0.1, 'mm') +
          range('packMass', '电池质量', 30, 130, 1, 'g') +
          range('packShift', '电池前移量', 0, 8, 0.5, 'mm') +
          '<h3>车架与连杆</h3>' +
          range('base', '前后轴距', 170, 215, 1, 'mm') +
          range('radius', '车轮半径', 44, 55, 1, 'mm') +
          range('r', '曲柄半径', 12, 20, 1, 'mm') +
          range('a', '大腿孔距', 57, 70, 1, 'mm') +
          range('b', '小腿孔距', 54, 68, 1, 'mm') +
          btn('orig', RotateCcw, '恢复机械尺寸', 'wide')
  $('aside').innerHTML =
    title(Layers, '机械结构') +
    '<div class="mechNav">' +
    [
      ['dimensions', '尺寸'],
      ['parts', '部件'],
      ['inspect', '干涉'],
    ]
      .map(
        ([key, name]) =>
          '<button id="' +
          (key === 'inspect' ? key : key + 'Panel') +
          '" aria-pressed="' +
          (panel === key) +
          '">' +
          name +
          '</button>',
      )
      .join('') +
    '</div>' +
    toggle('explode', '爆炸视图', !!explosion) +
    toggle('see', '透视外壳', cut) +
    toggle('cg', '装配重心', showCG) +
    '<div class="weight" id="weight"></div><div id="geo"></div>' +
    (panel === 'dimensions' ? btn('stl', FileDown, '导出 STL、STEP 与装配图', 'wide primary') : '') +
    body +
    btn('applyMass', Settings2, '应用估算', 'wide') +
    '<p class="note">粉色标记为静态估算重心。原点在两轮接地点中间，Y 向上。应用时会重开仿真。爆炸视图隐藏标记。</p>' +
    (panel !== 'dimensions' ? btn('stl', FileDown, '导出 STL、STEP 与装配图', 'wide primary') : '')
  geoCheck()
  links()
  for (const [id, key] of [
    ['dimensionsPanel', 'dimensions'],
    ['partsPanel', 'parts'],
    ['inspect', 'inspect'],
  ])
    on(id, () => {
      panel = key
      mechanical()
      $('aside').scrollTop = 0
    })
  on('explode', () => {
    explode(1 - explosion)
    geoCheck()
  })
  on('see', () => setCut(!cut))
  on('cg', () => {
    showCG = !showCG
    $('cg').setAttribute('aria-checked', showCG)
    geoCheck()
  })
  on('stl', () => archive(parts(), 'PB01-mechanical'))
  on('applyMass', () => {
    const g = layout(P)
    P.mass = Math.round(g.mass)
    P.h = +mm(g.center[1])
    P.lateral = +g.center[2].toFixed(2)
    P.frontShare = +(g.front / 100).toFixed(4)
    reset()
    geoCheck()
  })
  if (panel === 'parts') {
    $('pick').onchange = () => {
      selectedPart = $('pick').value
      mechanical()
    }
    on('viewCatalog', () => {
      const entry = catalog(P).find((o) => o.model === selectedPart)
      location.hash = entry ? 'guide/materials/' + entry.id : 'guide/materials'
    })
    on('bom', () => download(bom(P), 'PB01-BOM.csv', 'text/csv'))
  }
  if (panel === 'dimensions') {
    on('inside', () => {
      P.boardInside = 1 - P.boardInside
      $('inside').setAttribute('aria-checked', !!P.boardInside)
      scene.rebuild()
      geoCheck()
    })
    on('orig', () => {
      for (let k of dimensions) P[k] = defaults[k]
      scene.rebuild()
      mechanical()
    })
  }
}
function parts() {
  let files = scene ? scene.files() : offlineFiles()
  files['物料明细.csv'] = inventoryCSV(catalog(P), (name) => files[name + '.stl'])
  for (const name of solidParts) files[name + '.step'] = stepSolid(name, files[name + '.stl'])
  files['传动.svg'] = diagram()
  files['传动轴.json'] = JSON.stringify({ origin: 'rear axle, mm', shafts }, null, 2)
  files['BOM.csv'] = bom(P)
  files['装配检查.json'] = JSON.stringify({ unit: 'mm', checks: inspect(P), estimate: layout(P) }, null, 2)
  files['装配说明.txt'] =
    '以毫米为单位。以后轴为原点。模数 1，齿宽 4，分度圆中心面 Z=19。电机轴 (-24,18) 装 20 齿小齿轮，后轴 (0,0) 锁紧 40 齿轮与后轮。惰轮 30 齿在 (35,0) 固定销上自由旋转。曲柄轴 (70,0) 锁紧 40 齿轮。前叉转向采用双 14 mm 摇臂与孔距 34 mm 拉杆。曲柄相差 180°，大腿上端固定至髋轴，小腿经膝轴接踏轴。左右件为镜像安装。装配 STL 为参考网格，不宜直接整车打印。板件孔需试印补偿，需另配轴套和传动锁固。STEP 为三角面边界实体，与同名 STL 一致，两侧曲柄采用相反的 D 孔定位，各取一件。腿杆各取两件。后轴与曲柄轴的轴承段为圆轴，传力段保留 D 形平面，另配止推环和轴向锁紧件。两半壳轴向走线，接缝和紧固结构需自行试配。查看装配检查.json，负值为干涉，检查未覆盖所有零件。' +
    (inspect(P).some((r) => r.gap <= 0) ? '当前尺寸存在接触或干涉，请先调整。' : '')
  files['装配.svg'] = assembly()
  files['尺寸.json'] = JSON.stringify(P, null, 2)
  return files
}
function assembly() {
  let R = P.radius,
    F = P.base,
    H = R + 86,
    d = Math.hypot(22 + P.r, 86),
    phi = Math.atan2(-86, 22 + P.r) + Math.acos((P.a ** 2 + d ** 2 - P.b ** 2) / (2 * P.a * d)),
    x = 48 + P.a * Math.cos(phi),
    y = H + P.a * Math.sin(phi)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="820" viewBox="0 0 400 293"><rect width="100%" height="100%" fill="white"/><g transform="translate(81,200) scale(1,-1)" stroke="#123f50" stroke-width="1" fill="none"><circle cy="${R}" r="${R}"/><circle cx="${F}" cy="${R}" r="${R}"/><path d="M0 ${R}L48 ${H}L70 ${R}H0M48 ${H - 23}L${F} ${R + 65}V${R}M70 ${R}L${F} ${R + 65}" stroke-width="3"/><circle cx="70" cy="${R}" r="${P.r}" stroke-dasharray="3 1"/><path d="M48 ${H}L${x} ${y}L${70 + P.r} ${R}H70" stroke="#e98320" stroke-width="4"/><path d="M0 -5v-10M${F} -5v-10M0 -10H${F}M-66 0h12M-66 ${2 * R}h12M-60 0V${2 * R}"/></g><g font-family="sans-serif" font-size="7" fill="#183c48"><text x="15" y="18" font-size="10">PB-01　侧视装配基准　/　mm</text><text x="104" y="${200 - H - 7}">髋轴 (48, ${H})</text><text x="12" y="84">Ø ${2 * R}</text><text x="157" y="220">轴距 ${F}</text><text x="18" y="242">后轴 (0, ${R})　曲柄轴 (70, ${R})　前轴 (${F}, ${R})</text><text x="18" y="256">曲柄 R${P.r}　大腿孔距 ${P.a}　小腿孔距 ${P.b}　左右相位差 180°</text><text x="18" y="271">原点为后轴正下方接地点。侧视运动草图，传动尺寸见传动轴.json。</text></g></svg>`
}
const subset = (p) => Object.fromEntries(Object.entries(ASSETS).filter(([k]) => k.startsWith(p)))
function electric(layout = false) {
  let f = layout ? 'layout' : 'wiring'
  $('detail').innerHTML =
    '<h2>' +
    (layout ? '接口板布局 · 顶视图' : '模块接线原理图') +
    '</h2>' +
    ASSETS['hardware/' + f + '.svg'] +
    '<p class="note">模块化原型接口板，动力线和稳压模块外接。未进行电气与制板验证。</p>'
  $('aside').innerHTML =
    title(Cpu, '电控设计') +
    '<div class="tab">' +
    btn('wiring', null, '原理图', layout ? '' : 'active') +
    btn('layout', null, 'PCB 布局', layout ? 'active' : '') +
    '</div><h3>ESP32-S3 · 引脚分配</h3><table>' +
    Object.entries(JSON.parse(ASSETS['hardware/pins.json']))
      .map(([k, v]) => '<tr><td>' + k + '</td><td class="mono">' + v + '</td></tr>')
      .join('') +
    '</table><p class="warning">接口板只传低压逻辑信号。电池与电机禁止直接接入，动力支路独立保险、急停并共地。</p>' +
    btn('board', Download, '下载电控工程', 'primary wide')
  on('wiring', () => electric())
  on('layout', () => electric(true))
  on('board', () => archive(subset('hardware/'), 'PB01-board'))
}
function firmware(f = 'firmware/src/main.cpp') {
  $('detail').innerHTML =
    '<div class="row"><h2>' +
    f +
    '</h2>' +
    btn('copy', Columns3, '复制代码') +
    '</div><pre id="source"></pre>'
  $('source').textContent = ASSETS[f]
  $('aside').innerHTML =
    title(CodeXml, '控制固件') +
    '<h3>ESP32-S3 · PlatformIO</h3><p class="note">双向行驶、转向、姿态融合、动量轮反馈、失联停车和循环日志。遥控网页内嵌在固件中。</p>' +
    ['firmware/src/main.cpp', 'firmware/platformio.ini', 'web/remote.html', 'firmware/README.md']
      .map((k, i) => btn('src' + i, null, k.split('/').pop(), 'wide ' + (k === f ? 'on' : '')))
      .join('') +
    '<p class="warning">默认编译禁用电机输出。未经实物验证，不能直接用于自由行驶。仿真滑块不会覆盖硬件保护阈值。</p>' +
    btn('fw', Download, '下载固件源码', 'wide primary') +
    btn('rc', Gamepad2, '预览手机遥控页', 'wide')
  ;['firmware/src/main.cpp', 'firmware/platformio.ini', 'web/remote.html', 'firmware/README.md'].forEach(
    (k, i) => on('src' + i, () => firmware(k)),
  )
  on('copy', async () => {
    try {
      await navigator.clipboard.writeText(ASSETS[f])
      $('copy').textContent = '已复制'
    } catch {
      let range = document.createRange()
      range.selectNodeContents($('source'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      $('copy').textContent = '已选中，按 Ctrl+C'
    }
  })
  on('fw', () => archive({ ...subset('firmware/'), ...subset('web/') }, 'PB01-firmware'))
  on('rc', () => {
    popup(
      '实车遥控页预览',
      '<iframe id="remoteFrame" title="手机遥控" sandbox="allow-scripts" style="width:100%;height:510px;border:0"></iframe>',
    )
    $('remoteFrame').srcdoc = ASSETS['web/remote.html']
      .replace(
        'setInterval(post,80)',
        "statusText.textContent='预览模式 · 未连接';setInterval(()=>data.textContent=v+' mm/s　'+d+'°',80)",
      )
      .replace('post(true)', 'statusText.textContent="已停止"')
  })
}
let comparisonRows = [],
  offset = 0
function compare() {
  const draw = () => {
    const result = $('comparison')
    offset = Number($('shift').value)
    try {
      const v = compareLogs(comparisonRows, imported, offset)
      const sec = (t) => (t == null ? '未收敛或缺列' : t.toFixed(3) + ' s')
      result.innerHTML =
        '<p>共 ' +
        v.actual.length +
        ' 点 · 倾角误差 RMS ' +
        v.angleRMSE.toFixed(3) +
        '°</p><table><tr><th>重叠窗口</th><th>飞轮峰值</th><th>进入稳态</th></tr><tr><td>仿真</td><td>' +
        mm(v.simulatedPeak) +
        ' rpm</td><td>' +
        sec(v.simSettled) +
        '</td></tr><tr><td>导入</td><td>' +
        mm(v.loggedPeak) +
        ' rpm</td><td>' +
        sec(v.logSettled) +
        '</td></tr></table>'
      graph($('overlay'), v.actual, +$('compareField').value, '#007f77', true, v.reference)
    } catch (e) {
      result.textContent = e.message
      $('overlay').width = 1
    }
  }
  popup(
    '仿真与导入记录对比',
    '<p class="note">以导入时保存的仿真窗口为基准。两条曲线从各自首点计时，正偏移跳过导入记录开头的对应秒数。请先确认两组输入与工况一致。</p><div class="row"><select id="compareField" class="profile" aria-label="对比指标"><option value="1">车身倾角 °</option><option value="3">飞轮转速 rpm</option></select><label>偏移 s　<input style="width:80px" type="number" id="shift" value="' +
      offset +
      '" step=".01"></label></div><p><b style="color:#007f77">━ 导入记录</b>　<b style="color:#b74779">━ 仿真记录</b></p><div class="graph" style="height:180px"><canvas id="overlay"></canvas></div><div id="comparison"></div><p class="note">按仿真时间点线性插值。进入稳态指从仿真窗口起点到倾角持续落在参考值 ±0.2° 内的时间。</p>',
  )
  $('shift').oninput = draw
  $('compareField').onchange = draw
  draw()
}
let analysisLast = 0
function analysis() {
  $('detail').innerHTML =
    '<div class="row"><h2 id="logTitle"></h2><span id="period" class="muted"></span></div><div class="tab">' +
    metrics.map(([n], i) => btn('k' + i, null, n, i == chosen ? 'active' : '')).join('') +
    (imported ? '' : btn('k4', null, '轨迹', chosen === 4 ? 'active' : '')) +
    '</div><div class="graph tall"><canvas id="big"></canvas></div><div id="report"></div>'
  $('aside').innerHTML =
    title(ChartSpline, '日志分析') +
    '<p class="note">实时保留最近 20 秒的仿真记录。可导入本项目的实车串口 CSV，优先读取采集时的阈值。</p><select id="legacy" class="profile wide" aria-label="旧版 CSV 配置"><option value="">旧 CSV 需手动指定限制</option><option value="bench">台架 · 25 mN·m / 800 rpm</option><option value="demo">演示 · 60 mN·m / 2400 rpm</option></select>' +
    btn('csv', Download, '导出当前 CSV', 'primary wide') +
    btn('import', Upload, '导入 CSV', 'wide') +
    '<input type="file" id="file" accept=".csv,text/csv" hidden>' +
    (imported ? btn('compare', ChartSpline, '与仿真对比', 'wide') : '') +
    btn('live', Activity, '返回实时记录', 'wide') +
    btn('pauseLog', running ? Pause : Play, running ? '暂停仿真' : '继续仿真', 'wide') +
    '<p id="logError" class="warning" hidden></p><h3 class="divide">调参试验</h3><p class="note">比较相同侧推下候选增益的倾角均方根、恢复时间与限幅。结果只用于当前仿真。</p>' +
    btn('suite', Activity, '批量稳定性测试', 'wide') +
    btn('opt', Settings2, '自动调参 · 25 组', 'wide')
  if (!imported)
    on('k4', () => {
      chosen = 4
      analysis()
    })
  metrics.forEach((m, i) =>
    on('k' + i, () => {
      chosen = i
      analysis()
    }),
  )
  on('csv', () => download(csv(imported || rows), 'PB01-log.csv', 'text/csv'))
  if (imported) on('compare', compare)
  on('live', () => {
    imported = null
    analysis()
  })
  on('pauseLog', play)
  on('import', () => $('file').click())
  on('opt', optimize)
  on('suite', suite)
  $('file').onchange = async (e) => {
    try {
      let f = e.target.files[0]
      if (!f) return
      if (f.size > 8000000) throw Error()
      const result = decode(await f.text(), $('legacy').value)
      comparisonRows = rows.slice()
      offset = 0
      imported = result.data
      logMeta = result.meta
      chosen = 0
      analysis()
    } catch (error) {
      $('logError').hidden = false
      $('logError').textContent = error.message || '请检查 CSV 文件大小和表头。'
    }
  }
  report()
}
function report() {
  analysisLast = performance.now()
  let data = imported || rows
  if (!data.length) return
  let a = stats(data, imported ? logMeta : P),
    m = metrics[chosen] || ['轨迹', 'm']
  $('logTitle').textContent = (imported ? '导入日志' : '实时记录') + ' · ' + m[0] + ' (' + m[1] + ')'
  $('period').textContent = data.length + ' 点 / ' + (data.at(-1)[0] - data[0][0]).toFixed(2) + ' s'
  if (chosen === 4) trajectory(data)
  else graph($('big'), data, m[2], m[3], true)
  $('report').innerHTML =
    '<p class="note">' +
    (imported
      ? logMeta.source + ' · ' + logMeta.signal + ' · ' + logMeta.limit + ' mN·m / ' + logMeta.rpmMax + ' rpm'
      : '模拟输出 · ' + P.kind + ' · ' + P.limit + ' mN·m / ' + P.rpmMax + ' rpm') +
    '</p><table><tr><th>倾角 RMS</th><th>峰值倾角</th><th>飞轮峰值</th><th>限幅占比</th></tr><tr><td>' +
    a.rms.toFixed(3) +
    '°</td><td>' +
    a.max(1).toFixed(2) +
    '°</td><td>' +
    a.max(3).toFixed(0) +
    ' rpm</td><td>' +
    a.clip.toFixed(2) +
    '%</td></tr></table><h3 class="divide">波形诊断</h3>' +
    a.tips.map((t) => '<p class="note">' + t + '</p>').join('')
}
function suite() {
  let results = batch(P)
  popup(
    '批量稳定性测试',
    '<p>每组 4 秒。终点车速误差需在 0.025 m/s 以内，舵角误差需在 1.5° 以内。侧推初值 ' +
      P.pulse.toFixed(2) +
      ' N·m。当前限制 ' +
      P.limit +
      ' mN·m / ' +
      P.rpmMax +
      ' rpm。</p><table><tr><th>工况</th><th>峰值 °</th><th>峰值 / 余量 rpm</th><th>结果</th></tr>' +
      results
        .map(
          (r) =>
            '<tr><td>' +
            r.name +
            '</td><td>' +
            r.roll.toFixed(2) +
            '</td><td>' +
            r.peak.toFixed(0) +
            ' / ' +
            r.marginRPM.toFixed(0) +
            '</td><td>' +
            (r.trip
              ? r.time.toFixed(3) + ' s ' + r.trip
              : !r.tracking
                ? '车速或舵角未达标'
                : r.recovery >= 2.8
                  ? '未恢复'
                  : '完成') +
            '</td></tr>',
        )
        .join('') +
      '</table>' +
      btn('saveSuite', Download, '导出试验结果', 'wide'),
  )
  on('saveSuite', () => download(JSON.stringify({ params: P, results }, null, 2), 'PB01-suite.json'))
}
function optimize() {
  const all = search(P),
    tests = all.filter((t) => !t.fails)
  popup(
    '自动调参 · ' + tests.length + ' / 25 组通过',
    '<p>每组依次验证静止、双向侧推、倒车、左右转和随机扰动。剔除触发保护或末尾 0.2 秒内仍超出 ±0.2° 跟踪误差的候选。按误差 RMS、恢复时间和限幅率加权，分数越低越好。</p>' +
      (tests.length
        ? '<table><tr><th>Kp / Kd</th><th>七项平均分</th><th>峰值 rpm</th></tr>' +
          tests
            .slice(0, 5)
            .map(
              (t) =>
                '<tr><td>' +
                t.kp +
                ' / ' +
                t.kd +
                '</td><td>' +
                t.score.toFixed(3) +
                '</td><td>' +
                t.peak.toFixed(0) +
                '</td></tr>',
            )
            .join('') +
          '</table>' +
          btn('best', Settings2, '应用最优组并重新仿真', 'primary wide')
        : '<p class="warning">没有通过全部工况的组合。请查看批量测试的停机原因。</p>') +
      btn('saveTests', Download, '下载全部 175 项结果', 'wide'),
  )
  on('saveTests', () => download(JSON.stringify({ params: P, all }, null, 2), 'PB01-search.json'))
  if (tests.length)
    on('best', () => {
      P.kp = tests[0].kp
      P.kd = tests[0].kd
      C.on = true
      imported = null
      drivetrain = false
      tuning = true
      setCommand(0.24, 0)
      $('modal').close()
      navigate(0)
      reset()
    })
}
on('export', () => {
  let f = {
    ...ASSETS,
    'experiment.json': JSON.stringify(recording),
    'simulation.json': JSON.stringify({ P, C, S }, null, 2),
    'telemetry.csv': csv(),
  }
  for (let [k, v] of Object.entries(parts())) f['mechanical/' + k] = v
  f['index.html'] = window.bootHtml
  archive(f, 'Pelican-Lab-PB01')
})
if (window.phoneLinks && location.protocol === 'http:') {
  let link = new EventSource('/events'),
    heartbeat,
    lastSent = 0
  link.onmessage = (e) => {
    if (replay) return
    let { v, d, stop } = JSON.parse(e.data)
    clearTimeout(heartbeat)
    setCommand(v / 1000, d)
    heartbeat = setTimeout(() => setCommand(0, 0), 300)
    if (stop && running) setPlay(false)
    if (Date.now() - lastSent > 140) {
      lastSent = Date.now()
      fetch(
        '/status?v=' +
          [
            +running,
            +!!S.fall,
            Math.round((S.tilt * 180000) / Math.PI),
            Math.round((S.omega * 30) / Math.PI),
            Math.round(S.v * 1000),
          ].join(','),
        { method: 'POST', headers: { 'X-PB': '1' } },
      ).catch(() => {})
    }
  }
}
function trajectory(data) {
  let cv = $('big'),
    g = cv.getContext('2d'),
    w = cv.clientWidth,
    h = cv.clientHeight
  cv.width = 2 * w
  cv.height = 2 * h
  g.scale(2, 2)
  let xs = data.map((r) => r[8]),
    ys = data.map((r) => r[9]),
    l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...ys),
    b = Math.max(...ys)
  let m = Math.min((w - 44) / Math.max(r - l, 0.25), (h - 52) / Math.max(b - t, 0.25)),
    x = (a) => w / 2 + (a - (r + l) / 2) * m,
    y = (a) => h / 2 + (a - (b + t) / 2) * m
  g.beginPath()
  g.strokeStyle = '#dbe7e9'
  for (let a = 0; a < w; a += 30) {
    g.moveTo(a, 0)
    g.lineTo(a, h)
  }
  for (let a = 0; a < h; a += 30) {
    g.moveTo(0, a)
    g.lineTo(w, a)
  }
  g.stroke()
  g.strokeStyle = '#007f77'
  g.lineWidth = 2.7
  g.beginPath()
  for (let row of data) g.lineTo(x(row[8]), y(row[9]))
  g.stroke()
  for (let i of [0, data.length - 1]) {
    g.fillStyle = i ? '#ea822b' : '#007f77'
    g.beginPath()
    g.arc(x(xs[i]), y(ys[i]), 4, 0, 2 * Math.PI)
    g.fill()
  }
  g.fillStyle = '#354851'
  g.font = '12px sans-serif'
  g.fillText(
    '窗口里程 ' + (data.at(-1)[11] - data[0][11]).toFixed(2) + ' m · 每格 ' + (30 / m).toFixed(2) + ' m',
    5,
    14,
  )
}
window.addEventListener('hashchange', () => navigate(inGuide() ? 5 : 0))
navigate(inGuide() ? 5 : 0)
reset()
requestAnimationFrame(frame)

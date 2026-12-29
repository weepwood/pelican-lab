import {
  BookOpen,
  Boxes,
  Search,
  FileDown,
  ChevronRight,
  ChevronLeft,
  Download,
  ArrowUpRight,
  Check,
  Box,
  Maximize,
  Wrench,
  CodeXml,
  CircuitBoard,
  ClipboardList,
  Printer,
  Copy,
  CircleCheck,
  TriangleAlert,
  FileCode2,
  ArrowRight,
} from 'lucide'
import { catalog, groups, inventoryCSV, sources, meshSize } from './catalog.js'
import { art, drawPart, devDiagram } from './illustrations.js'
import { chapters } from './chapters.js'
import { diagram } from './driveView.js'
import { stepSolid } from './step.js'
import { inspect } from './engineering.js'

const tabs = [
  ['materials', '物料展示', Boxes],
  ['assembly', '拼装说明', Wrench],
  ['firmware', '程序开发', CodeXml],
  ['circuit', '电路设计', CircuitBoard],
]
const gpio = {
  U: 4,
  V: 5,
  W: 6,
  EN_FOC: 7,
  IN1: 15,
  IN2: 16,
  STEER: 17,
  EA: 18,
  EB: 8,
  CS_IMU: 9,
  CS_MAG: 10,
  MOSI: 11,
  SCK: 12,
  MISO: 13,
  nSLEEP: 14,
  IA: 1,
  IB: 2,
  KEY: 42,
  nFAULT: 41,
}
const meaning = {
  U: '三相 PWM · U',
  V: '三相 PWM · V',
  W: '三相 PWM · W',
  EN_FOC: '无刷驱动使能',
  IN1: '行驶 IN1',
  IN2: '行驶 IN2',
  STEER: '舵机 PWM',
  EA: '后轮编码器 A',
  EB: '后轮编码器 B',
  CS_IMU: 'ICM-42688-P 片选',
  CS_MAG: 'AS5048A 片选',
  MOSI: 'SPI 主发',
  SCK: 'SPI 时钟',
  MISO: 'SPI 主收',
  nSLEEP: 'H 桥休眠',
  IA: 'A 相电流',
  IB: 'B 相电流',
  KEY: '联锁输入',
  nFAULT: '驱动故障',
  '3V3': '逻辑电源',
  GND: '信号地',
  RESET: '开发板复位',
}
export function netlist(csv) {
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((r) => r.split(','))
  return rows.map(([id, pin, signal]) => {
    const header = rows.find((a) => a[2] === signal && ['J1', 'J2'].includes(a[0]))
    const own = ['J1', 'J2'].includes(id)
    const board = own ? [id, pin] : header
    return {
      id,
      pin,
      signal,
      gpio: gpio[signal],
      meaning: meaning[signal] || '未分配',
      board: board ? (board[0] === 'J1' ? 'J1' : 'J3') + '-' + board[1] : '—',
    }
  })
}
const $ = (s) => document.getElementById(s)
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const number = (i) => String(i + 1).padStart(2, '0')
const read = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem('pb01.guide.v1') || '[]'))
  } catch {
    return new Set()
  }
}
const done = read()
const remember = () => {
  try {
    localStorage.setItem('pb01.guide.v1', JSON.stringify([...done]))
  } catch {}
}
const state = {
  group: -1,
  query: '',
  pending: false,
  selected: 'devkit',
  step: { assembly: 0, firmware: 0, circuit: 0 },
}
const link = (key, title) => `<a target="_blank" rel="noreferrer" href="${sources[key]}">${title} ↗</a>`
export function showGuide({ P, ic, archive, download, subset, parts, preview, assembly, popup, jump }) {
  const root = $('buildGuide')
  const list = catalog(P),
    items = Object.fromEntries(list.map((o) => [o.id, o]))
  const data = chapters(P)
  const [, requested, arg] = location.hash.split('/')
  const key = tabs.some(([id]) => id === requested) ? requested : 'materials'
  if (key === 'materials' && Object.hasOwn(items, arg)) {
    if (!matches().some((o) => o.id === arg)) {
      state.group = -1
      state.query = ''
      state.pending = false
    }
    state.selected = arg
  }
  if (key !== 'materials')
    state.step[key] = arg && Number.isInteger(+arg) && data[key][+arg - 1] ? +arg - 1 : 0
  const isList = key === 'materials'
  const content = tabs.find((t) => t[0] === key)
  const nextURL = (page, sub = '') => '#guide/' + page + (sub ? '/' + sub : '')
  const action = (id, icon, text, cls = '') =>
    `<button type="button" id="${id}" class="${cls}">${ic(icon, 16)}${text}</button>`
  const buttons =
    action('printGuide', Printer, '打印') +
    (isList
      ? action('getList', FileDown, '下载清单', 'primary')
      : action(
          'getKit',
          Download,
          key === 'assembly' ? '机械文件' : key === 'firmware' ? '固件工程' : '接口板工程',
          'primary',
        ))
  root.innerHTML = `<div class="guideHeading"><div><div class="gKicker">PB-01　/　PELICAN LAB</div><h1>物料与制作指南</h1></div><div class="gActions">${buttons}</div></div>
 <div class="gTabs">${tabs.map(([id, title, icon]) => `<a href="${nextURL(id)}" ${key === id ? 'aria-current="page"' : ''}>${ic(icon, 18)}${title}${id === 'materials' ? '<span>' + list.length + '</span>' : ''}</a>`).join('')}</div>
 <div class="guideGrid"><section class="indexBox" id="gIndex"></section><article class="gArticle" id="gMain"></article></div><div id="gPrint"></div>`
  const main = $('gMain'),
    index = $('gIndex')
  const materialLink = (id) =>
    `<a class="gTag" href="${nextURL('materials', id)}">${items[id].name}${ic(ArrowUpRight, 13)}</a>`
  const safety =
    '<div class="gCaution">' +
    ic(TriangleAlert, 17) +
    '<span>原型尚未上板验证。保持动力断开与固件默认禁能，先完成电气检查、限位和防护验证。</span></div>'
  function full(title, html) {
    popup(title, '<div class="gWide">' + html + '</div>')
    $('modal').classList.add('big')
    $('modal').addEventListener('close', () => $('modal').classList.remove('big'), { once: true })
  }
  function exportKit(kind) {
    if (kind === 'assembly') archive(parts(), 'PB01-mechanical')
    if (kind === 'firmware') archive({ ...subset('firmware/'), ...subset('web/') }, 'PB01-firmware')
    if (kind === 'circuit') archive(subset('hardware/'), 'PB01-board')
  }
  function matches() {
    const words = state.query.toLowerCase().trim().split(/\s+/)
    return list.filter(
      (o) =>
        (state.group < 0 || o.group === state.group) &&
        (!state.pending || (!o.parent && !done.has('item-' + o.id))) &&
        words.every((w) =>
          [o.id, o.name, o.desc, o.size, o.material, o.kind, o.role, o.check, o.file, groups[o.group]]
            .join(' ')
            .toLowerCase()
            .includes(w),
        ),
    )
  }
  function detail(o) {
    if (!o) {
      main.innerHTML =
        '<div class="gEmpty">' +
        ic(Search, 34) +
        '<h2>没有匹配的物料</h2><p>试试「齿轮」「SPI」或清除筛选条件。</p>' +
        action('gClear', Boxes, '显示全部') +
        '</div>'
      $('gClear').onclick = () => {
        state.query = ''
        state.group = -1
        state.pending = false
        renderList()
      }
      return
    }
    const built = o.parent,
      isPart = !!o.file
    const order =
      o.group === 2 || o.group === 3
        ? ['assembly', 'circuit', 'firmware']
        : ['devkit', 'soc', 'wroom', 'uart', 'ldo', 'rgb', 'usb'].includes(o.id)
          ? ['firmware', 'circuit', 'assembly']
          : ['circuit', 'firmware', 'assembly']
    const chapter = order.find((k) => data[k].some((s) => s.parts.includes(o.id))) || 'assembly'
    const step = data[chapter].findIndex((s) => s.parts.includes(o.id))
    const related = list.filter((m) => m.parent === o.id)
    const ref = o.ref ? link(o.ref, '厂商资料') : ''
    const caption = isPart
      ? 'STL 投影 · ' + o.file + '.stl'
      : o.id === 'devkit'
        ? '尺寸示意 · mm'
        : o.id === 'carrier'
          ? '接口板顶视图'
          : '外形示意 · 非等比例'
    const graphic = isPart
      ? '<canvas id="gModel"></canvas>'
      : o.id === 'devkit'
        ? devDiagram()
        : o.id === 'carrier'
          ? ASSETS['hardware/layout.svg']
          : art(o.art)
    main.innerHTML = `<div class="gTitle"><div><div class="gKicker">${groups[o.group]}　/　${o.kind}</div><h2>${o.name}</h2><p>${o.desc}</p></div>
  ${built ? materialLink(built) : '<button class="picked" id="gPick" aria-pressed="' + done.has('item-' + o.id) + '">' + ic(Check) + '<span>' + (done.has('item-' + o.id) ? '已备齐' : '标记备齐') + '</span></button>'}</div>
  <div class="gFigure"><span>${caption}</span>${graphic}<button id="gExpand" title="放大图示" aria-label="放大图示">${ic(Maximize, 16)}</button></div>
  <dl class="gSpecs">${[
    ['尺寸与规格', o.size],
    ['材料 / 接口', o.material],
    ['用量', o.qty],
  ]
    .map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>')
    .join('')}</dl>
  <div class="gFacts">${isPart ? '<p><strong>外形</strong><span>STL 外包络（X × Y × Z）　' + meshSize(preview(o.file)) + '</span></p>' : ''}<p><strong>用途</strong><span>${o.role}</span></p><p><strong>复核</strong><span>${o.check}</span></p>
  ${built ? '<p><strong>备料</strong><span>按上级组件配套，无需重复采购。' + materialLink(built) + '</span></p>' : ''}
  ${related.length ? '<p><strong>包含</strong><span>' + related.map((m) => materialLink(m.id)).join('') + '</span></p>' : ''}</div>
  <div class="gFooter"><a class="gGuideLink" href="${nextURL(chapter, Math.max(0, step) + 1)}">${ic(BookOpen, 16)}${tabs.find((t) => t[0] === chapter)[1]}${ic(ChevronRight, 14)}</a>${ref}
  ${o.model ? action('gLocate', Box, '整车定位') : ''}
  ${o.formats.map((f) => action('part' + f, Download, f)).join('')}${o.id === 'carrier' ? action('carrierKit', Download, 'KiCad 工程') : ''}</div>`
    if (isPart) drawPart($('gModel'), preview(o.file))
    $('gExpand').onclick = () => {
      full(o.name, isPart ? '<canvas id="expandedPart"></canvas>' : graphic)
      if (isPart) drawPart($('expandedPart'), preview(o.file))
    }
    if (o.model) $('gLocate').onclick = () => jump('model', o.model)
    if ($('carrierKit')) $('carrierKit').onclick = () => exportKit('circuit')
    for (const f of o.formats)
      $('part' + f).onclick = () => {
        const buf = preview(o.file)
        download(f === 'STL' ? buf : stepSolid(o.file, buf), o.file + '.' + f.toLowerCase())
      }
    if (!built)
      $('gPick').onclick = () => {
        const id = 'item-' + o.id
        if (done.has(id)) done.delete(id)
        else done.add(id)
        remember()
        updateList()
      }
  }
  function updateList() {
    const found = matches(),
      total = list.filter((o) => !o.parent)
    const selected = found.find((o) => o.id === state.selected) || found[0]
    if (selected) state.selected = selected.id
    const hashItem = location.hash.split('/')[2]
    if (hashItem && hashItem !== selected?.id)
      history.replaceState(null, '', nextURL('materials', selected?.id))
    $('gCount').textContent = found.length + ' 条'
    $('gProgress').textContent =
      '已备 ' + total.filter((o) => done.has('item-' + o.id)).length + ' / ' + total.length
    const box = $('gItems')
    const scroll = box.scrollTop
    box.innerHTML = found
      .map(
        (o) =>
          `<button data-row="${o.id}" aria-pressed="${o === selected}"><span class="gThumb">${art(o.art, true)}</span><span class="gLabel"><b>${o.name}</b><small>${o.desc}</small></span><span class="gQty">${o.parent ? '内含' : done.has('item-' + o.id) ? ic(CircleCheck, 18) : o.qty}</span></button>`,
      )
      .join('')
    box.scrollTop = scroll
    box.querySelectorAll('button').forEach(
      (button) =>
        (button.onclick = () => {
          state.selected = button.dataset.row
          history.replaceState(null, '', nextURL('materials', state.selected))
          box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button))
          detail(items[state.selected])
          if (innerWidth <= 800 || main.getBoundingClientRect().top < 0)
            main.scrollIntoView({ block: 'start' })
        }),
    )
    detail(selected)
  }
  function renderList() {
    index.innerHTML = `<div class="gFilter"><div class="gSearch">${ic(Search, 18)}<input type="search" placeholder="搜索零件、型号或规格" id="gQuery" aria-label="搜索零件、型号或规格"></div>
  <div class="gCats">${['全部', ...groups].map((s, i) => '<button data-group="' + (i - 1) + '" aria-pressed="' + (state.group === i - 1) + '">' + s + '</button>').join('')}</div>
  <div class="gStats"><span id="gCount"></span><label><input type="checkbox" id="gPending">只看待备</label><span id="gProgress"></span></div></div>
  <div id="gItems"></div>`
    $('gQuery').value = state.query
    $('gQuery').oninput = (e) => {
      state.query = e.target.value
      $('gItems').scrollTop = 0
      updateList()
    }
    $('gPending').checked = state.pending
    $('gPending').onchange = (e) => {
      state.pending = e.target.checked
      renderList()
    }
    index.querySelectorAll('[data-group]').forEach(
      (b) =>
        (b.onclick = () => {
          state.group = +b.dataset.group
          renderList()
        }),
    )
    updateList()
    const current = index.querySelector('[data-row][aria-pressed=true]')
    if (current) $('gItems').scrollTop = Math.max(0, current.offsetTop - 65)
  }
  function csvButton(id, rows, name) {
    $(id).disabled = !rows.length
    $(id).onclick = () => {
      download(inventoryCSV(rows, preview), 'PB01-' + name + '.csv', 'text/csv;charset=utf-8')
      $('modal').close()
    }
  }
  if (isList) {
    renderList()
    $('getList').onclick = () => {
      const pending = list.filter((o) => !o.parent && !done.has('item-' + o.id))
      popup(
        '下载物料清单',
        '<p>CSV 包含当前模型尺寸、数量、选型注意事项和资料链接。待备清单排除已勾选和随组件提供的条目。</p>' +
          action('allCSV', FileDown, '完整目录 · ' + list.length + ' 条', 'wide primary') +
          action('filteredCSV', FileDown, '当前筛选 · ' + matches().length + ' 条', 'wide') +
          action('pendingCSV', ClipboardList, '待备清单 · ' + pending.length + ' 条', 'wide'),
      )
      csvButton('allCSV', list, 'catalog')
      csvButton('filteredCSV', matches(), 'selection')
      csvButton('pendingCSV', pending, 'pending')
    }
  }

  const nets = netlist(ASSETS['hardware/header.csv'])
  function pinTable(id = 'all') {
    const rows = nets.filter((r) => (id === 'all' ? !['J1', 'J2'].includes(r.id) : id === '*' || r.id === id))
    return (
      '<div class="gTable"><table><thead><tr><th>接口板</th><th>网络</th><th>开发板</th><th>GPIO</th><th>功能</th></tr></thead><tbody>' +
      rows
        .map(
          (o) =>
            '<tr><td>' +
            o.id +
            '-' +
            o.pin +
            '</td><td>' +
            (o.signal || '—') +
            '</td><td>' +
            o.board +
            '</td><td>' +
            (o.gpio ?? '—') +
            '</td><td>' +
            o.meaning +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div>'
    )
  }
  function visual(v, print = false) {
    if (v === 'pins')
      return print
        ? pinTable('*')
        : '<div class="row"><h3>接口速查</h3><select class="profile" id="gNet" aria-label="按连接器筛选"><option value="all">J3–J9 外设</option>' +
            Array.from({ length: 9 }, (_, i) => '<option>J' + (i + 1) + '</option>').join('') +
            '</select></div><div id="gPinTable">' +
            pinTable() +
            '</div>'
    if (v === 'fault')
      return (
        '<table><tr><th>代码</th><th>含义与排查方向</th></tr>' +
        [
          '姿态校验失败，检查 IMU 与静止条件',
          '默认禁能，可检查传感器与日志',
          '联锁或驱动初始化未通过',
          '人为停机，排查停机原因',
          '联锁断开或外部驱动故障',
          '控制周期超时，检查阻塞与任务耗时',
          '倾角或动量轮转速越限',
        ]
          .map((s, i) => '<tr><td>' + (i + 1) + '</td><td>' + s + '</td></tr>')
          .join('') +
        '</table>'
      )
    if (v === 'flow')
      return (
        '<div class="gFlow">' +
        ['IMU 采样', '互补滤波', '倾角与轮速反馈', '限幅与保护', '力矩指令']
          .map((x) => '<span>' + x + '</span>')
          .join(ic(ArrowRight, 16)) +
        '</div>'
      )
    const svg =
      v === 'dev'
        ? devDiagram()
        : v === 'gear'
          ? diagram()
          : v === 'layout' || v === 'wiring'
            ? ASSETS['hardware/' + v + '.svg']
            : v === 'shell'
              ? art('shell')
              : assembly()
    return (
      '<div class="gDiagram">' +
      svg +
      (print ? '' : '<button id="gZoom" aria-label="放大图纸">' + ic(Maximize) + '</button>') +
      '</div>'
    )
  }
  function text(step) {
    return '<ol class="gInstructions">' + step.actions.map((a) => '<li>' + a + '</li>').join('') + '</ol>'
  }
  function refs() {
    const ids =
      key === 'firmware' ? ['dev', 'schematic', 'imu', 'foc'] : ['drawing', 'dev', 'bridge', 'mag', 'foc']
    return key === 'assembly'
      ? ''
      : '<div class="gRefs">参考资料　' +
          ids
            .map((k) =>
              link(
                k,
                {
                  dev: '乐鑫开发板',
                  schematic: '板卡原理图',
                  drawing: '尺寸图',
                  imu: 'TDK',
                  bridge: 'TI',
                  mag: 'ams OSRAM',
                  foc: 'SimpleFOC',
                }[k],
              ),
            )
            .join('　') +
          '</div>'
  }
  if (!isList) {
    const steps = data[key],
      i = state.step[key],
      step = steps[i],
      token = key + '-' + i
    const completed = steps.filter((_, j) => done.has(key + '-' + j)).length
    const go = (name, id, dir) =>
      '<a class="gGuideLink" href="' +
      nextURL(name, id) +
      '">' +
      (dir ? ic(ChevronLeft, 16) + '上一步' : '下一步' + ic(ChevronRight, 16)) +
      '</a>'
    index.innerHTML =
      '<div class="gSteps"><div class="row"><h2>' +
      content[1] +
      '</h2><span>已验收 ' +
      completed +
      ' / ' +
      steps.length +
      '</span></div><progress value="' +
      completed +
      '" max="' +
      steps.length +
      '"></progress>' +
      steps
        .map(
          (s, j) =>
            `<a href="${nextURL(key, j + 1)}" ${i === j ? 'aria-current="step"' : ''}><span>${done.has(key + '-' + j) ? ic(Check, 16) : number(j)}</span>${s.name}${ic(ChevronRight, 15)}</a>`,
        )
        .join('') +
      '<p>勾选下方验收项后，进度会保存在当前浏览器。</p></div>' +
      safety
    const issues = inspect(P).filter((r) => r.gap <= 0)
    main.innerHTML = `<div class="gTitle"><div><div class="gKicker">STEP　${number(i)} / ${steps.length.toString().padStart(2, '0')}</div><h2>${step.name}</h2><p>${step.desc}</p></div></div>
  ${key === 'assembly' && issues.length ? '<div class="gCaution">当前装配需复核　' + issues.map((r) => r.label + ' ' + r.gap.toFixed(1) + ' mm').join('、') + '</div>' : ''}
  <div class="gTags">${step.parts.map(materialLink).join('')}</div>
  ${visual(step.visual)}
  ${text(step)}
  ${step.code ? '<div class="gCode"><pre id="gCommand">' + esc(step.code) + '</pre>' + action('gCopy', Copy, '复制') + '</div>' : ''}
  <label class="gVerify"><input id="gDone" type="checkbox" ${done.has(token) ? 'checked' : ''}><span><b>验收确认</b>　${step.verify}</span></label>
  <div class="gFooter">${i ? go(key, i, true) : ''}
  ${step.file ? action('gSource', FileCode2, step.file.split('/').pop()) : ''}
  ${key === 'assembly' ? action('gView', Box, '装配视图') : step.visual === 'pins' ? action('gNetCSV', Download, '排针表') : ''}
  ${i < steps.length - 1 ? go(key, i + 2, false) : '<a class="gGuideLink" href="#guide">返回物料展示</a>'}</div>${refs()}`
    $('getKit').onclick = () => exportKit(key)
    $('gDone').onchange = (e) => {
      if (e.target.checked) done.add(token)
      else done.delete(token)
      remember()
      const el = $('gDone'),
        y = el.getBoundingClientRect().top
      showGuide({ P, ic, archive, download, subset, parts, preview, assembly, popup, jump })
      window.scrollBy(0, $('gDone').getBoundingClientRect().top - y)
      $('gDone').focus({ preventScroll: true })
    }
    if ($('gZoom')) $('gZoom').onclick = () => full(step.name, main.querySelector('.gDiagram svg').outerHTML)
    if ($('gNet')) $('gNet').onchange = (e) => ($('gPinTable').innerHTML = pinTable(e.target.value))
    if ($('gNetCSV'))
      $('gNetCSV').onclick = () => download(ASSETS['hardware/header.csv'], 'header.csv', 'text/csv')
    if ($('gSource'))
      $('gSource').onclick = () => full(step.file, '<pre>' + esc(ASSETS[step.file]) + '</pre>')
    if ($('gView')) $('gView').onclick = () => jump('assembly')
    if ($('gCopy'))
      $('gCopy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(step.code)
          $('gCopy').textContent = '已复制'
        } catch {
          const range = document.createRange()
          range.selectNodeContents($('gCommand'))
          getSelection().removeAllRanges()
          getSelection().addRange(range)
          $('gCopy').textContent = '已选中'
        }
      }
  }
  const printContent = () =>
    isList
      ? '<table><thead><tr><th>名称</th><th>规格</th><th>用量</th><th>类型</th><th>复核</th></tr></thead><tbody>' +
        matches()
          .map(
            (o) =>
              '<tr><td>' +
              o.name +
              '</td><td>' +
              o.size +
              '</td><td>' +
              o.qty +
              '</td><td>' +
              o.kind +
              '</td><td>' +
              o.check +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table>'
      : safety +
        data[key]
          .map(
            (s, j) =>
              '<section><h2>' +
              content[1] +
              '　' +
              number(j) +
              '　' +
              s.name +
              '</h2><p>' +
              s.desc +
              '</p>' +
              visual(s.visual, true) +
              text(s) +
              (s.code ? '<pre>' + esc(s.code) + '</pre>' : '') +
              '<b>□ 验收　' +
              s.verify +
              '</b></section>',
          )
          .join('') +
        refs()
  $('printGuide').onclick = () => window.print()
  window.onbeforeprint = () => {
    if (!root.hidden) $('gPrint').innerHTML = '<h2>' + content[1] + '</h2>' + printContent()
  }
}

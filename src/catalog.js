import { layout } from './engineering.js'
import { shafts, solidParts } from './transmission.js'

// Product-level purchases, their included silicon, and fabricated parts share
// one index. Nested entries are deliberately excluded from the picking list.
export const sources = {
  dev: 'https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html',
  schematic: 'https://dl.espressif.com/dl/schematics/SCH_ESP32-S3-DevKitC-1_V1.1_20221130.pdf',
  uart: 'https://www.silabs.com/documents/public/data-sheets/cp2102n-datasheet.pdf#page=33',
  magChip: 'https://www.mouser.com/datasheet/2/588/asset_pdf_25493108-3418798.pdf#page=34',
  drawing: 'https://dl.espressif.com/dl/schematics/esp_idf/DXF_ESP32-S3-DevKitC-1_V1.1_20220429.pdf',
  module: 'https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf#page=42',
  cpu: 'https://documentation.espressif.com/esp32_s3_datasheet_en.pdf',
  imu: 'https://invensense.tdk.com/wp-content/uploads/2020/04/ds-000347_icm-42688-p-datasheet.pdf#page=55',
  mag: 'https://look.ams-osram.com/m/d6b55afbdfe4b3d0/original/AS5048_UG000223_1-00.pdf',
  bridge: 'https://www.ti.com/product/DRV8833',
  foc: 'https://docs.simplefoc.com/inline_current_sense',
}
export const groups = ['主控与传感', '驱动与供电', '传动与车架', '外壳与连杆', '连接与防护']
export function catalog(p) {
  const list = [],
    { items } = layout(p)
  let group = 0
  function add(
    id,
    name,
    desc,
    qty,
    size,
    material,
    role,
    check,
    art,
    model = '',
    file = '',
    ref = '',
    parent = '',
  ) {
    const row = { id, name, desc, qty, size, material, role, check, art, model, file, group, ref, parent }
    row.kind = parent
      ? '已包含'
      : file
        ? '加工件'
        : id === 'carrier'
          ? '板卡草案'
          : size.includes('待选')
            ? '待选型'
            : '外购件'
    row.formats = file ? (solidParts.includes(file) ? ['STL', 'STEP'] : ['STL']) : []
    list.push(row)
  }
  const mm = (n) => +n.toFixed(2)
  add(
    'devkit',
    'ESP32-S3-DevKitC-1',
    '主控开发板 · v1.1',
    '1 块',
    '25.40 × 62.74 mm',
    '2 × 22 针',
    '运行姿态估计、三路电机控制和 Wi-Fi 遥控。首轮开发使用成品板与 USB 数据线。',
    '宽、长按乐鑫尺寸图。两列中心距 22.86 mm，针距 2.54 mm。核对实板版本、排针方向、天线与双 USB 伸出空间。',
    'dev',
    'pcb',
    '',
    'drawing',
  )
  add(
    'carrier',
    'PB-01 逻辑接口板',
    '双层转接板 · J1–J9',
    '1 块',
    '51.4 × 62 × 1.6 mm',
    'FR-4 · 双层',
    '将开发板两排引脚分配给传感器、驱动逻辑和联锁。动力电源和相线在外部布线。',
    '板厚与含模块厚 14 mm 为模型假设。接口板比开发板短，先用排线核对，确认天线禁布、插拔方向及安装孔再打样。',
    'carrier',
    'pcb',
  )
  add(
    'imu',
    'ICM-42688-P 模块',
    '六轴惯性传感器模块',
    '1 块',
    '模块待选 · 芯片 2.5 × 3 × 0.91 mm',
    'LGA-14 · SPI',
    '加速度与角速度用于估计横滚角。传感板刚性固定在车架，IMU 的 X 轴沿车长，Z 轴朝上。',
    '与磁编共用 SCK、MOSI 和 MISO。片选 GPIO9。模块供电与逻辑电平按实际板卡确认，封装尺寸不能作为安装孔距。',
    'imu',
    '',
    '',
    'imu',
  )
  add(
    'mag',
    'AS5048A 模块',
    '动量轮磁编码器模块',
    '1 块',
    '参考板 22 × 28 mm',
    '14 位 · SPI',
    '测量平衡电机轴的位置。尺寸参考 AS5048-AB 评估板，四个 Ø2.6 mm 孔。',
    '选 SPI 的 A 型，片选 GPIO10。确认磁铁方向、同轴度与气隙。实际模块和排针空间须复测。',
    'mag',
    'motor',
    '',
    'mag',
  )
  add(
    'wroom',
    'ESP32-S3-WROOM-1',
    '主控模组 · 板载示例',
    '1 颗',
    '18 × 25.5 mm',
    'PCB 天线版',
    '集成 ESP32-S3 和无线电路。选用 WROOM-1 版开发板时随板提供。',
    '检查丝印。1U、2 等版本外形和天线不同，勿按此尺寸通用开孔。',
    'module',
    'pcb',
    '',
    'module',
    'devkit',
  )
  add(
    'soc',
    'ESP32-S3',
    '微控制器 · 模组内',
    '1 颗',
    '7 × 7 mm',
    'QFN-56',
    '处理姿态采样、速度环、保护和网络任务。',
    '封装尺寸只用于识别。开发板方案无需单独焊接主控。',
    'chip',
    'pcb',
    '',
    'cpu',
    'wroom',
  )
  add(
    'imuic',
    'ICM-42688-P 芯片',
    '惯性传感器 · 板载',
    '1 颗',
    '2.5 × 3 × 0.91 mm',
    'LGA-14',
    '测量三轴加速度与三轴角速度。',
    '配套模块购入时已包含。芯片封装尺寸与传感板安装孔分别核对。',
    'lga',
    '',
    '',
    'imu',
    'imu',
  )
  add(
    'magic',
    'AS5048A 芯片',
    '磁角度传感器 · 板载',
    '1 颗',
    '5 × 6.4 mm · 含引脚',
    'TSSOP-14 · 0.65 mm',
    '检测转子磁铁的方向，经 SPI 输出绝对角度。',
    '核对 A 型丝印和封装中心。磁铁按传感器数据手册和实物安装，预留气隙。',
    'tssop',
    'motor',
    '',
    'magChip',
    'mag',
  )
  add(
    'uart',
    'CP2102N',
    'USB 转串口 · U3',
    '1 颗',
    '5 × 5 mm',
    'QFN-28',
    '开发板 UART 口的桥接芯片。原生 USB 口直连主控。',
    '参考 v1.1 原理图 CP2102N-A02-GQFN28。根据板卡丝印选择串口。',
    'uart',
    'pcb',
    '',
    'uart',
    'devkit',
  )
  add(
    'ldo',
    'SGM2212-3.3',
    '板载稳压器 · U2',
    '1 颗',
    'SOT-223-3 封装',
    '3.3 V · LDO',
    '为开发板提供逻辑电源。',
    '参考 v1.1 原理图 SGM2212-3.3XKC3G/TR。按实板核查散热与可用余量，不从逻辑排针给执行器供电。',
    'ldo',
    'pcb',
    '',
    'schematic',
    'devkit',
  )
  add(
    'rgb',
    'SK68XXMINI-HS',
    '可寻址 RGB 灯 · D6',
    '1 颗',
    '随开发板 · 按实板复核',
    'GPIO38 · v1.1',
    '主控板上的可编程指示灯。当前控制程序未驱动此灯。',
    '开发板早期版本使用不同的 GPIO，核实版本后再复用。',
    'led',
    'pcb',
    '',
    'schematic',
    'devkit',
  )
  add(
    'magnet',
    '编码器磁铁',
    '动量轮轴端磁体',
    '1 枚',
    '直径与高度待选',
    '径向充磁',
    '为 AS5048A 提供旋转磁场。',
    '按编码器与轴端结构选型，核对是否随模块提供。固定、偏心和间隙均需验证。',
    'ring',
    'motor',
    '',
    'mag',
  )
  group = 1
  add(
    'drive',
    'N20 减速电机',
    '后轮行驶 · 带 AB 编码器',
    '1 台',
    '15 × 13 × 26 mm',
    '6 V · 模型包络',
    '小齿轮驱动后轴。当前轮径下，0.20 m/s 需要减速箱输出约 ' +
      mm((60 * 0.2 * 2) / (2 * Math.PI * p.radius * 0.001)) +
      ' rpm。',
    '尺寸不含伸出轴。核对 Ø3 D 轴、螺孔、带载转速、堵转电流与输入电平。',
    'drive',
    'drive',
  )
  add(
    'encoder',
    'AB 增量编码器',
    '行驶电机尾部',
    '1 套',
    '随电机 · 实测尾部净空',
    '双通道',
    'GPIO18 统计 A 相上升沿，GPIO8 读取 B 相判向。',
    '每后轮一圈的计数包含减速箱与 2∶1 外传动。固件中的 360 为占位值。',
    'imu',
    'drive',
    '',
    '',
    'drive',
  )
  add(
    'bridge',
    'DRV8833 驱动模块',
    '有刷直流电机 H 桥',
    '1 块',
    '模型 27 × 15 mm · 模块待选',
    '6 V 支路',
    '驱动 N20。J4 提供 IN1 和 IN2，J5 提供 nSLEEP。',
    '核查引出脚、散热和电流。VM 工作范围按 TI 为 2.7–10.8 V，不可直接接 3S 电池。',
    'bridge',
    'drive',
    '',
    'bridge',
  )
  add(
    'bridgeic',
    'DRV8833',
    '双 H 桥芯片 · 板载',
    '1 颗',
    '5 × 6.4 或 4 × 4 mm',
    'PW / PWP / RTY',
    '模块上的功率芯片。尺寸依封装而异。',
    '核对实际封装与散热条件，不能用芯片外形推算模块外形。',
    'chip',
    'drive',
    '',
    'bridge',
    'bridge',
  )
  add(
    'motor',
    '无刷平衡电机',
    '纵轴动量轮驱动',
    '1 台',
    'Ø44 × 23 mm',
    '模型包络',
    '通过反作用力矩调节车身横滚。与行驶电机独立。',
    '核对极对数、轴径、允许转速、额定载荷和 Kt。7 极对是固件假设。',
    'motor',
    'motor',
  )
  add(
    'foc',
    '三相 FOC 驱动板',
    '3PWM + EN + 双相采样',
    '1 块',
    '板形与安装孔待选',
    '3.3 V 逻辑',
    'J3 接控制输入，J6 返回 IA、IB 和故障。电机三相接功率板。',
    '须兼容电源全电压范围、制动回生和独立限流。项目未指定功率芯片或现成板型。',
    'foc',
    'motor',
    '',
    'foc',
  )
  add(
    'sense',
    '相电流采样电路',
    '分流电阻与放大器',
    '2 路',
    '随 FOC 板选型',
    'Inline · A / B',
    '固件暂按每路 10 mΩ、20 倍增益换算。',
    '按驱动板电路校核拓扑、偏置、极性和 ADC 范围。若驱动板缺少采样，须另行设计。',
    'chip',
    'motor',
    '',
    'foc',
    'foc',
  )
  add(
    'servo',
    '位置舵机',
    '前叉转向',
    '1 台',
    '23 × 12 × 23 mm',
    '5 V · 9 g 级',
    '机身固定在车架，输出轴经等长摇臂带动前叉。',
    '核对安装耳、花键和机械中位，确认接受 3.3 V 控制信号。',
    'servo',
    'servo',
  )
  add(
    'pack',
    '3S 动力电池',
    '保护型成品电池组',
    '1 组',
    '54 × 16 × 28 mm',
    '标称 11.1 V',
    '为动力与独立稳压支路供电。当前仿真设定质量 ' + p.packMass + ' g。',
    '后箱包络为设计值。需复核实物尺寸、保护电路、允许电流和配套充电器。',
    'pack',
    'pack',
  )
  for (const [id, title, role] of [
    ['buck6', '6 V 降压模块', '为 DRV8833 单独供电'],
    ['buck5', '5 V 舵机稳压模块', '为舵机独立供电，避免堵转干扰主控'],
    ['logic', '主控稳压模块', '移动供电时为主控提供独立稳压电源'],
  ])
    add(
      id,
      title,
      '电源支路',
      '1 块',
      '模块尺寸待选',
      'DC / DC',
      role + '。',
      '核对输入上限、峰值电流和纹波。主控 USB、5V 引脚、3V3 引脚供电方式互斥。',
      'buck',
      '',
      '',
      'dev',
    )
  add(
    'charger',
    '配套充电器',
    '电池附件',
    '1 套',
    '型号待选',
    '与成品电池匹配',
    '用于电池组离车充电。',
    '按电池厂商要求选用同体系、串数及接口的成品充电器。',
    'charger',
  )
  group = 2
  shafts.forEach(({ n, name, bore, x, y }, i) =>
    add(
      'gear' + i,
      name,
      n + ' 齿 · 模数 1',
      '1 件',
      '齿顶 Ø' + (n + 2) + ' × 4 mm',
      'POM · 20°',
      '相对后轴中心坐标 (' + x + ', ' + y + ') mm，齿宽中心面 Z = 19 mm。',
      i === 2
        ? 'Ø4.2 mm 圆孔，在固定销上自由转动。'
        : 'D 孔外接径 ' + (bore * 2).toFixed(1) + ' mm。试配轴扁位，检查轴向锁紧与齿侧间隙。',
      'gear',
      'gear',
      'gear_' + i,
    ),
  )
  const part = (id, name, desc, qty, size, material, role, check, art, model, file = id) =>
    add(id, name, desc, qty, size, material, role, check, art, model, file)
  for (const [i, name] of ['后轮', '前轮'].entries())
    part(
      'wheel_' + i,
      name + '轮芯',
      i ? '随动轴承轮' : '主动轮 · D 孔',
      '1 件',
      'Ø' + mm(1.68 * p.radius) + ' × 6 mm',
      '尼龙',
      i ? '配合两侧轴承座绕固定轴旋转。' : '通过 D 形平面与后轴同步传力。',
      '装胎后目标 Ø' + 2 * p.radius + ' mm。轮胎和轴承另备。',
      'wheel',
      'wheel',
    )
  part(
    'front_bearing_cup',
    '前轮轴承座',
    '前轮两侧',
    '2 件',
    'Ø12.8 × 4.1 mm',
    '尼龙',
    '支承前轮轴承外圈。',
    '座孔 Ø9.1 mm，按试印和固定方式复核。',
    'ring',
    'bearing',
  )
  add(
    'tire',
    '轮胎',
    '前后轮胎圈',
    '2 件',
    'Ø' + p.radius * 2 + ' × 约 13 mm',
    'TPU / 橡胶',
    '胎面提供抓地力。',
    '用装车后的实际滚动周长标定车速。',
    'wheel',
    'wheel',
  )
  add(
    'bearing',
    'MR94ZZ 轴承',
    '前轮、后轴、曲柄轴',
    '6 只',
    '内 Ø4 × 外 Ø9 × 宽 4 mm',
    '轴承钢',
    '每轴两只。后轴与曲柄轴的外圈装在两侧支承板。',
    '轴颈保留圆截面，确认止推、锁紧与自由转动。',
    'ring',
    'bearing',
  )
  for (const [id, name, len, role] of [
    ['frontaxle', '前轮固定轴', 28, '前叉两侧固定'],
    ['rearaxle', '后轮活轴', 39, '连接后轮与 40 齿轮'],
    ['idler', '惰轮固定销', 14, '惰轮绕销自由旋转'],
    ['crankshaft', '曲柄活轴', 60, '连接曲柄齿轮与两侧曲柄'],
  ])
    add(
      id,
      name,
      '轴系 · 模型长度',
      '1 根',
      'Ø4 × ' + len + ' mm',
      '钢',
      role + '。',
      '检查有效轴长、垫片和防脱余量。活轴传力段需 D 形平面。',
      'rod',
      id === 'frontaxle' ? 'fork' : 'gear',
    )
  part(
    'motor_mount',
    '行驶电机安装板',
    '后轴外侧',
    '1 件',
    '27 × 29 × 4 mm',
    '铝 / 尼龙',
    '固定减速箱，电机轴中心相对后轴后移 24、抬高 18 mm。',
    '两固定孔中心距 10 mm。先核对减速箱端面。',
    'plate',
    'drive',
  )
  for (const [id, label] of [
    ['stay_left', '左支承板'],
    ['stay_drive', '传动侧支承板'],
  ])
    part(
      id,
      label,
      '后轴与曲柄轴承座',
      '1 件',
      '84 × 14 × 4 mm',
      '铝 / 尼龙',
      '两轴孔距 70 mm，座孔 Ø9.1 mm。',
      id === 'stay_drive' ? '中央销孔 Ø4.1 mm，位于距后轴 35 mm 处。' : '与传动侧板平行安装，复核同轴度。',
      'link',
      'frame',
    )
  part(
    'drive_jig',
    '传动定位试片',
    '工装 · 不计入整车',
    '1 件',
    '94 × 24 × 4 mm',
    '试印材料',
    '检查三个轴位的中心距。',
    '三孔 Ø4.2 mm。仅用于定位检查。',
    'link',
    'gear',
  )
  const link = (id, name, qty, len, t, model, role) =>
    part(
      id,
      name,
      '孔距 ' + mm(len) + ' mm',
      qty,
      '孔距 ' + mm(len) + ' × 厚 ' + t + ' mm',
      '铝 / 尼龙',
      role,
      '孔距为两轴中心距。按导出实体核验轮廓和端孔，预留紧固件空间。',
      'link',
      model,
    )
  link(
    'frame_top',
    '车架上管',
    '1 件',
    Math.hypot(p.base - 52, 9),
    6,
    'frame',
    '连接座管与前端，随轴距变化。',
  )
  link(
    'frame_down',
    '车架下管',
    '1 件',
    Math.hypot(p.base - 134, 52),
    6,
    'frame',
    '从曲柄座上方抬升，避开前轮。',
  )
  link('frame_head', '车架前段', '1 件', Math.hypot(64, 10), 5, 'frame', '连接下管和转向柱座。')
  link('fork_leg', '前叉臂', '2 件', 60, 5, 'fork', '在前轮两侧对称安装。')
  link('steering_link', '转向拉杆', '1 件', 34, 2.1, 'servo', '两端对接舵机和前叉的 14 mm 摇臂。')
  add(
    'horn',
    '转向摇臂',
    '平行四边形机构',
    '2 件',
    '有效臂长 14 mm',
    '金属 / 尼龙',
    '舵机与前叉各一只，配合拉杆。',
    '确认花键、轴心和全行程。',
    'link',
    'servo',
  )
  add(
    'support',
    '车架补件与轴套',
    '座管、后架、叉桥、把手及支撑',
    '1 套',
    '轴距 ' + p.base + ' mm · 按装配复核',
    '铝 / 尼龙',
    '连接轴承支承板、后箱、前叉及鞍座。',
    '按整车参考模型补全支架、安装孔和轴套，尚无全套加工图。',
    'rod',
    'frame',
  )
  group = 3
  for (const [id, name] of [
    ['shell_front', '鸟身前半壳'],
    ['shell_rear', '鸟身后半壳'],
  ])
    part(
      id,
      name,
      '轴向分壳 · PLA',
      '1 件',
      '合体 ' + p.shellLength + ' × Ø' + p.shellDia + ' mm',
      '壁厚 ' + p.wall + ' mm',
      '与另一半闭合，保留 Ø8 mm 走线孔。',
      '接缝定位与紧固尚需设计。核对平衡电机和轮缘防护间隙。',
      'shell',
      'shell',
    )
  for (const side of [-1, 1]) {
    const s = side < 0 ? '左' : '右'
    link('crank_' + side, s + '曲柄', '1 件', p.r, 5, 'legs', '两侧 D 孔方向相反，装配相差 180°。')
    link('thigh_' + side, s + '大腿杆', '1 件', p.a, 5, 'legs', '连接髋轴和膝轴。')
    link('shin_' + side, s + '小腿杆', '1 件', p.b, 4.5, 'legs', '连接膝轴与脚踏轴。')
  }
  add(
    'pedal',
    '脚踏与脚掌',
    '左右两组',
    '2 套',
    '踏板 17 × 3 × 12 mm',
    '尼龙 / TPU',
    '连接曲柄销和小腿。',
    '确认轴套转动顺畅、最低点离地。',
    'plate',
    'legs',
  )
  for (const [id, label] of [
    ['head', '头颈与头盔'],
    ['wings', '双翼'],
    ['basket', '前篮'],
    ['box', '后箱与板架'],
  ]) {
    const o = items[id]
    add(
      id,
      label,
      '外观与安装参考',
      o.qty + ' 件',
      o.dimensions + ' mm',
      o.material,
      o.source + '。',
      '外形参考，复核接口和紧固方式后再加工。',
      id,
      id,
    )
  }
  add(
    'fly',
    '动量轮总成',
    '钢环、轮芯与锁固件',
    '1 套',
    '外 Ø50 / 内 Ø38 × 9.4 mm',
    '钢环 / 铝盘',
    '横滚平衡，独立于后轮传动。',
    '采用经核验的额定转子总成，检查动平衡、轴承载荷和防脱，不可直接打印高速转子。',
    'ring',
    'fly',
  )
  group = 4
  add(
    'socket',
    '开发板排母',
    'PB-01 · J1 / J2',
    '2 条',
    '1 × 22P · 2.54 mm',
    '排母',
    '对接开发板两排排针，中心距 22.86 mm。',
    '第一脚方向按顶视图，确认插拔高度。',
    'pins',
    'pcb',
  )
  add(
    'headers',
    '外设排针',
    'PB-01 · J3–J9',
    '7 条',
    '4 / 5 / 6 / 4 / 2 / 2 / 1P',
    '2.54 mm',
    '按 J3 至 J9 顺序分配。',
    'J7 只引出 3V3，J8、J9 为地。禁止将动力电压引入逻辑板。',
    'pins',
    'pcb',
  )
  add(
    'hardware',
    '紧固件与铰接轴',
    '髋轴、膝轴、脚踏销、垫片、止推环',
    '1 批',
    'M2 / M3 · 长度待选',
    '五金',
    '髋轴、膝销和脚踏销模型直径约 3.1 mm。',
    '按孔位、层叠厚度和锁固方式统计，预留活动件间隙。',
    'rod',
    'frame',
  )
  for (const [id, name, desc, qty] of [
    ['harness', '动力与信号线束', '端子、排线、绝缘、应力释放', '1 批'],
    ['usb', 'USB 数据线', '兼容所选开发板的原生 USB 口', '1 条'],
    ['passive', '信号调理与保护', 'EN 与 nSLEEP 下拉、滤波、必要的电平转换', '1 批'],
    ['cutoff', '急停与保险', '独立切断动力支路、保险与回生保护', '1 套'],
    ['interlock', '硬件联锁', '台架联锁触点与驱动故障返回', '1 套'],
    ['guard', '动量轮防护罩', '独立防护和防脱结构', '1 套'],
    ['stand', '限位试验架', '刚性固定、横滚限位与防倒机构', '1 套'],
  ])
    add(
      id,
      name,
      desc,
      qty,
      '规格待选',
      '外部配套',
      desc + '。',
      '按实物、载荷、电流和失效工况核验。工程尚未完成安全验证。',
      id,
    )
  return list
}
// Axis-aligned extents of the exported mesh, distinct from nominal diameters and hole spacing.
export function meshSize(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 96; i < bytes.length; i += 50) {
    for (let j = 0; j < 9; j++) {
      const k = j % 3,
        value = view.getFloat32(i + 4 * j, true)
      lo[k] = Math.min(lo[k], value)
      hi[k] = Math.max(hi[k], value)
    }
  }
  return hi.map((v, i) => +(v - lo[i]).toFixed(2)).join(' × ') + ' mm'
}
export function inventoryCSV(list, mesh) {
  const quote = (v) => '"' + String(v).replaceAll('"', '""') + '"'
  return (
    '\ufeff' +
    [
      [
        '编号',
        '分类',
        '物料',
        '用途',
        '数量',
        '尺寸与规格',
        '材料或接口',
        '类型',
        '所属组件',
        '说明',
        '复核',
        '模型文件',
        'STL 外包络 XYZ',
        '厂商资料',
      ],
      ...list.map((o) => [
        o.id,
        groups[o.group],
        o.name,
        o.desc,
        o.qty,
        o.size,
        o.material,
        o.kind,
        list.find((a) => a.id === o.parent)?.name || o.parent,
        o.role,
        o.check,
        o.formats.map((ext) => o.file + '.' + ext.toLowerCase()).join(' '),
        o.file && mesh ? meshSize(mesh(o.file)) : '',
        sources[o.ref] || '',
      ]),
    ]
      .map((line) => line.map(quote).join(','))
      .join('\r\n')
  )
}

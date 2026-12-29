// Each step references catalog IDs and an inspection a builder can repeat.
export function chapters(p) {
  const s = (name, desc, parts, actions, verify, visual = '', code = '', file = '') => ({
    name,
    desc,
    parts: parts.split(' ').filter(Boolean),
    actions,
    verify,
    visual,
    code,
    file,
  })
  return {
    assembly: [
      s(
        '清点零件与试配',
        '先验证定位和配合，再加工整车。所有几何尺寸以毫米为单位。',
        'drive_jig bearing rearaxle crankshaft idler hardware stand',
        [
          '先在机械结构页确认轴距、轮径、曲柄和腿杆孔距，查看干涉报告。当前轴距 ' +
            p.base +
            ' mm，车轮半径 ' +
            p.radius +
            ' mm。若调整过尺寸，请从本次页面重新下载加工件。',
          '备好卡尺、直角尺和定位夹具。先做传动定位试片，测量相邻孔距 35 mm、两端孔距 70 mm。再试配 Ø4 轴、轴承和打印孔。',
          '将工件和外观参考件分开。文件名含 reference 的网格仅用于装配比对。未提供的锁紧、支撑、防护件需要根据实物补图。',
        ],
        '在断电台架上通过定位试片检查三根轴的平行度，确认无卡滞和明显晃动。',
        'assembly',
      ),
      s(
        '车架、轴承与车轮',
        '建立后轴基准，把转动件与固定件分开。',
        'stay_left stay_drive frame_top frame_down frame_head support bearing wheel_0 wheel_1 front_bearing_cup tire frontaxle',
        [
          '车头朝前，传动侧为模型 +Z 侧。有中间小孔的支承板放在传动侧。两板外侧大孔各装两只轴承，保持后轴和曲柄轴的圆轴颈同轴。',
          '后轮 D 孔随活轴转动，轴承外圈固定在支承板。前轮两侧安装轴承杯和剩余两只轴承，前轮绕前叉固定轴旋转。',
          '对照侧视基准定位车架和转向柱，复核实际轮距与套筒长度，检查线束不会碰到辐条。',
        ],
        '轮圈居中，手转前后轮没有刮蹭，固定销与活轴工作状态正确。',
        'assembly',
      ),
      s(
        '安装四齿轮传动',
        '行驶电机驱动后轮，后轮经惰轮带动曲柄。',
        'drive motor_mount gear0 gear1 gear2 gear3 rearaxle idler crankshaft',
        [
          '以后轴为原点，向车尾移 24 mm、向上移 18 mm 定位行驶电机。将 20 齿小齿轮装在 Ø3 D 轴传力段上，40 齿后轮齿轮与后轴固定。',
          '在后轴前方 35 mm 的固定销上安装 30 齿惰轮，保留自由旋转。前方 70 mm 的曲柄活轴锁紧另一只 40 齿轮。',
          '四只齿轮模数均为 1，压力角 20°，齿宽 4 mm。齿宽中面对齐 Z = 19 mm。加止推垫和轴向限位，慢转检查齿侧间隙。',
        ],
        '手转后轮一圈，电机输出轴反向两圈，惰轮反向 4/3 圈，曲柄轴同向一圈。',
        'gear',
      ),
      s(
        '连杆与转向机构',
        '左右脚错开半圈，舵机外壳固定在车架。',
        'crank_-1 crank_1 thigh_-1 thigh_1 shin_-1 shin_1 pedal fork_leg servo horn steering_link',
        [
          '按左右 D 孔装好曲柄，相差 180°。以髋轴为固定点，依次连接大腿、膝销、小腿与踏轴。孔距分别为 ' +
            p.a +
            '、' +
            p.b +
            ' mm，曲柄半径为 ' +
            p.r +
            ' mm。',
          '装前叉和车把。以车轮直行为基准，舵机输出轴和转向柱轴心相距 34 mm。用两根 14 mm 摇臂和 34 mm 拉杆构成平行四边形。',
          '在转向两端和中位各手转曲柄一圈。检查脚掌、膝杆、前轮、车身和地面之间的最小间隙。',
        ],
        '左右腿闭合且不过死点。转向机构无硬顶，车把与前轮同步。',
        'leg',
      ),
      s(
        '平衡组件与鸟身',
        '先检查电机、编码器与护罩的静态包络。',
        'motor fly mag magnet guard shell_front shell_rear head wings basket',
        [
          '固定平衡电机定子和托架，轴线沿车长。动量轮与后轮驱动没有机械连接。按传感器规格检查磁铁与编码器的定位和气隙。',
          '使用已验证的轮毂、转子、防脱和独立防护总成。此处仅做断电装配，网页壳体与装饰罩不能承担高速转子防护。',
          '试合两个半壳，核对 Ø8 走线孔和检修空间。外壳合体长 ' +
            p.shellLength +
            ' mm，外径 ' +
            p.shellDia +
            ' mm，名义壁厚 ' +
            p.wall +
            ' mm。最后试装头颈、翅膀和前篮。',
        ],
        '护罩、线束和外壳不侵入转子扫掠空间，紧固与防护有独立验证计划。',
        'shell',
      ),
      s(
        '安装电控并验收',
        '保持动力断开，用实物复核配重和接线。',
        'box pack carrier devkit imu bridge foc harness cutoff interlock',
        [
          '后箱固定在后架。按默认配置将 PB-01 外置，给 USB 插拔、天线和排线留出净空。内置方案须先检查板角与壳体干涉。',
          'IMU 刚性固定。信号线与动力线分开并做应力释放，预留转向和连杆运动余量。逐条核对极性、导通、无短接和联锁。',
          '测量总质量、重心高度与前后轮荷。与机械页估算值对照，再把实测质量和高度填入仿真参数。转到程序开发做 USB 禁能自检。',
        ],
        '断电检查、保护措施与装配记录均已完成。仍需单独的硬件台架验收。',
        'wiring',
      ),
    ],
    firmware: [
      s(
        '准备开发板与环境',
        '使用成品 ESP32-S3-DevKitC-1。PB-01 是开发板下方的独立转接板。',
        'devkit carrier wroom soc uart ldo rgb usb imu',
        [
          '从本页下载固件工程并解压。在含 platformio.ini 的目录打开终端。也可在完整工程中进入 firmware 目录。安装 PlatformIO Core 或 VS Code 的 PlatformIO IDE。',
          '确认环境名 pelican、板型 esp32-s3-devkitc-1，Arduino 框架、espressif32 6.10.0 与 SimpleFOC 2.3.2。使用可传输数据的 USB 线。',
          '先断开动力电源和执行器，保留 BENCH_VALIDATED 默认值 0。用下列命令确认工具和串口枚举。第一次编译需要联网下载依赖。',
        ],
        '能看见开发板串口，源码中 BENCH_VALIDATED 保持为 0。',
        'dev',
        'pio --version\npio device list\npio run -e pelican',
        'firmware/platformio.ini',
      ),
      s(
        '搭建控制板原型',
        '先用排线连接开发板和 IMU，再逐步加入其他模块。',
        'carrier socket headers devkit imu mag',
        [
          '将 USB 端朝下、天线朝上。PB-01 的 J1 对应开发板 J1，PB-01 的 J2 对应开发板 J3。先在断电状态逐针检查排母方向和网络。',
          '按电路页的 J5 连接 IMU。检查供电及逻辑电平兼容，核对共地。SPI 时钟 GPIO12、MOSI 11、MISO 13，片选 GPIO9。磁编码器使用另一片选 GPIO10。',
          '先在排线原型验证传感器读数。制作转接板时从电路页下载 KiCad 源文件，核对实板孔距和禁布区，完成原理图与布局检查。',
        ],
        '保持动力级断开，确认供电没有短路，GPIO9 与 GPIO10 片选独立。',
        'layout',
      ),
      s(
        '编译、烧录与串口自检',
        '只烧录默认禁能分支。上传命令作用于连接电脑的实际开发板。',
        'devkit usb imu',
        [
          '仅连接目标板。用原生 USB 接口，保持板卡直立静止，编译成功后执行下方上传命令。若存在多个设备，先指定目标串口。',
          '串口速率为 115200。启动后约 1.5 秒建立网络任务，IMU 初始化读取 0x75，预期为 0x47，并静止采样 500 次估计零偏。',
          '串口打印 Pelican-PB01 的临时密码和控制页地址。仅在本地使用，重启会更换密码。控制页状态 2 表示按设计禁能，状态 1 优先检查 IMU 片选、供电和方向。',
        ],
        '成功条件是禁能状态下获得稳定姿态数据。默认分支不会使电机旋转。',
        'flow',
        'pio run -e pelican -t upload\npio device monitor -b 115200',
        'firmware/src/main.cpp',
      ),
      s(
        '阅读与修改控制程序',
        '先阅读采样和保护，再修改仿真与控制参数。',
        'imu mag motor drive servo sense',
        [
          'main.cpp 的 setup() 先设置输出禁能。beginIMU() 做器件识别和标定，sample() 以互补滤波融合角速度和重力方向。loop() 的目标周期为 2 ms。',
          '驱动分支以约 20 ms 速度环计算 H 桥 PWM 和舵机目标，按倾角误差、角速度及动量轮速度求力矩。FOC 电流环需要核对相序、分流电阻、放大增益和电机极对数。',
          '共享默认参数在 src/profile.js，构建会覆盖 firmware/src/profile.h。请在完整工程根目录运行下面的命令。网页滑块只作用于当前仿真，控制器增益和硬件校准值必须分开核验。',
        ],
        '测试和编译均通过，检查生成头文件的单位与差异。保持实机驱动禁能。',
        'flow',
        'npm ci\nnpm run build\nnpm test\npio run --project-dir firmware -e pelican',
        'src/profile.js',
      ),
      s(
        '导出日志与排查故障',
        '只导出数值记录，不包含串口启动时的临时密码。',
        'devkit imu interlock',
        [
          '未使能时在串口发送 d，复制从 #PB01 元数据行开始的 CSV，含 time_s 表头。缓存最多 2000 个样本，约 20 秒。先移除密码和其他启动信息。',
          '在数据分析中导入 CSV，选择对应仿真窗口对齐时间。固件的 torque_mNm 记录力矩指令，不能当作实测电流或输出力矩。',
          '检查下表中的状态码。! 可请求软件停机，仍须具备独立硬件急停。不要在运动中解除联锁或忽略故障。',
        ],
        '可回读时间递增的记录，倾斜方向和角速度符号符合实物安装方向。',
        'fault',
      ),
    ],
    circuit: [
      s(
        '划分电源与信号',
        'PB-01 只分配逻辑信号。大电流回路、稳压和保护在接口板外完成。',
        'pack charger cutoff buck6 buck5 logic bridge foc passive',
        [
          '保护型电池经独立保险与动力急停进入受保护的动力回路。按最高电压和回生要求选择 FOC 驱动与保护，按负载和导线校核限流与保险。',
          '有刷电机用 6 V 降压支路，舵机用独立 5 V 支路。DRV8833 工作电压上限为 10.8 V。主控调试采用 USB 供电，不并接外部 5V 或 3V3 引脚供电。',
          '逻辑信号需要共同参考地。动力回流独立布线，检查去耦、故障输入和默认下拉。切勿把电机相线、6 V 支路或电池母线接入逻辑排针。',
        ],
        '断电核查每条电源支路的电压等级、极性、回流、保险和急停覆盖范围。',
        'wiring',
      ),
      s(
        '核对 J1–J9 与 GPIO',
        '下表直接读取工程中的 header.csv，逐针追踪开发板、接口板与外设。',
        'devkit carrier socket headers',
        [
          '从顶视图读取，天线在上，USB 在下。J1、J2 各 22 针，J3–J9 连接外设。表内未分配网络的针脚不要自行短接。',
          'J3 的 U、V、W 是送往驱动器的三路逻辑 PWM。J4 的 EA、EB 为返回开发板的后轮编码器输入。J5 需外接两路 SPI 分支。',
          'J6 返回两路相电流、联锁和故障。J7 的两个针脚均为 3V3。J8 和 J9 提供信号地。',
        ],
        '逐针检查排针编号、GPIO、网络名与电平，不能仅根据线色判断。',
        'pins',
      ),
      s(
        '设计驱动与反馈',
        '将三相平衡电机、有刷行驶电机和转向舵机分路处理。',
        'foc sense mag magic imu imuic bridge bridgeic encoder servo interlock',
        [
          'FOC 接三路 PWM 与使能。IA、IB 为模拟输入，检查偏置、增益与 ADC 允许范围。当前电流采样假设为两相 Inline、10 mΩ 和 20 倍增益。',
          'DRV8833 接 IN1、IN2 和 nSLEEP。计数只使用 A 相上升沿，B 相判向。测量每后轮一圈的实际计数并复核 wheelCounts。舵机单独接 GPIO17。',
          '在驱动板上为 EN 和 nSLEEP 提供可靠的禁能下拉。J6 的 KEY 和 nFAULT 均低有效，须设计独立硬件保护。核对各模块对 3.3 V 逻辑的兼容性。',
        ],
        '无电机负载时逐路测量信号和失效电平，另行验证欠压、过温和编码器失效保护。',
        'wiring',
      ),
      s(
        '制作 PB-01 接口板',
        '双层接口板为布局草案。先验证网络和实物尺寸，再考虑打样。',
        'carrier devkit socket headers passive harness',
        [
          '在完整工程根目录运行下方生成器，或下载接口板工程。将 PB01.sch、PB01-cache.lib 和 sym-lib-table 保持在同一目录，用兼容版本的 KiCad 打开并另存迁移副本。',
          '对照 header.csv 和 pins.json 逐项检查网络。板框 51.4 × 62 mm，针距 2.54 mm。开发板两排中心距按 v1.1 图计算为 25.40 − 2 × 1.27 = 22.86 mm。按 1∶1 打印纸样与实板比对。',
          '对照 PB01.kicad_pcb 检查天线留空、USB 伸出、插座高度、过孔、接地回流与安装孔。执行 ERC 和 DRC，逐项消除或记录问题。生成脚本的几何筛查不能覆盖这些检查。',
        ],
        '通过电气、封装和机械复核后再生成生产资料。样板先断电测通断，再在限流和禁能条件下验证逻辑。',
        'layout',
        'node hardware/generate.mjs\nnpm run build\nnpm test',
        'hardware/generate.mjs',
      ),
    ],
  }
}

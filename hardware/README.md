# PB-01 逻辑接口板草案

51.4 × 62 mm，双层，2.54 mm 排针。J1、J2 分别对应 ESP32-S3-DevKitC-1 的 J1、J3。按[乐鑫 DevKitC-1 v1.1 尺寸图](https://dl.espressif.com/dl/schematics/esp_idf/DXF_ESP32-S3-DevKitC-1_V1.1_20220429.pdf)计算排针中心距 22.86 mm（板宽 25.40 mm，两侧各内缩 1.27 mm），针脚 1 在上方，USB 端朝下。购买前务必量实板。优先用排线连接原型板。

J3 为无刷 PWM 与使能，J4 接 H 桥、舵机、后轮编码器，J5 共用 SPI 并引出两路 CS 和 nSLEEP，J6 为相电流与联锁，J7 为两脚 3V3，J8/J9 引出信号地。U V W 在此为逻辑控制信号。模块电源、传感器分支、EN 和 nSLEEP 下拉、保护器件、急停、稳压、滤波与大电流回路均在外部。板上禁止接入电机相线、6 V 或电池母线。

- PB01.kicad_pcb 为 PCB 布局草稿。PB01.sch、PB01-cache.lib、sym-lib-table 为配套旧格式原理图与符号库。请在同一目录中打开。图中采用同名网络标签连接，有些引脚空置。
- wiring.svg 是模块连接与供电图，layout.svg 是板面示意图。header.csv 列出排针坐标和各脚网络，pins.json 是固件 GPIO 映射。
- node hardware/generate.mjs 可重新生成上述文件，并检查异网焊盘与走线的几何间距。未在 KiCad 中执行 ERC、DRC、封装核验和投板测试，不能直接生产。需要另行复核排针间距、机械干涉、天线禁布区、安装孔和接地回流。

参考
https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html
https://docs.simplefoc.com/inline_current_sense
https://www.ti.com/product/DRV8833
https://invensense.tdk.com/wp-content/uploads/2022/12/DS-000347-ICM-42688-P-v1.7.pdf

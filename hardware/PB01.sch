EESchema Schematic File Version 4
LIBS:PB01-cache
EELAYER 29 0
EELAYER END
$Descr A4 11693 8268
Sheet 1 1
Title "PB-01 Logic Carrier"
$EndDescr
$Comp
L PB01:HDR_22 J1
U 1 1 61ABCD01
P 1500 700
F 0 "J1" H 1500 540 50  0000 C CNN
F 1 "HDR_22" H 1500 615 50  0000 C CNN
	1    1500 700
	1    0    0    -1
$EndComp
Text Label 1800 700 0    50   ~ 0
3V3
Text Label 1800 800 0    50   ~ 0
3V3
Text Label 1800 900 0    50   ~ 0
RESET
Text Label 1800 1000 0    50   ~ 0
U
Text Label 1800 1100 0    50   ~ 0
V
Text Label 1800 1200 0    50   ~ 0
W
Text Label 1800 1300 0    50   ~ 0
EN_FOC
Text Label 1800 1400 0    50   ~ 0
IN1
Text Label 1800 1500 0    50   ~ 0
IN2
Text Label 1800 1600 0    50   ~ 0
STEER
Text Label 1800 1700 0    50   ~ 0
EA
Text Label 1800 1800 0    50   ~ 0
EB
NoConn ~ 1800 1900
NoConn ~ 1800 2000
Text Label 1800 2100 0    50   ~ 0
CS_IMU
Text Label 1800 2200 0    50   ~ 0
CS_MAG
Text Label 1800 2300 0    50   ~ 0
MOSI
Text Label 1800 2400 0    50   ~ 0
SCK
Text Label 1800 2500 0    50   ~ 0
MISO
Text Label 1800 2600 0    50   ~ 0
nSLEEP
NoConn ~ 1800 2700
Text Label 1800 2800 0    50   ~ 0
GND
$Comp
L PB01:HDR_22 J2
U 1 1 61ABCD02
P 4900 700
F 0 "J2" H 4900 540 50  0000 C CNN
F 1 "HDR_22" H 4900 615 50  0000 C CNN
	1    4900 700
	1    0    0    -1
$EndComp
Text Label 5200 700 0    50   ~ 0
GND
NoConn ~ 5200 800
NoConn ~ 5200 900
Text Label 5200 1000 0    50   ~ 0
IA
Text Label 5200 1100 0    50   ~ 0
IB
Text Label 5200 1200 0    50   ~ 0
KEY
Text Label 5200 1300 0    50   ~ 0
nFAULT
NoConn ~ 5200 1400
NoConn ~ 5200 1500
NoConn ~ 5200 1600
NoConn ~ 5200 1700
NoConn ~ 5200 1800
NoConn ~ 5200 1900
NoConn ~ 5200 2000
NoConn ~ 5200 2100
NoConn ~ 5200 2200
NoConn ~ 5200 2300
NoConn ~ 5200 2400
NoConn ~ 5200 2500
NoConn ~ 5200 2600
Text Label 5200 2700 0    50   ~ 0
GND
Text Label 5200 2800 0    50   ~ 0
GND
$Comp
L PB01:HDR_4 J3
U 1 1 61ABCD03
P 8300 700
F 0 "J3" H 8300 540 50  0000 C CNN
F 1 "HDR_4" H 8300 615 50  0000 C CNN
	1    8300 700
	1    0    0    -1
$EndComp
Text Label 8600 700 0    50   ~ 0
U
Text Label 8600 800 0    50   ~ 0
V
Text Label 8600 900 0    50   ~ 0
W
Text Label 8600 1000 0    50   ~ 0
EN_FOC
$Comp
L PB01:HDR_5 J4
U 1 1 61ABCD04
P 1500 3100
F 0 "J4" H 1500 2940 50  0000 C CNN
F 1 "HDR_5" H 1500 3015 50  0000 C CNN
	1    1500 3100
	1    0    0    -1
$EndComp
Text Label 1800 3100 0    50   ~ 0
IN1
Text Label 1800 3200 0    50   ~ 0
IN2
Text Label 1800 3300 0    50   ~ 0
STEER
Text Label 1800 3400 0    50   ~ 0
EA
Text Label 1800 3500 0    50   ~ 0
EB
$Comp
L PB01:HDR_6 J5
U 1 1 61ABCD05
P 4900 3100
F 0 "J5" H 4900 2940 50  0000 C CNN
F 1 "HDR_6" H 4900 3015 50  0000 C CNN
	1    4900 3100
	1    0    0    -1
$EndComp
Text Label 5200 3100 0    50   ~ 0
CS_IMU
Text Label 5200 3200 0    50   ~ 0
CS_MAG
Text Label 5200 3300 0    50   ~ 0
MOSI
Text Label 5200 3400 0    50   ~ 0
SCK
Text Label 5200 3500 0    50   ~ 0
MISO
Text Label 5200 3600 0    50   ~ 0
nSLEEP
$Comp
L PB01:HDR_4 J6
U 1 1 61ABCD06
P 8300 3100
F 0 "J6" H 8300 2940 50  0000 C CNN
F 1 "HDR_4" H 8300 3015 50  0000 C CNN
	1    8300 3100
	1    0    0    -1
$EndComp
Text Label 8600 3100 0    50   ~ 0
IA
Text Label 8600 3200 0    50   ~ 0
IB
Text Label 8600 3300 0    50   ~ 0
KEY
Text Label 8600 3400 0    50   ~ 0
nFAULT
$Comp
L PB01:HDR_2 J7
U 1 1 61ABCD07
P 1500 5500
F 0 "J7" H 1500 5340 50  0000 C CNN
F 1 "HDR_2" H 1500 5415 50  0000 C CNN
	1    1500 5500
	1    0    0    -1
$EndComp
Text Label 1800 5500 0    50   ~ 0
3V3
Text Label 1800 5600 0    50   ~ 0
3V3
$Comp
L PB01:HDR_2 J8
U 1 1 61ABCD08
P 4900 5500
F 0 "J8" H 4900 5340 50  0000 C CNN
F 1 "HDR_2" H 4900 5415 50  0000 C CNN
	1    4900 5500
	1    0    0    -1
$EndComp
Text Label 5200 5500 0    50   ~ 0
GND
Text Label 5200 5600 0    50   ~ 0
GND
$Comp
L PB01:HDR_1 J9
U 1 1 61ABCD09
P 8300 5500
F 0 "J9" H 8300 5340 50  0000 C CNN
F 1 "HDR_1" H 8300 5415 50  0000 C CNN
	1    8300 5500
	1    0    0    -1
$EndComp
Text Label 8600 5500 0    50   ~ 0
GND
$EndSCHEMATC

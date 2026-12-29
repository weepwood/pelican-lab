// PB-01 prototype. Default build has NO drive output. Bench verification required.
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <SimpleFOC.h>
#include <esp_system.h>
#include "remote.h"
#include "profile.h"
#ifndef BENCH_VALIDATED
#define BENCH_VALIDATED 0
#endif
// Confirm pinout, power rails, current gain, signs, encoder counts, ratings and guards on the actual rig.
constexpr int U=4,V=5,W=6,EN=7,IN1=15,IN2=16,SERVO=17,EA=18,EB=8,IMU=9,MAG=10,SLEEP_PIN=14,KEY=42,FAULT_IN=41;
constexpr float Kt=pb::Kt, KA=pb::kp, KD=pb::kd, KW=pb::kw*.001f, torqueCap=pb::limit*.001f;
constexpr float rpmTrip=pb::rpmMax, wheelCounts=360, wheelCirc=pb::radius*.002f*PI;
constexpr int motorSign=1,encSign=1,servoSign=1;
BLDCMotor motor(7);
BLDCDriver3PWM driver(U,V,W,EN);
MagneticSensorSPI sensor(AS5048_SPI,MAG);
InlineCurrentSense current(0.01f,20.f,1,2);
WebServer web(80);
volatile int32_t ticks=0;
void IRAM_ATTR pulse(){ticks+=digitalRead(EB)?1:-1;}
volatile int speedCmd=0,steerCmd=0;
volatile uint32_t lastPacket=0;
volatile bool stopCmd=false,armed=false;
volatile int fault=0;
bool ready=false;
float theta=0,gyro=0,bias=0,rpm=0,tauCmd=0,bikeSpeed=0,want=0,steer=0,ref=0,integral=0;
volatile int angleMd=0,rpmOut=0,speedOut=0;
struct Sample {uint32_t ms;float theta,gyro,rpm,torque,speed,steer,reference;};
Sample history[2000];
int head=0,countLog=0;
void record(uint32_t now){
 history[head]={now,theta*float(RAD_TO_DEG),gyro*float(RAD_TO_DEG),rpm,tauCmd*1000,bikeSpeed,steer,ref*float(RAD_TO_DEG)};
 head=(head+1)%2000;countLog=min(countLog+1,2000);
}
void dump(){
 Serial.printf("#PB01,firmware,bench,%d,%d,command,ms-to-s,1.2\n",pb::limit,pb::rpmMax);
 Serial.println("time_s,theta_deg,gyro_dps,wheel_rpm,torque_mNm,speed_mps,steer_deg,ref_deg");
 for(int i=0;i<countLog;i++){auto &s=history[(head+2000-countLog+i)%2000];
 Serial.printf("%.3f,%.4f,%.4f,%.2f,%.3f,%.4f,%.2f,%.3f\n",.001*s.ms,s.theta,s.gyro,s.rpm,s.torque,s.speed,s.steer,s.reference);}
}
void regWrite(uint8_t a,uint8_t b){
 SPI.beginTransaction(SPISettings(1000000,MSBFIRST,SPI_MODE0));digitalWrite(IMU,LOW);
 SPI.transfer(a);SPI.transfer(b);digitalWrite(IMU,HIGH);SPI.endTransaction();
}
void regRead(uint8_t a,uint8_t *p,int n){
 SPI.beginTransaction(SPISettings(4000000,MSBFIRST,SPI_MODE0));digitalWrite(IMU,LOW);
 SPI.transfer(a|128);while(n--)*p++=SPI.transfer(0);
 digitalWrite(IMU,HIGH);SPI.endTransaction();
}
bool sample(float dt,bool calibrate=false){
 uint8_t raw[12];regRead(0x1f,raw,12);
 auto wordAt=[&](int k){return int16_t((uint16_t(raw[k])<<8)|raw[k+1]);};
 float ax=wordAt(0)/8192.f,ay=wordAt(2)/8192.f,az=wordAt(4)/8192.f;
 float norm=ax*ax+ay*ay+az*az;
 if(norm<.16f||norm>5.f||az<.25f)return false;
 float roll=atan2f(ay,az),rate=wordAt(6)*(DEG_TO_RAD/65.5f);
 if(calibrate){if(fabsf(rate)>.05f||fabsf(roll)>.05f)return false;bias+=rate/500;theta=roll;return true;}
 gyro=rate-bias;float alpha=.32f/(.32f+dt);
 theta=alpha*(theta+gyro*dt)+(1-alpha)*roll;angleMd=theta*float(RAD_TO_DEG)*1000;
 return isfinite(theta);
}
bool beginIMU(){
 pinMode(IMU,OUTPUT);pinMode(MAG,OUTPUT);digitalWrite(IMU,HIGH);digitalWrite(MAG,HIGH);
 SPI.begin(12,13,11);uint8_t id;regRead(0x75,&id,1);if(id!=0x47)return false;
 regWrite(0x4f,0x46);regWrite(0x50,0x46);regWrite(0x4e,0x0f);delay(120);
 for(int i=0;i<500;i++){if(!sample(.002f,true))return false;delay(2);}
 return true;
}
void off(int reason){
 armed=false;fault=reason;digitalWrite(SLEEP_PIN,LOW);digitalWrite(EN,LOW);
 if(ready){ledcWrite(4,0);ledcWrite(5,0);ledcWrite(6,0);motor.disable();}
 tauCmd=want=integral=steer=0;speedCmd=steerCmd=0;
}
bool initDrive(){
 if(!BENCH_VALIDATED||digitalRead(KEY)||!digitalRead(FAULT_IN))return false;
 sensor.init(&SPI);motor.linkSensor(&sensor);
 driver.voltage_power_supply=pb::bus;driver.voltage_limit=4;
 if(!driver.init())return false;motor.linkDriver(&driver);
 current.linkDriver(&driver);motor.voltage_sensor_align=.8;motor.current_limit=torqueCap/Kt;
 motor.voltage_limit=pb::voltageLimit;motor.torque_controller=TorqueControlType::foc_current;
 motor.controller=MotionControlType::torque;
 motor.PID_current_q.P=motor.PID_current_d.P=1;
 motor.PID_current_q.I=motor.PID_current_d.I=40;
 motor.LPF_current_q.Tf=motor.LPF_current_d.Tf=.002;
 motor.init();if(!current.init())return false;motor.linkCurrentSense(&current);
 if(!motor.initFOC())return false;motor.disable();
 ledcSetup(4,18000,10);ledcSetup(5,18000,10);ledcSetup(6,50,16);
 ledcAttachPin(IN1,4);ledcAttachPin(IN2,5);ledcAttachPin(SERVO,6);
 return true;
}
void network(void*){
 char pwd[16];snprintf(pwd,sizeof pwd,"%08lX%04lX",(unsigned long)esp_random(),(unsigned long)(esp_random()&65535));
 WiFi.softAP("Pelican-PB01",pwd);Serial.printf("PB01 AP %s  http://%s/\n",pwd,WiFi.softAPIP().toString().c_str());
 web.on("/",HTTP_GET,[]{web.send_P(200,"text/html;charset=utf-8",page);});
 web.on("/drive",HTTP_POST,[]{
 if(!web.hasHeader("X-PB")||web.header("X-PB")!="1"){web.send(403);return;}
 if(web.hasArg("stop"))stopCmd=true;
 speedCmd=constrain(web.arg("v").toInt(),-int(pb::maxSpeed*1000),int(pb::maxSpeed*1000));steerCmd=constrain(web.arg("d").toInt(),-pb::maxSteer,pb::maxSteer);lastPacket=millis();
 char buf[120];snprintf(buf,sizeof buf,"%d,%d,%d,%d,%d",int(armed),int(fault),int(angleMd),int(rpmOut),int(speedOut));
 web.send(200,"text/plain",buf);});
 const char *headers[]={"X-PB"};web.collectHeaders(headers,1);web.begin();
 for(;;){web.handleClient();delay(4);}
}
void setup(){
 pinMode(EN,OUTPUT);pinMode(SLEEP_PIN,OUTPUT);off(0);
 pinMode(KEY,INPUT_PULLUP);pinMode(FAULT_IN,INPUT_PULLUP);
 pinMode(EA,INPUT_PULLUP);pinMode(EB,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(EA),pulse,RISING);
 Serial.begin(115200);delay(1500);
 xTaskCreatePinnedToCore(network,"wifi",8192,nullptr,1,nullptr,0);
 if(!beginIMU()){off(1);return;}
 if(!BENCH_VALIDATED){off(2);return;}
 ready=initDrive();off(ready?0:3);
}
void loop(){
 static uint32_t last=0,slow=0,logged=0;static int32_t prevTicks=0;
 if(stopCmd){stopCmd=false;off(4);}
 if(Serial.available()){
 int c=Serial.read();if(c=='!')off(4);
 if(c=='d'&&!armed)dump();
 if(c=='a'&&ready&&!fault&&!armed&&!digitalRead(KEY)&&digitalRead(FAULT_IN)&&fabsf(theta)<.025f&&millis()-lastPacket<250&&speedCmd==0&&steerCmd==0){
 countLog=head=0;prevTicks=ticks;motor.enable();digitalWrite(SLEEP_PIN,HIGH);armed=true;last=micros();slow=logged=millis();}
 }
 if(fault==1){delay(5);return;}
 if(armed&&(digitalRead(KEY)||!digitalRead(FAULT_IN)))off(5);
 if(armed){motor.loopFOC();motor.move(motorSign*tauCmd/Kt);}
 uint32_t us=micros(),du=us-last;if(du<pb::periodUs)return;last=us;
 if(armed&&du>6000){off(6);return;}
 if(!sample(min(.01f,du*1e-6f))){off(1);return;}
 if(!armed){if(fault==2 && millis()-logged>=10){logged=millis();record(logged);}return;}
 uint32_t ms=millis();
 float om=motorSign*motor.shaft_velocity;rpm=om*(30.f/PI);rpmOut=rpm;
 if(fabsf(theta)>pb::tiltRad||fabsf(rpm)>rpmTrip||!isfinite(om)){record(ms);off(7);return;}
 if(ms-slow>=20){
 float dt=(ms-slow)*.001f;slow=ms;int32_t n=ticks;
 bikeSpeed=.7f*bikeSpeed+.3f*encSign*(n-prevTicks)*wheelCirc/(wheelCounts*dt);prevTicks=n;speedOut=bikeSpeed*1000;
 bool valid=ms-lastPacket<=pb::timeoutMs&&fabsf(rpm)<rpmTrip*pb::soft;
 float v=valid?speedCmd*.001f:0,d=valid?float(steerCmd):0;
 want+=constrain(v-want,-dt*pb::accel,dt*pb::accel);steer+=constrain(d-steer,-pb::steerRate*dt,pb::steerRate*dt);
 float err=want-bikeSpeed;integral=constrain(integral+err*dt*2,-.35f,.35f);
 int pwm=constrain(int(1023*(err*2.4f+integral)),-600,600);
 if(fabsf(want)<.005f){integral=0;pwm=0;}
 ledcWrite(4,max(0,pwm));ledcWrite(5,max(0,-pwm));
 ledcWrite(6,(1500+servoSign*steer*10)*65535/20000);
 }
 ref=atanf(bikeSpeed*bikeSpeed*tanf(steer*DEG_TO_RAD)/(pb::base*.001f*9.81f));
 tauCmd=constrain(KA*(theta-ref)+KD*gyro+KW*om,-torqueCap,torqueCap);
 if(ms-logged>=10){logged=ms;record(ms);}
}

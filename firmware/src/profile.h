#pragma once
namespace pb {
constexpr int limit=25; // mN m
constexpr int rpmMax=800; // rpm
constexpr float tiltRad=0.14f; // rad
constexpr float soft=0.8f; // ratio
constexpr float maxSpeed=0.2f; // m/s
constexpr int maxSteer=10; // deg
constexpr float accel=0.45f; // m/s^2
constexpr int steerRate=60; // deg/s
constexpr float Kt=0.042f; // N m/A
constexpr float bus=11.1f; // V
constexpr int voltageLimit=3; // V
constexpr int base=180; // mm
constexpr int radius=50; // mm
constexpr float kp=3.2f; // N m/rad
constexpr float kd=0.26f; // N m s/rad
constexpr float kw=0.18f; // mN m s/rad
constexpr int periodUs=2000; // us
constexpr int timeoutMs=300; // ms
}

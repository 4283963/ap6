#include "sensor.h"
#include <chrono>
#include <random>
#include <sstream>
#include <iomanip>

TemperatureSensor::TemperatureSensor(const std::string& id, const std::string& pos)
    : sensor_id_(id), position_(pos) {}

uint64_t TemperatureSensor::current_timestamp() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()
    ).count();
}

double TemperatureSensor::simulate_temperature() {
    if (position_ == "inlet") {
        return 15.0 + (rand() % 100) / 50.0;
    } else if (position_ == "middle") {
        return 30.0 + (rand() % 150) / 15.0;
    } else {
        return 45.0 + (rand() % 200) / 20.0;
    }
}

SensorReading TemperatureSensor::read() {
    return {
        .sensor_id = sensor_id_,
        .position = position_,
        .temperature = simulate_temperature(),
        .timestamp = current_timestamp()
    };
}

SensorManager::SensorManager() {
    sensors_.emplace_back("DS18B20-001", "inlet");
    sensors_.emplace_back("DS18B20-002", "middle");
    sensors_.emplace_back("DS18B20-003", "outlet");
}

std::vector<SensorReading> SensorManager::read_all() {
    std::vector<SensorReading> readings;
    for (auto& sensor : sensors_) {
        readings.push_back(sensor.read());
    }
    return readings;
}

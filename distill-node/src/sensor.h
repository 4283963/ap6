#ifndef DISTILL_SENSOR_H
#define DISTILL_SENSOR_H

#include <string>
#include <vector>

struct SensorReading {
    std::string sensor_id;
    std::string position;
    double temperature;
    uint64_t timestamp;
};

class TemperatureSensor {
public:
    TemperatureSensor(const std::string& id, const std::string& pos);
    SensorReading read();

private:
    std::string sensor_id_;
    std::string position_;
    double simulate_temperature();
    uint64_t current_timestamp();
};

class SensorManager {
public:
    SensorManager();
    std::vector<SensorReading> read_all();

private:
    std::vector<TemperatureSensor> sensors_;
};

#endif

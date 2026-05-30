#ifndef DISTILL_REPORTER_H
#define DISTILL_REPORTER_H

#include "sensor.h"
#include <string>
#include <vector>

class DataReporter {
public:
    DataReporter(const std::string& core_url, const std::string& node_id);
    bool report(const std::vector<SensorReading>& readings);

private:
    std::string core_url_;
    std::string node_id_;
    std::string build_payload(const std::vector<SensorReading>& readings);
    bool send_http_request(const std::string& payload);
};

#endif

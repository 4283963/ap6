#include "reporter.h"
#include <curl/curl.h>
#include <sstream>

size_t write_callback(void* contents, size_t size, size_t nmemb, std::string* s) {
    size_t newLength = size * nmemb;
    try {
        s->append((char*)contents, newLength);
    } catch (std::bad_alloc& e) {
        return 0;
    }
    return newLength;
}

DataReporter::DataReporter(const std::string& core_url, const std::string& node_id)
    : core_url_(core_url), node_id_(node_id) {
    curl_global_init(CURL_GLOBAL_ALL);
}

std::string DataReporter::build_payload(const std::vector<SensorReading>& readings) {
    std::ostringstream oss;
    oss << "{\"node_id\":\"" << node_id_ << "\",\"readings\":[";
    for (size_t i = 0; i < readings.size(); ++i) {
        if (i > 0) oss << ",";
        oss << "{\"sensor_id\":\"" << readings[i].sensor_id << "\","
            << "\"position\":\"" << readings[i].position << "\","
            << "\"temperature\":" << readings[i].temperature << ","
            << "\"timestamp\":" << readings[i].timestamp << "}";
    }
    oss << "]}";
    return oss.str();
}

bool DataReporter::send_http_request(const std::string& payload) {
    CURL* curl = curl_easy_init();
    if (!curl) return false;

    std::string response;
    struct curl_slist* headers = NULL;
    headers = curl_slist_append(headers, "Content-Type: application/json");

    curl_easy_setopt(curl, CURLOPT_URL, (core_url_ + "/api/report").c_str());
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, payload.c_str());
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_callback);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 5L);

    CURLcode res = curl_easy_perform(curl);
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);

    return res == CURLE_OK;
}

bool DataReporter::report(const std::vector<SensorReading>& readings) {
    std::string payload = build_payload(readings);
    return send_http_request(payload);
}

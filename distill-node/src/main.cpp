#include "sensor.h"
#include "reporter.h"
#include <iostream>
#include <thread>
#include <chrono>
#include <csignal>

volatile sig_atomic_t g_running = 1;

void signal_handler(int signal) {
    g_running = 0;
}

int main(int argc, char* argv[]) {
    std::string core_url = "http://localhost:8080";
    std::string node_id = "node-001";
    int interval_ms = 2000;

    if (argc > 1) core_url = argv[1];
    if (argc > 2) node_id = argv[2];
    if (argc > 3) interval_ms = std::stoi(argv[3]);

    std::signal(SIGINT, signal_handler);
    std::signal(SIGTERM, signal_handler);

    SensorManager sensor_mgr;
    DataReporter reporter(core_url, node_id);

    std::cout << "distill-node started: " << node_id << std::endl;
    std::cout << "Reporting to: " << core_url << std::endl;
    std::cout << "Interval: " << interval_ms << "ms" << std::endl;

    while (g_running) {
        auto readings = sensor_mgr.read_all();

        std::cout << "\n--- Readings ---" << std::endl;
        for (const auto& r : readings) {
            std::cout << r.position << ": " << r.temperature << "°C" << std::endl;
        }

        bool ok = reporter.report(readings);
        std::cout << "Report: " << (ok ? "OK" : "FAILED") << std::endl;

        std::this_thread::sleep_for(std::chrono::milliseconds(interval_ms));
    }

    std::cout << "\nShutting down..." << std::endl;
    return 0;
}

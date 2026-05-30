cmake_minimum_required(VERSION 3.14)
project(distill-node VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(CURL REQUIRED)

add_executable(distill-node
    src/main.cpp
    src/sensor.cpp
    src/reporter.cpp
)

target_link_libraries(distill-node PRIVATE CURL::libcurl)
target_include_directories(distill-node PRIVATE ${CMAKE_SOURCE_DIR}/src)

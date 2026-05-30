package model

import "gorm.io/gorm"

type TemperatureReading struct {
	gorm.Model
	NodeID      string  `gorm:"index;size:64" json:"node_id"`
	SensorID    string  `gorm:"size:64" json:"sensor_id"`
	Position    string  `gorm:"size:32" json:"position"`
	Temperature float64 `json:"temperature"`
	Timestamp   int64   `gorm:"index" json:"timestamp"`
}

type ReportRequest struct {
	NodeID   string              `json:"node_id" binding:"required"`
	Readings []SensorReadingData `json:"readings" binding:"required"`
}

type SensorReadingData struct {
	SensorID    string  `json:"sensor_id"`
	Position    string  `json:"position"`
	Temperature float64 `json:"temperature"`
	Timestamp   int64   `json:"timestamp"`
}

type WSMessage struct {
	Type     string              `json:"type"`
	NodeID   string              `json:"node_id,omitempty"`
	Readings []SensorReadingData `json:"readings,omitempty"`
}

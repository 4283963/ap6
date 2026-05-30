package store

import (
	"context"
	"distill-core/internal/model"
	"fmt"
	"time"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	dbTimeout        = 5 * time.Second
	batchSize        = 100
	maxRetryAttempts = 3
)

type Store struct {
	db *gorm.DB
}

func New(dsn string) (*Store, error) {
	db, err := gorm.Open(mysql.New(mysql.Config{
		DSN:                       dsn,
		DefaultStringSize:         256,
		DisableDatetimePrecision:  true,
		DontSupportRenameIndex:    true,
		DontSupportRenameColumn:   true,
		SkipInitializeWithVersion: false,
	}), &gorm.Config{
		PrepareStmt: true,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get sql.DB: %w", err)
	}
	sqlDB.SetMaxOpenConns(20)
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetConnMaxLifetime(time.Hour)

	if err := db.AutoMigrate(&model.TemperatureReading{}); err != nil {
		return nil, fmt.Errorf("failed to migrate schema: %w", err)
	}

	return &Store{db: db}, nil
}

func (s *Store) SaveReadings(nodeID string, readings []model.SensorReadingData) error {
	ctx, cancel := context.WithTimeout(context.Background(), dbTimeout)
	defer cancel()

	records := make([]model.TemperatureReading, 0, len(readings))
	for _, r := range readings {
		records = append(records, model.TemperatureReading{
			NodeID:      nodeID,
			SensorID:    r.SensorID,
			Position:    r.Position,
			Temperature: r.Temperature,
			Timestamp:   r.Timestamp,
		})
	}

	var lastErr error
	for attempt := 1; attempt <= maxRetryAttempts; attempt++ {
		err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			if err := tx.Clauses(clause.OnConflict{DoNothing: true}).
				CreateInBatches(records, batchSize).Error; err != nil {
				return err
			}
			return nil
		})
		if err == nil {
			return nil
		}
		lastErr = err
		time.Sleep(time.Duration(attempt*50) * time.Millisecond)
	}
	return fmt.Errorf("failed after %d attempts: %w", maxRetryAttempts, lastErr)
}

func (s *Store) GetLatestReadings(nodeID string, limit int) ([]model.TemperatureReading, error) {
	ctx, cancel := context.WithTimeout(context.Background(), dbTimeout)
	defer cancel()

	var readings []model.TemperatureReading
	err := s.db.WithContext(ctx).Where("node_id = ?", nodeID).
		Order("timestamp DESC").
		Limit(limit).
		Find(&readings).Error
	return readings, err
}

func (s *Store) GetLatestByPosition(nodeID string) (map[string]model.TemperatureReading, error) {
	ctx, cancel := context.WithTimeout(context.Background(), dbTimeout)
	defer cancel()

	positions := []string{"inlet", "middle", "outlet"}
	result := make(map[string]model.TemperatureReading)

	for _, pos := range positions {
		var reading model.TemperatureReading
		err := s.db.WithContext(ctx).Where("node_id = ? AND position = ?", nodeID, pos).
			Order("timestamp DESC").
			First(&reading).Error
		if err == nil {
			result[pos] = reading
		}
	}
	return result, nil
}

func (s *Store) GetHistory(nodeID string, position string, hours int) ([]model.TemperatureReading, error) {
	ctx, cancel := context.WithTimeout(context.Background(), dbTimeout)
	defer cancel()

	var readings []model.TemperatureReading
	since := time.Now().Add(-time.Duration(hours) * time.Hour).UnixMilli()
	err := s.db.WithContext(ctx).Where("node_id = ? AND position = ? AND timestamp > ?", nodeID, position, since).
		Order("timestamp ASC").
		Find(&readings).Error
	return readings, err
}

type LossEstimate struct {
	HotMinutes        float64 `json:"hot_minutes"`
	AvgHotTemp        float64 `json:"avg_hot_temp"`
	LossKg            float64 `json:"loss_kg"`
	LossJin           float64 `json:"loss_jin"`
	NeedAddWater      bool    `json:"need_add_water"`
	RecommendedAction string  `json:"recommended_action"`
}

func (s *Store) EstimateAlcoholLoss(nodeID string) (*LossEstimate, error) {
	ctx, cancel := context.WithTimeout(context.Background(), dbTimeout)
	defer cancel()

	since := time.Now().Add(-1 * time.Hour).UnixMilli()
	var readings []model.TemperatureReading
	err := s.db.WithContext(ctx).
		Where("node_id = ? AND position = ? AND timestamp > ?", nodeID, "outlet", since).
		Order("timestamp ASC").
		Find(&readings).Error
	if err != nil {
		return nil, err
	}

	if len(readings) < 2 {
		return &LossEstimate{
			HotMinutes:        0,
			AvgHotTemp:        0,
			LossKg:            0,
			LossJin:           0,
			NeedAddWater:      false,
			RecommendedAction: "数据不足，请稍后再试",
		}, nil
	}

	const THRESHOLD = 30.0
	var hotSecondsTotal float64
	var hotTempSum float64
	var hotCount int

	for i := 1; i < len(readings); i++ {
		prev := readings[i-1]
		curr := readings[i]

		deltaMs := curr.Timestamp - prev.Timestamp
		if deltaMs <= 0 {
			continue
		}
		deltaSeconds := float64(deltaMs) / 1000.0

		avgTemp := (prev.Temperature + curr.Temperature) / 2.0
		if avgTemp > THRESHOLD {
			hotSecondsTotal += deltaSeconds
			hotTempSum += avgTemp
			hotCount++
		}
	}

	hotMinutes := hotSecondsTotal / 60.0
	avgHotTemp := 0.0
	if hotCount > 0 {
		avgHotTemp = hotTempSum / float64(hotCount)
	}

	overHeat := 0.0
	if avgHotTemp > THRESHOLD {
		overHeat = avgHotTemp - THRESHOLD
	}

	lossKg := hotMinutes * 0.008 * (1.0 + overHeat/15.0)
	lossJin := lossKg * 2.0

	needAddWater := hotMinutes > 5.0 || avgHotTemp > 40.0
	recommendedAction := ""
	if lossJin > 5.0 {
		recommendedAction = "⚠️ 严重！赶紧加凉水，已经跑了不少酒了！"
	} else if lossJin > 1.0 {
		recommendedAction = "🔶 该加凉水了，再跑下去可惜"
	} else if lossJin > 0.3 {
		recommendedAction = "🔷 注意观察，可以准备加水"
	} else {
		recommendedAction = "✅ 冷却正常，继续保持"
	}

	return &LossEstimate{
		HotMinutes:        hotMinutes,
		AvgHotTemp:        avgHotTemp,
		LossKg:            lossKg,
		LossJin:           lossJin,
		NeedAddWater:      needAddWater,
		RecommendedAction: recommendedAction,
	}, nil
}

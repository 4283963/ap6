package main

import (
	"distill-core/internal/handler"
	"distill-core/internal/store"
	"distill-core/internal/ws"
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	dsn := os.Getenv("MYSQL_DSN")
	if dsn == "" {
		dsn = "root:password@tcp(127.0.0.1:3306)/distill?charset=utf8mb4&parseTime=True&loc=Local"
		log.Println("Using default MySQL DSN")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	dbStore, err := store.New(dsn)
	if err != nil {
		log.Printf("Warning: Database connection failed: %v", err)
		log.Println("Running in memory-only mode (data will not be persisted)")
	}

	hub := ws.NewHub()
	go hub.Run()

	h := handler.New(dbStore, hub)

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowAllOrigins: true,
		AllowMethods:    []string{"GET", "POST", "OPTIONS"},
		AllowHeaders:    []string{"Content-Type"},
	}))

	api := r.Group("/api")
	{
		api.POST("/report", h.ReportData)
		api.GET("/latest", h.GetLatest)
		api.GET("/history", h.GetHistory)
		api.GET("/loss", h.EstimateLoss)
		api.GET("/health", h.Health)
	}

	r.GET("/ws", h.WebSocket)

	log.Printf("distill-core starting on :%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

package handler

import (
	"distill-core/internal/model"
	"distill-core/internal/store"
	"distill-core/internal/ws"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

type Handler struct {
	store *store.Store
	hub   *ws.Hub
}

func New(s *store.Store, h *ws.Hub) *Handler {
	return &Handler{store: s, hub: h}
}

func (h *Handler) ReportData(c *gin.Context) {
	var req model.ReportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.store.SaveReadings(req.NodeID, req.Readings); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	h.hub.Broadcast(model.WSMessage{
		Type:     "temperature_update",
		NodeID:   req.NodeID,
		Readings: req.Readings,
	})

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (h *Handler) GetLatest(c *gin.Context) {
	nodeID := c.DefaultQuery("node_id", "node-001")
	readings, err := h.store.GetLatestByPosition(nodeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": readings})
}

func (h *Handler) GetHistory(c *gin.Context) {
	nodeID := c.DefaultQuery("node_id", "node-001")
	position := c.DefaultQuery("position", "outlet")
	hours := 24

	readings, err := h.store.GetHistory(nodeID, position, hours)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": readings})
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func (h *Handler) WebSocket(c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}

	h.hub.Register(conn)

	defer func() {
		h.hub.Unregister(conn)
	}()

	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			break
		}
	}
}

func (h *Handler) EstimateLoss(c *gin.Context) {
	nodeID := c.DefaultQuery("node_id", "node-001")
	estimate, err := h.store.EstimateAlcoholLoss(nodeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"hot_minutes":        estimate.HotMinutes,
		"avg_hot_temp":       estimate.AvgHotTemp,
		"loss_kg":            estimate.LossKg,
		"loss_jin":           estimate.LossJin,
		"need_add_water":     estimate.NeedAddWater,
		"recommended_action": estimate.RecommendedAction,
	})
}

func (h *Handler) Health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok", "service": "distill-core"})
}

import { useState, useEffect, useCallback } from 'react';

function useTemperatureData(nodeId = 'node-001') {
  const [temperatures, setTemperatures] = useState({});
  const [connected, setConnected] = useState(false);

  const fetchInitialData = useCallback(async () => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'https' : 'http';
      const host = window.location.hostname || 'localhost';
      const port = window.location.port || '3000';
      const baseUrl = process.env.REACT_APP_API_URL || `${protocol}://${host}:${port}`;
      
      const response = await fetch(`${baseUrl}/api/latest?node_id=${nodeId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.data) {
          setTemperatures(data.data);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch initial data:', err);
    }
  }, [nodeId]);

  useEffect(() => {
    fetchInitialData();

    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const host = window.location.hostname || 'localhost';
    const port = window.location.port || '3000';
    const wsUrl = process.env.REACT_APP_WS_URL || `${protocol}://${host}:${port}/ws`;

    let ws;
    let reconnectTimer;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          setConnected(true);
          console.log('WebSocket connected');
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === 'temperature_update' && message.readings) {
              const newTemps = {};
              message.readings.forEach(r => {
                newTemps[r.position] = {
                  temperature: r.temperature,
                  timestamp: r.timestamp,
                  sensor_id: r.sensor_id
                };
              });
              setTemperatures(prev => ({ ...prev, ...newTemps }));
            }
          } catch (e) {
            console.error('Failed to parse WS message:', e);
          }
        };

        ws.onclose = () => {
          setConnected(false);
          console.log('WebSocket disconnected, reconnecting...');
          reconnectTimer = setTimeout(connect, 3000);
        };

        ws.onerror = (err) => {
          console.error('WebSocket error:', err);
          setConnected(false);
        };
      } catch (err) {
        console.error('Failed to connect WebSocket:', err);
      }
    };

    connect();

    return () => {
      if (ws) ws.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [fetchInitialData]);

  return { temperatures, connected };
}

export default useTemperatureData;

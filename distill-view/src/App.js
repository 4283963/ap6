import React, { useState } from 'react';
import DistilleryView from './components/DistilleryView';
import TemperaturePanel from './components/TemperaturePanel';
import useTemperatureData from './hooks/useTemperatureData';
import './App.css';

function App() {
  const { temperatures, connected } = useTemperatureData();
  const [lossEstimate, setLossEstimate] = useState(null);
  const [calculating, setCalculating] = useState(false);

  const calculateLoss = async () => {
    setCalculating(true);
    try {
      const response = await fetch('/api/loss?node_id=node-001');
      if (response.ok) {
        const data = await response.json();
        setLossEstimate(data);
      }
    } catch (err) {
      console.warn('Failed to calculate loss:', err);
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>🌾 高粱酒蒸馏 - 冷却水温度监控</h1>
        </div>
        <div className="header-right">
          <button
            className={`loss-calc-btn ${calculating ? 'calculating' : ''}`}
            onClick={calculateLoss}
            disabled={calculating}
          >
            {calculating ? '⏳ 计算中...' : '🧮 一键测算出酒损耗'}
          </button>
          <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
            {connected ? '● 实时监控中' : '○ 连接断开'}
          </div>
        </div>
      </header>

      {lossEstimate && (
        <div className={`loss-alert ${lossEstimate.need_add_water ? 'warning' : 'ok'}`}>
          <div className="loss-main">
            <span className="loss-label">过去1小时大概跑了</span>
            <span className="loss-value">{lossEstimate.loss_jin?.toFixed(2) || '0'}</span>
            <span className="loss-unit">斤酒</span>
          </div>
          <div className="loss-details">
            <span>超温时长：{lossEstimate.hot_minutes?.toFixed(1) || '0'} 分钟</span>
            <span>平均超温：{lossEstimate.avg_hot_temp?.toFixed(1) || '0'}°C</span>
          </div>
          <div className="loss-action">{lossEstimate.recommended_action || '冷却正常'}</div>
        </div>
      )}

      <main className="app-main">
        <div className="canvas-container">
          <DistilleryView temperatures={temperatures} />
        </div>
        <div className="panel-container">
          <TemperaturePanel temperatures={temperatures} />
        </div>
      </main>
      <footer className="app-footer">
        <p>冷却水流向：入口 → 冷却管 → 出口 | 蓝色=正常 红色=过热</p>
      </footer>
    </div>
  );
}

export default App;

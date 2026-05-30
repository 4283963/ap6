import React from 'react';

function TemperaturePanel({ temperatures }) {
  const sensorData = [
    { key: 'inlet', label: '冷却水入口', icon: '💧', desc: '刚进入的冷水' },
    { key: 'middle', label: '冷却管中段', icon: '🔄', desc: '热交换进行中' },
    { key: 'outlet', label: '冷却水出口', icon: '🌡️', desc: '吸热后的热水' }
  ];

  const getStatusColor = (temp) => {
    if (temp < 25) return { bg: 'linear-gradient(135deg, #00c853, #00e676)', label: '正常' };
    if (temp < 45) return { bg: 'linear-gradient(135deg, #ffab00, #ffd740)', label: '温热' };
    return { bg: 'linear-gradient(135deg, #ff5252, #ff1744)', label: '过热' };
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>📊 温度监测面板</h3>
      {sensorData.map(({ key, label, icon, desc }) => {
        const temp = temperatures[key]?.temperature ?? (key === 'inlet' ? 18 : key === 'middle' ? 32 : 48);
        const status = getStatusColor(temp);

        return (
          <div key={key} style={styles.card}>
            <div style={styles.cardHeader}>
              <span style={styles.icon}>{icon}</span>
              <div>
                <div style={styles.label}>{label}</div>
                <div style={styles.desc}>{desc}</div>
              </div>
            </div>
            <div style={styles.tempRow}>
              <span style={{ ...styles.tempValue, background: status.bg }}>
                {temp.toFixed(1)}°C
              </span>
              <span style={{ ...styles.statusBadge, background: status.bg }}>
                {status.label}
              </span>
            </div>
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${Math.min(100, (temp / 60) * 100)}%`,
                  background: status.bg
                }}
              />
            </div>
          </div>
        );
      })}

      <div style={styles.alertCard}>
        <h4 style={styles.alertTitle}>⚠️ 预警阈值</h4>
        <div style={styles.alertRow}>
          <span>出口温度超过 50°C</span>
          <span style={styles.alertWarn}>需加大冷却水流量</span>
        </div>
        <div style={styles.alertRow}>
          <span>出口温度低于 20°C</span>
          <span style={styles.alertOk}>冷却效果良好</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  title: {
    color: '#fff',
    margin: '0 0 10px 0',
    fontSize: '20px'
  },
  card: {
    background: 'rgba(255,255,255,0.08)',
    borderRadius: '12px',
    padding: '16px',
    border: '1px solid rgba(255,255,255,0.1)'
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px'
  },
  icon: {
    fontSize: '28px'
  },
  label: {
    color: '#fff',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  desc: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: '12px'
  },
  tempRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  tempValue: {
    color: '#fff',
    fontSize: '24px',
    fontWeight: 'bold',
    padding: '6px 14px',
    borderRadius: '8px'
  },
  statusBadge: {
    color: '#fff',
    fontSize: '12px',
    padding: '4px 10px',
    borderRadius: '12px',
    fontWeight: 'bold'
  },
  progressBar: {
    height: '6px',
    background: 'rgba(255,255,255,0.1)',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease'
  },
  alertCard: {
    background: 'rgba(255,152,0,0.1)',
    borderRadius: '12px',
    padding: '14px',
    border: '1px solid rgba(255,152,0,0.3)'
  },
  alertTitle: {
    color: '#ffb74d',
    margin: '0 0 10px 0',
    fontSize: '14px'
  },
  alertRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '6px',
    fontSize: '12px',
    color: 'rgba(255,255,255,0.7)'
  },
  alertWarn: {
    color: '#ffb74d',
    fontWeight: 'bold'
  },
  alertOk: {
    color: '#81c784',
    fontWeight: 'bold'
  }
};

export default TemperaturePanel;

import React, { useEffect, useRef, useMemo } from 'react';

function DistilleryView({ temperatures }) {
  const canvasRef = useRef(null);

  const clamp = (value, min, max) => {
    if (typeof value !== 'number' || !isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
  };

  const tempMap = useMemo(() => {
    const defaults = { inlet: 18, middle: 32, outlet: 48 };
    const map = { ...defaults };
    if (temperatures && typeof temperatures === 'object') {
      Object.keys(temperatures).forEach(key => {
        const val = temperatures[key]?.temperature;
        if (typeof val === 'number' && isFinite(val)) {
          map[key] = clamp(val, -50, 150);
        }
      });
    }
    return map;
  }, [temperatures]);

  const tempToColor = (temp) => {
    const MIN_TEMP = 10;
    const MAX_TEMP = 60;
    const safeTemp = clamp(temp, MIN_TEMP, MAX_TEMP);
    const ratio = (safeTemp - MIN_TEMP) / (MAX_TEMP - MIN_TEMP);
    const t = clamp(ratio, 0, 1);

    const r = clamp(Math.floor(255 * t), 0, 255);
    const g = clamp(Math.floor(180 * (1 - t) + 40), 0, 255);
    const b = clamp(Math.floor(255 * (1 - t) - 50 * t), 0, 255);

    return `rgb(${r}, ${g}, ${b})`;
  };

  const safeTempDisplay = (temp) => {
    const safe = clamp(temp, -50, 150);
    return safe.toFixed(1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    const drawBackground = () => {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0d1b2a');
      grad.addColorStop(1, '#1b263b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    };

    const drawPot = () => {
      ctx.fillStyle = '#3d405b';
      ctx.strokeStyle = '#5a5d82';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(80, 380);
      ctx.quadraticCurveTo(80, 500, 200, 520);
      ctx.lineTo(450, 520);
      ctx.quadraticCurveTo(570, 500, 570, 380);
      ctx.lineTo(570, 350);
      ctx.lineTo(80, 350);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const liquidGrad = ctx.createLinearGradient(0, 390, 0, 510);
      liquidGrad.addColorStop(0, '#8b4513');
      liquidGrad.addColorStop(1, '#5d2e0c');
      ctx.fillStyle = liquidGrad;
      ctx.beginPath();
      ctx.moveTo(100, 400);
      ctx.quadraticCurveTo(100, 490, 200, 500);
      ctx.lineTo(450, 500);
      ctx.quadraticCurveTo(550, 490, 550, 400);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('🌾 高粱发酵液', 260, 460);
    };

    const drawLid = () => {
      ctx.fillStyle = '#4a4e69';
      ctx.strokeStyle = '#6c757d';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(60, 350);
      ctx.quadraticCurveTo(320, 200, 590, 350);
      ctx.lineTo(570, 350);
      ctx.quadraticCurveTo(320, 230, 80, 350);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('蒸馏锅盖', 280, 300);
    };

    const drawCoolingPipe = () => {
      const pipeWidth = 30;
      const startX = 320;
      const startY = 230;

      const inletColor = tempToColor(tempMap.inlet);
      const middleColor = tempToColor(tempMap.middle);
      const outletColor = tempToColor(tempMap.outlet);

      const drawRoundedPipe = (x1, y1, x2, y2, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1 - width/3);
        ctx.lineTo(x2, y2 - width/3);
        ctx.stroke();
      };

      drawRoundedPipe(startX, startY, startX, 100, inletColor, pipeWidth);
      drawRoundedPipe(startX - 5, startY - 5, startX - 5, 95, inletColor, 8);

      ctx.fillStyle = inletColor;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(startX, 85, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('入口', startX - 12, 70);
      ctx.fillText(`${safeTempDisplay(tempMap.inlet)}°C`, startX - 25, 55);

      const coilCenterX = 520;
      const coilCenterY = 200;
      const coilRadius = 70;

      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        const r = coilRadius - i * 8;
        const color = t < 0.5 ? middleColor : outletColor;

        ctx.strokeStyle = color;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(coilCenterX, coilCenterY, r, 0.2 * Math.PI, 1.8 * Math.PI);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(coilCenterX, coilCenterY, r - 3, 0.2 * Math.PI, 1.8 * Math.PI);
        ctx.stroke();
      }

      ctx.strokeStyle = middleColor;
      ctx.lineWidth = pipeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, 100);
      ctx.quadraticCurveTo(400, 100, coilCenterX - coilRadius + 20, coilCenterY - 50);
      ctx.stroke();

      ctx.fillStyle = middleColor;
      ctx.beginPath();
      ctx.arc(420, 160, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('中段', 405, 140);
      ctx.fillText(`${safeTempDisplay(tempMap.middle)}°C`, 395, 125);

      ctx.fillStyle = '#415a77';
      ctx.strokeStyle = '#778da9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.rect(coilCenterX - coilRadius - 25, coilCenterY - coilRadius - 35, coilRadius * 2 + 50, coilRadius * 2 + 60);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(100, 200, 255, 0.1)';
      ctx.fillRect(coilCenterX - coilRadius - 20, coilCenterY - coilRadius - 30, coilRadius * 2 + 40, coilRadius * 2 + 50);

      ctx.fillStyle = '#e0e1dd';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('❄ 冷凝水箱', coilCenterX - 45, coilCenterY - coilRadius - 45);

      ctx.strokeStyle = outletColor;
      ctx.lineWidth = pipeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(coilCenterX + coilRadius - 20, coilCenterY + 50);
      ctx.quadraticCurveTo(550, 300, 550, 380);
      ctx.stroke();

      ctx.fillStyle = outletColor;
      ctx.beginPath();
      ctx.arc(550, 395, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('出口', 535, 425);
      ctx.fillText(`${safeTempDisplay(tempMap.outlet)}°C`, 520, 445);

      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath();
      ctx.moveTo(530, 410);
      ctx.lineTo(570, 410);
      ctx.lineTo(560, 450);
      ctx.lineTo(540, 450);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('🍶 出酒口', 515, 470);
    };

    const drawLegend = () => {
      const legendX = 30;
      const legendY = 30;
      const legendW = 200;
      const legendH = 20;

      const grad = ctx.createLinearGradient(legendX, legendY, legendX + legendW, legendY);
      grad.addColorStop(0, '#0064ff');
      grad.addColorStop(0.5, '#ff6464');
      grad.addColorStop(1, '#ff0000');

      ctx.fillStyle = grad;
      ctx.fillRect(legendX, legendY, legendW, legendH);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(legendX, legendY, legendW, legendH);

      ctx.fillStyle = '#fff';
      ctx.font = '11px sans-serif';
      ctx.fillText('10°C', legendX - 5, legendY - 5);
      ctx.fillText('35°C', legendX + legendW / 2 - 15, legendY - 5);
      ctx.fillText('60°C', legendX + legendW - 5, legendY - 5);
      ctx.fillText('温度色阶', legendX + legendW / 2 - 28, legendY + legendH + 15);
    };

    const drawFlowArrows = () => {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      const drawArrow = (x, y, rotation) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawArrow(320, 140, Math.PI / 2);
      drawArrow(460, 105, 0);
      drawArrow(585, 250, Math.PI / 2);
    };

    drawBackground();
    drawPot();
    drawLid();
    drawCoolingPipe();
    drawLegend();
    drawFlowArrows();

  }, [tempMap]);

  return (
    <div style={{ textAlign: 'center' }}>
      <canvas
        ref={canvasRef}
        width={650}
        height={560}
        style={{
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
        }}
      />
    </div>
  );
}

export default DistilleryView;

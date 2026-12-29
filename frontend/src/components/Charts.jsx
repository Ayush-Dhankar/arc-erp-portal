import React from 'react';

// Simple, real-data SVG Line Chart (no fake values, no external deps)
export function LineChart({ data = [], yLabel = 'Score (%)', color = '#1b365d', height = 220 }) {
  if (!data || data.length === 0) {
    return <p className="muted">No time-series records available yet.</p>;
  }

  const width = 640;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 46;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (i) =>
    data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const getY = (val) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxWidth: `${width}px`, display: 'block' }}>
        {/* Horizontal gridlines */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#475569">
                {tick}%
              </text>
            </g>
          );
        })}
        {/* Axes */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />
        <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

        {/* Line path */}
        {data.length > 1 && (
          <polyline fill="none" stroke={color} strokeWidth="2.5" points={points} />
        )}

        {/* Data dots & labels */}
        {data.map((d, i) => {
          const x = getX(i);
          const y = getY(d.value);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="5" fill={color} stroke="#ffffff" strokeWidth="1.5">
                <title>{`${d.label}: ${d.value}%`}</title>
              </circle>
              <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1b365d">
                {d.value}%
              </text>
              <text x={x} y={padT + plotH + 16} textAnchor="middle" fontSize="10" fill="#475569">
                {d.label}
              </text>
              {d.sublabel && (
                <text x={x} y={padT + plotH + 30} textAnchor="middle" fontSize="9" fill="#64748b">
                  {d.sublabel}
                </text>
              )}
            </g>
          );
        })}

        <text x={14} y={padT + plotH / 2} fontSize="10" fill="#64748b" transform={`rotate(-90 14 ${padT + plotH / 2})`} textAnchor="middle">
          {yLabel}
        </text>
      </svg>
    </div>
  );
}

// Grouped Bar Chart (Initial vs Current category functional scores)
export function GroupedBarChart({ data = [], height = 260 }) {
  if (!data || data.length === 0) {
    return <p className="muted">No category comparison data available yet.</p>;
  }

  const width = Math.max(640, data.length * 85);
  const padL = 44;
  const padR = 20;
  const padT = 24;
  const padB = 64;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = plotW / data.length;
  const barW = Math.min(24, Math.max(12, (groupW - 22) / 2));

  const getY = (val) => padT + plotH - (Math.max(0, Math.min(100, val || 0)) / 100) * plotH;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', minWidth: '520px', display: 'block' }}>
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#475569">
                {tick}%
              </text>
            </g>
          );
        })}
        <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

        {data.map((d, i) => {
          const cx = padL + i * groupW + groupW / 2;
          const initVal = d.initialPct ?? 0;
          const currVal = d.currentPct ?? 0;
          const yInit = getY(initVal);
          const yCurr = getY(currVal);
          const shortLabel = d.category.length > 14 ? `${d.category.slice(0, 13)}…` : d.category;

          return (
            <g key={i}>
              <rect
                x={cx - barW - 2}
                y={yInit}
                width={barW}
                height={padT + plotH - yInit}
                fill="#94a3b8"
              >
                <title>{`${d.category} Initial: ${d.initialPct !== null ? d.initialPct + '%' : 'N/A'}`}</title>
              </rect>
              <rect
                x={cx + 2}
                y={yCurr}
                width={barW}
                height={padT + plotH - yCurr}
                fill="#1b365d"
              >
                <title>{`${d.category} Current: ${d.currentPct !== null ? d.currentPct + '%' : 'N/A'}`}</title>
              </rect>
              {d.initialPct !== null && (
                <text x={cx - barW / 2 - 2} y={yInit - 4} textAnchor="middle" fontSize="9" fill="#475569">
                  {initVal}
                </text>
              )}
              {d.currentPct !== null && (
                <text x={cx + barW / 2 + 2} y={yCurr - 4} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1b365d">
                  {currVal}
                </text>
              )}
              <text
                x={cx}
                y={padT + plotH + 14}
                textAnchor="middle"
                fontSize="10"
                fill="#334155"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <div className="legend-item">
          <span className="legend-swatch" style={{ backgroundColor: '#94a3b8' }} /> Initial Assessment (%)
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ backgroundColor: '#1b365d' }} /> Most Recent Assessment (%)
        </div>
      </div>
    </div>
  );
}

// Radar Chart (multi-category functional profile)
export function RadarChart({ data = [], size = 320 }) {
  const valid = (data || []).filter((d) => d.currentPct !== null);
  if (valid.length < 3) {
    return <p className="muted">At least 3 assessed categories are required to display a radar chart.</p>;
  }

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const n = valid.length;

  const angleFor = (i) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointFor = (i, pct) => {
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    const a = angleFor(i);
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  };

  const currPolygon = valid.map((d, i) => pointFor(i, d.currentPct)).join(' ');
  const hasInit = valid.some((d) => d.initialPct !== null);
  const initPolygon = hasInit
    ? valid.map((d, i) => pointFor(i, d.initialPct ?? 0)).join(' ')
    : null;

  return (
    <div style={{ textAlign: 'center', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: `${size}px`, display: 'inline-block' }}>
        {/* Concentric rings */}
        {[25, 50, 75, 100].map((lvl) => {
          const pts = valid.map((_, i) => pointFor(i, lvl)).join(' ');
          return <polygon key={lvl} points={pts} fill="none" stroke="#cbd5e1" strokeWidth="1" />;
        })}

        {/* Axis spokes & labels */}
        {valid.map((d, i) => {
          const a = angleFor(i);
          const x2 = cx + radius * Math.cos(a);
          const y2 = cy + radius * Math.sin(a);
          const lx = cx + (radius + 26) * Math.cos(a);
          const ly = cy + (radius + 22) * Math.sin(a);
          const short = d.category.split(' ')[0];
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth="1" />
              <text x={lx} y={ly + 3} textAnchor="middle" fontSize="10" fill="#334155">
                {short}
              </text>
            </g>
          );
        })}

        {/* Initial polygon */}
        {initPolygon && (
          <polygon
            points={initPolygon}
            fill="rgba(148, 163, 184, 0.25)"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
        )}

        {/* Current polygon */}
        <polygon
          points={currPolygon}
          fill="rgba(27, 54, 93, 0.25)"
          stroke="#1b365d"
          strokeWidth="2"
        />

        {valid.map((d, i) => {
          const [px, py] = pointFor(i, d.currentPct).split(',');
          return (
            <circle key={i} cx={px} cy={py} r="3.5" fill="#1b365d">
              <title>{`${d.category}: ${d.currentPct}%`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="legend" style={{ justifyContent: 'center' }}>
        {hasInit && (
          <div className="legend-item">
            <span className="legend-swatch" style={{ backgroundColor: '#64748b' }} /> Initial
          </div>
        )}
        <div className="legend-item">
          <span className="legend-swatch" style={{ backgroundColor: '#1b365d' }} /> Current
        </div>
      </div>
    </div>
  );
}

export function ProgressMeter({ label, value = 0, max = 100, note = '' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
        <strong>{label}</strong>
        <span>{pct}% {note && <span className="muted">({note})</span>}</span>
      </div>
      <div className="bar-track" style={{ height: '14px' }}>
        <div style={{ width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: '#1b365d', height: '100%' }} />
      </div>
    </div>
  );
}

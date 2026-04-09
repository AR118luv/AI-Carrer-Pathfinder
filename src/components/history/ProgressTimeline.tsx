import React from 'react';

interface TimelineData {
  date: string;
  score: number;
  label: string;
}

interface ProgressTimelineProps {
  data: TimelineData[];
  height?: number;
  width?: number;
}

const ProgressTimeline: React.FC<ProgressTimelineProps> = ({ data, height = 150, width = 600 }) => {
  if (data.length === 0) return null;

  const padding = 30;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxScore = 100;
  const xStep = data.length > 1 ? chartWidth / (data.length - 1) : 0;

  // Compute SVG polyline points
  const points = data.map((d, i) => {
    const x = padding + (i * xStep);
    const y = padding + (chartHeight - (d.score / maxScore) * chartHeight);
    return `${x},${y}`;
  }).join(' ');

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="w-full overflow-x-auto overflow-hidden">
      <svg width={width} height={height} className="overflow-visible">
        {/* Baseline */}
        <line
          x1={padding}
          y1={padding + chartHeight}
          x2={padding + chartWidth}
          y2={padding + chartHeight}
          stroke="#f1f5f9"
          strokeWidth="2"
        />

        {/* Areas */}
        <defs>
          <linearGradient id="progress_gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Connection Line */}
        <polyline
          points={points}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="animate-dash"
        />

        {/* Data Points */}
        {data.map((d, i) => {
          const x = padding + (i * xStep);
          const y = padding + (chartHeight - (d.score / maxScore) * chartHeight);
          return (
            <g key={i} className="group">
              <circle
                cx={x}
                cy={y}
                r="5"
                fill="white"
                stroke={getScoreColor(d.score)}
                strokeWidth="2.5"
                className="transition-all hover:r-7"
              />
              <text
                x={x}
                y={y - 12}
                textAnchor="middle"
                className="text-[10px] font-bold fill-gray-900 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {d.score}%
              </text>
              <text
                x={x}
                y={padding + chartHeight + 15}
                textAnchor="middle"
                className="text-[9px] font-semibold fill-gray-400 rotate-12"
              >
                {new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default ProgressTimeline;

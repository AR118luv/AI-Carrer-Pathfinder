import React from 'react';

interface RadarData {
  label: string;
  value: number; // 0-100
}

interface SkillRadarChartProps {
  data: RadarData[];
  size?: number;
}

const SkillRadarChart: React.FC<SkillRadarChartProps> = ({ data, size = 300 }) => {
  const center = size / 2;
  const radius = (size / 2) * 0.8;
  const numAxes = data.length;
  const angleStep = (Math.PI * 2) / numAxes;

  // Compute regular polygon points for background grid
  const getPoint = (index: number, r: number) => {
    const angle = index * angleStep - Math.PI / 2;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  // Grid levels (20%, 40%, 60%, 80%, 100%)
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1].map(level => {
    return Array.from({ length: numAxes }).map((_, i) => getPoint(i, radius * level));
  });

  // Data polygon points
  const dataPoints = data.map((d, i) => getPoint(i, radius * (d.value / 100)));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="overflow-visible">
        {/* Background Grid */}
        {gridLevels.map((levelPoints, idx) => (
          <path
            key={idx}
            d={levelPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        ))}

        {/* Axis Lines */}
        {Array.from({ length: numAxes }).map((_, i) => {
          const p = getPoint(i, radius);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={p.x}
              y2={p.y}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis Labels */}
        {data.map((d, i) => {
          const p = getPoint(i, radius + 25);
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              className="text-[10px] font-bold fill-gray-400 uppercase tracking-tighter"
            >
              {d.label}
            </text>
          );
        })}

        {/* Data Area */}
        <path
          d={dataPath}
          fill="rgba(79, 70, 229, 0.2)"
          stroke="#4f46e5"
          strokeWidth="2"
          className="transition-all duration-1000 ease-in-out"
        />

        {/* Data Points */}
        {dataPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="3"
            fill="#4f46e5"
            className="hover:r-4 transition-all"
          />
        ))}
      </svg>
    </div>
  );
};

export default SkillRadarChart;

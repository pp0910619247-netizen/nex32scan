'use client';

/**
 * PerBlockRewardChart — Line chart showing per-block reward decreasing over eras.
 */
import { useState, useRef, useEffect } from 'react';
import { formatNex } from '@/lib/format';
import type { GenesisEraRow } from '@/lib/reward';

interface Point {
  x: number;
  y: number;
  era: number;
  rewardWei: string;
  fromBlock: number;
  toBlock: number;
}

const WIDTH = 640;
const HEIGHT = 200;
const PAD_LEFT = 60;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 40;

export function PerBlockRewardChart({
  eras,
  label,
}: {
  eras: readonly GenesisEraRow[];
  label: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Prepare data points
  const points: Point[] = eras.map((era, index) => {
    const x = PAD_LEFT + index * (WIDTH - PAD_LEFT - PAD_RIGHT) / Math.max(1, eras.length - 1);
    return {
      x,
      y: 0, // Will be calculated after scaling
      era: era.era,
      rewardWei: era.rewardWei.toString(),
      fromBlock: era.fromBlock,
      toBlock: era.toBlock,
    };
  });

  // Scale Y values
  const rewards = points.map(p => Number(p.rewardWei) / 1e18);
  const maxReward = Math.max(...rewards);
  const minReward = Math.min(...rewards);
  const rewardRange = maxReward - minReward || 1;

  points.forEach((p, i) => {
    const reward = rewards[i] ?? 0;
    p.y = PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) * (1 - (reward - minReward) / rewardRange);
  });

  // Generate smooth curve path
  const pathData = points.map((p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    if (!prev) return `M ${p.x} ${p.y}`;
    const cpX = (prev.x + p.x) / 2;
    return `Q ${cpX} ${prev.y} ${p.x} ${p.y}`;
  }).join(' ');

  // Y-axis grid lines
  const yGridLines = [0, 0.25, 0.5, 0.75, 1].map(frac => {
    const y = PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) * frac;
    const value = maxReward - (maxReward - minReward) * frac;
    return { y, value: formatNex(BigInt(Math.round(value * 1e18))) };
  });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const newIndex = e.key === 'ArrowRight'
          ? Math.min(points.length - 1, (hoveredIndex ?? -1) + 1)
          : Math.max(0, (hoveredIndex ?? points.length) - 1);
        setHoveredIndex(newIndex);
      } else if (e.key === 'Escape') {
        setHoveredIndex(null);
      }
    };

    svg.addEventListener('keydown', handleKeyDown);
    return () => svg.removeEventListener('keydown', handleKeyDown);
  }, [points.length, hoveredIndex]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className="w-full"
      tabIndex={0}
      onMouseLeave={() => setHoveredIndex(null)}
      onFocus={() => setHoveredIndex(0)}
      onBlur={() => setHoveredIndex(null)}
    >
      {/* Y-axis grid lines and labels */}
      <g strokeWidth="0.5" strokeDasharray="4 4" className="text-stone-400 dark:text-stone-600">
        {yGridLines.map((line) => (
          <g key={line.value}>
            <line
              x1={PAD_LEFT}
              y1={line.y}
              x2={WIDTH - PAD_RIGHT}
              y2={line.y}
              className="stroke-stone-200 dark:stroke-stone-700"
            />
            <text
              x={PAD_LEFT - 8}
              y={line.y}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={10}
              fill="currentColor"
              className="text-stone-500 dark:text-stone-400"
            >
              {line.value} NEX
            </text>
          </g>
        ))}
      </g>

      {/* X-axis labels */}
      <g fontSize={10} fill="currentColor" className="text-stone-500 dark:text-stone-400">
        {points.map((p) => (
          <text
            key={p.era}
            x={p.x}
            y={HEIGHT - PAD_BOTTOM + 18}
            textAnchor="middle"
            dominantBaseline="hanging"
          >
            Era {p.era}
          </text>
        ))}
      </g>

      {/* Area under curve */}
      <path
        d={`${pathData} L ${points[points.length - 1]?.x ?? 0} ${HEIGHT - PAD_BOTTOM} L ${points[0]?.x ?? 0} ${HEIGHT - PAD_BOTTOM} Z`}
        fill="#F59E0B"
        fillOpacity={0.1}
        className="dark:fill-gold/10"
      />

      {/* Curve line */}
      <path
        d={pathData}
        fill="none"
        stroke="#F59E0B"
        strokeWidth={2}
        className="dark:stroke-gold-400"
      />

      {/* Data points */}
      {points.map((p, i) => {
        const isHovered = hoveredIndex === i;

        return (
          <g
            key={p.era}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(i)}
            onBlur={() => setHoveredIndex(null)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={isHovered ? 7 : 5}
              fill="#F59E0B"
              className="dark:fill-gold-400 stroke-white dark:stroke-stone-900 stroke-2 transition-all"
            />
            {/* Hover tooltip */}
            {isHovered && (
              <g className="pointer-events-none">
                <rect
                  x={Math.max(4, Math.min(WIDTH - 184, p.x - 90))}
                  y={Math.max(4, p.y - 70)}
                  width={180}
                  height={60}
                  rx={6}
                  fill="rgba(10, 14, 23, 0.95)"
                  className="dark:fill-stone-50"
                  stroke="#F59E0B"
                  strokeWidth="1"
                  strokeOpacity={0.3}
                />
                <text
                  x={Math.max(12, Math.min(WIDTH - 176, p.x - 82))}
                  y={Math.max(20, p.y - 54)}
                  fontSize={12}
                  fontWeight={600}
                  fill="#F5F0EB"
                  className="dark:fill-stone-900"
                >
                  {`Era ${p.era}`}
                </text>
                <text
                  x={Math.max(12, Math.min(WIDTH - 176, p.x - 82))}
                  y={Math.max(38, p.y - 36)}
                  fontSize={11}
                  fill="#A8A29E"
                  className="dark:fill-stone-400"
                >
                  {`Per block: ${formatNex(BigInt(p.rewardWei))} NEX`}
                </text>
                <text
                  x={Math.max(12, Math.min(WIDTH - 176, p.x - 82))}
                  y={Math.max(56, p.y - 18)}
                  fontSize={10}
                  fill="#78716C"
                  className="dark:fill-stone-500"
                >
                  {`Blocks ${p.fromBlock}–${p.toBlock}`}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
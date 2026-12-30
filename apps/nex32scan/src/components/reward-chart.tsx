'use client';

/**
 * PerBlockRewardChart — line chart of the scheduled per-block reward across
 * the ten Genesis halving eras. The vertical axis starts at zero and uses
 * bigint wei for every tick, so labels stay exact (no float dust) and each
 * point's height is its true share of the axis.
 */
import { useState, useRef, useEffect } from 'react';
import { niceRewardAxis, weiRatio } from '@/lib/chart';
import { formatNex } from '@/lib/format';
import type { GenesisEraRow } from '@/lib/reward';

interface Point {
  x: number;
  y: number;
  era: number;
  rewardWei: bigint;
  fromBlock: number;
  toBlock: number;
}

const WIDTH = 640;
const HEIGHT = 200;
const PAD_LEFT = 78;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 40;
const PLOT_HEIGHT = HEIGHT - PAD_TOP - PAD_BOTTOM;

export function PerBlockRewardChart({
  eras,
  label,
}: {
  eras: readonly GenesisEraRow[];
  label: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const maxRewardWei = eras.reduce((max, era) => (era.rewardWei > max ? era.rewardWei : max), 0n);
  const axis = niceRewardAxis(maxRewardWei);
  const stepX = eras.length > 1 ? (WIDTH - PAD_LEFT - PAD_RIGHT) / (eras.length - 1) : 0;

  const points: Point[] = eras.map((era, index) => ({
    x: PAD_LEFT + index * stepX,
    y: PAD_TOP + PLOT_HEIGHT * (1 - weiRatio(era.rewardWei, axis.axisMaxWei)),
    era: era.era,
    rewardWei: era.rewardWei,
    fromBlock: era.fromBlock,
    toBlock: era.toBlock,
  }));

  // Smooth curve path through the data points.
  const pathData = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      if (!prev) return `M ${p.x} ${p.y}`;
      const cpX = (prev.x + p.x) / 2;
      return `Q ${cpX} ${prev.y} ${p.x} ${p.y}`;
    })
    .join(' ');

  // One grid line per tick, top (axis max) to bottom (zero).
  const gridLines = axis.ticksWei
    .map((wei, index) => {
      const frac = axis.ticksWei.length > 1 ? index / (axis.ticksWei.length - 1) : 0;
      return {
        wei,
        label: formatNex(wei),
        y: PAD_TOP + PLOT_HEIGHT * (1 - frac),
      };
    })
    .reverse();

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const newIndex =
          e.key === 'ArrowRight'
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

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  if (!firstPoint || !lastPoint) return null;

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
      <g strokeWidth="0.5" strokeDasharray="4 4">
        {gridLines.map((line) => (
          <g key={line.wei.toString()}>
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
              {`${line.label} NEX`}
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
        d={`${pathData} L ${lastPoint.x} ${HEIGHT - PAD_BOTTOM} L ${firstPoint.x} ${HEIGHT - PAD_BOTTOM} Z`}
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
        const boxX = Math.max(4, Math.min(WIDTH - 184, p.x - 90));
        const boxY = p.y < 96 ? Math.min(HEIGHT - 68, p.y + 12) : p.y - 70;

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
                  x={boxX}
                  y={boxY}
                  width={180}
                  height={62}
                  rx={6}
                  fill="rgba(10, 14, 23, 0.95)"
                  className="dark:fill-stone-50"
                  stroke="#F59E0B"
                  strokeWidth="1"
                  strokeOpacity={0.3}
                />
                <text
                  x={boxX + 10}
                  y={boxY + 17}
                  fontSize={12}
                  fontWeight={600}
                  fill="#F5F0EB"
                  className="dark:fill-stone-900"
                >
                  {`Era ${p.era}`}
                </text>
                <text
                  x={boxX + 10}
                  y={boxY + 35}
                  fontSize={11}
                  fill="#A8A29E"
                  className="dark:fill-stone-600"
                >
                  {`Per block: ${formatNex(p.rewardWei)} NEX`}
                </text>
                <text
                  x={boxX + 10}
                  y={boxY + 52}
                  fontSize={10}
                  fill="#78716C"
                  className="dark:fill-stone-500"
                >
                  {`Blocks ${p.fromBlock.toLocaleString('en-US')}–${p.toBlock.toLocaleString('en-US')}`}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

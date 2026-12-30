'use client';

/**
 * EraChart — SVG bar chart of Genesis Era emission per halving era.
 * Bars are scaled against a clean zero-based bigint axis; exact wei figures
 * stay in the tooltip and in the halving table next to the chart.
 */
import { useState, useRef, useEffect } from 'react';
import { chartPalette } from '@nexus/shared';
import { niceRewardAxis, weiRatio } from '@/lib/chart';
import { formatNex } from '@/lib/format';
import type { GenesisEraRow } from '@/lib/reward';

const WIDTH = 640;
const HEIGHT = 180;
const PAD_LEFT = 84;
const PAD_RIGHT = 8;
const PAD_TOP = 10;
const PAD_BOTTOM = 22;
const PLOT_HEIGHT = HEIGHT - PAD_TOP - PAD_BOTTOM;

export function EraChart({
  eras,
  label,
}: {
  eras: readonly GenesisEraRow[];
  label: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const maxTotalWei = eras.reduce((max, era) => (era.eraTotalWei > max ? era.eraTotalWei : max), 0n);
  const axis = niceRewardAxis(maxTotalWei);
  const gridLines = axis.ticksWei
    .map((wei, index) => {
      const frac = axis.ticksWei.length > 1 ? index / (axis.ticksWei.length - 1) : 0;
      return {
        wei,
        label: formatNex(wei),
        y: HEIGHT - PAD_BOTTOM - PLOT_HEIGHT * frac,
      };
    })
    .reverse();

  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const slot = plotWidth / Math.max(1, eras.length);
  const barWidth = Math.max(8, slot - 10);

  // Handle keyboard navigation for accessibility
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const newIndex =
          e.key === 'ArrowRight'
            ? Math.min(eras.length - 1, (hoveredIndex ?? -1) + 1)
            : Math.max(0, (hoveredIndex ?? eras.length) - 1);
        setHoveredIndex(newIndex);
      } else if (e.key === 'Escape') {
        setHoveredIndex(null);
      }
    };

    svg.addEventListener('keydown', handleKeyDown);
    return () => svg.removeEventListener('keydown', handleKeyDown);
  }, [eras.length, hoveredIndex]);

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
      {/* Grid lines + exact Y-axis labels */}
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
              {line.label}
            </text>
          </g>
        ))}
      </g>

      {eras.map((era, index) => {
        const center = PAD_LEFT + slot * index + slot / 2;
        const height = weiRatio(era.eraTotalWei, axis.axisMaxWei) * PLOT_HEIGHT;
        const x = center - barWidth / 2;
        const y = HEIGHT - PAD_BOTTOM - height;
        const isHovered = hoveredIndex === index;
        const boxX = Math.max(4, Math.min(WIDTH - 164, center - 80));
        const boxY = Math.max(4, Math.min(HEIGHT - 56, y - 62));

        return (
          <g
            key={era.era}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex(null)}
          >
            <title>{`Era ${era.era}: ${formatNex(era.eraTotalWei)} NEX`}</title>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(2, height)}
              rx={3}
              fill={chartPalette[index % chartPalette.length]}
              className={`transition-all ${isHovered ? 'opacity-100 cursor-pointer' : 'opacity-80 hover:opacity-100'}`}
            />
            {/* Hover tooltip */}
            {isHovered && (
              <g className="pointer-events-none">
                <rect
                  x={boxX}
                  y={boxY}
                  width={160}
                  height={52}
                  rx={6}
                  fill="rgba(10, 14, 23, 0.95)"
                  className="dark:fill-stone-50 stroke-gold"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <text
                  x={boxX + 10}
                  y={boxY + 17}
                  fontSize={12}
                  fontWeight={600}
                  fill="#F5F0EB"
                  className="dark:fill-stone-900"
                >
                  {`Era ${era.era}`}
                </text>
                <text
                  x={boxX + 10}
                  y={boxY + 33}
                  fontSize={11}
                  fill="#A8A29E"
                  className="dark:fill-stone-600"
                >
                  {`${formatNex(era.eraTotalWei)} NEX`}
                </text>
                <text
                  x={boxX + 10}
                  y={boxY + 47}
                  fontSize={10}
                  fill="#78716C"
                  className="dark:fill-stone-500"
                >
                  {`Blocks ${era.fromBlock.toLocaleString('en-US')}–${era.toBlock.toLocaleString('en-US')}`}
                </text>
              </g>
            )}
            <text
              x={center}
              y={HEIGHT - 6}
              textAnchor="middle"
              fontSize={11}
              fill="#78716C"
              className="dark:fill-stone-500"
            >
              {era.era}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

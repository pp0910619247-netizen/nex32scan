'use client';

/**
 * EraChart — SVG bar chart of Genesis Era emission per halving era.
 * Client component with interactive tooltips.
 */
import { useState, useRef, useEffect } from 'react';
import { chartPalette } from '@nexus/shared';
import { barCenters, scaleBars } from '@/lib/chart';
import { formatNex } from '@/lib/format';
import type { GenesisEraRow } from '@/lib/reward';

const WIDTH = 640;
const HEIGHT = 180;
const PAD_BOTTOM = 22;

export function EraChart({
  eras,
  label,
}: {
  eras: readonly GenesisEraRow[];
  label: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const totalsNex = eras.map((era) => Number(era.eraTotalWei) / 1e18);
  const heights = scaleBars(totalsNex, HEIGHT - PAD_BOTTOM);
  const centers = barCenters(eras.length, WIDTH);
  const slot = WIDTH / Math.max(1, eras.length);
  const barWidth = Math.max(8, slot - 10);

  // Handle keyboard navigation for accessibility
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const newIndex = e.key === 'ArrowRight'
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
      {/* Grid lines */}
      <g className="text-stone-400 dark:text-stone-600" strokeWidth="0.5" strokeDasharray="4 4">
        {[0.25, 0.5, 0.75].map((frac) => (
          <line
            key={frac}
            x1={0}
            y1={HEIGHT - PAD_BOTTOM - (HEIGHT - PAD_BOTTOM) * frac}
            x2={WIDTH}
            y2={HEIGHT - PAD_BOTTOM - (HEIGHT - PAD_BOTTOM) * frac}
            className="stroke-stone-200 dark:stroke-stone-700"
          />
        ))}
      </g>

      {/* Y-axis labels */}
      <g fontSize={10} fill="currentColor" className="text-stone-500 dark:text-stone-400">
        {[0.25, 0.5, 0.75].map((frac) => (
          <text
            key={frac}
            x={-8}
            y={HEIGHT - PAD_BOTTOM - (HEIGHT - PAD_BOTTOM) * frac}
            textAnchor="end"
            dominantBaseline="middle"
          >
            {formatNex(BigInt(Math.round(1e18 * (totalsNex.reduce((a, b) => Math.max(a, b), 0) * frac))))}
          </text>
        ))}
      </g>

      {eras.map((era, index) => {
        const height = heights[index] ?? 0;
        const x = (centers[index] ?? 0) - barWidth / 2;
        const y = HEIGHT - PAD_BOTTOM - height;
        const isHovered = hoveredIndex === index;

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
              className={`transition-all ${isHovered ? 'opacity-100 scale-105 cursor-pointer' : 'opacity-80 hover:opacity-100'}`}
              transformOrigin={`${x + barWidth / 2} ${y + Math.max(2, height)}`}
            />
            {/* Hover tooltip */}
            {isHovered && (
              <g className="pointer-events-none">
                <rect
                  x={Math.max(0, Math.min(WIDTH - 160, (centers[index] ?? 0) - 80))}
                  y={Math.max(0, y - 60)}
                  width={160}
                  height={52}
                  rx={6}
                  fill="rgba(10, 14, 23, 0.95)"
                  className="dark:fill-stone-50 stroke-gold"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <text
                  x={Math.max(8, Math.min(WIDTH - 152, (centers[index] ?? 0) - 72))}
                  y={Math.max(16, y - 44)}
                  fontSize={12}
                  fontWeight={600}
                  fill="#F5F0EB"
                  className="dark:fill-stone-900"
                >
                  {`Era ${era.era}`}
                </text>
                <text
                  x={Math.max(8, Math.min(WIDTH - 152, (centers[index] ?? 0) - 72))}
                  y={Math.max(32, y - 28)}
                  fontSize={11}
                  fill="#A8A29E"
                  className="dark:fill-stone-400"
                >
                  {`${formatNex(era.eraTotalWei)} NEX`}
                </text>
                <text
                  x={Math.max(8, Math.min(WIDTH - 152, (centers[index] ?? 0) - 72))}
                  y={Math.max(48, y - 12)}
                  fontSize={10}
                  fill="#78716C"
                  className="dark:fill-stone-500"
                >
                  {`Blocks ${formatNex(BigInt(era.fromBlock))}–${formatNex(BigInt(era.toBlock))}`}
                </text>
              </g>
            )}
            <text
              x={centers[index]}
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
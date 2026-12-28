'use client';

/**
 * AllocationPieChart — SVG pie chart showing token allocation.
 * Mining 50% / Public Sale 30% / Team 20%
 */
import { useState, useRef, useEffect } from 'react';

interface AllocationSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

const TOTAL_DEGREES = 360;

export function AllocationPieChart({
  segments,
  label,
}: {
  segments: readonly AllocationSegment[];
  label: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Calculate cumulative angles
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const arcs = segments.map((segment, index) => {
    const percentage = segment.value / total;
    const startAngle = index === 0 ? -90 : segments.slice(0, index).reduce((sum, s) => sum + s.value / total * TOTAL_DEGREES, -90);
    const endAngle = startAngle + percentage * TOTAL_DEGREES;
    const largeArcFlag = percentage > 0.5 ? 1 : 0;

    const startX = 100 + 80 * Math.cos(startAngle * Math.PI / 180);
    const startY = 100 + 80 * Math.sin(startAngle * Math.PI / 180);
    const endX = 100 + 80 * Math.cos(endAngle * Math.PI / 180);
    const endY = 100 + 80 * Math.sin(endAngle * Math.PI / 180);

    return { segment, startAngle, endAngle, startX, startY, endX, endY, largeArcFlag, percentage };
  });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const newIndex = e.key === 'ArrowRight'
          ? Math.min(segments.length - 1, (hoveredIndex ?? -1) + 1)
          : Math.max(0, (hoveredIndex ?? segments.length) - 1);
        setHoveredIndex(newIndex);
      } else if (e.key === 'Escape') {
        setHoveredIndex(null);
      }
    };

    svg.addEventListener('keydown', handleKeyDown);
    return () => svg.removeEventListener('keydown', handleKeyDown);
  }, [segments.length, hoveredIndex]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className="w-48 h-48 mx-auto"
      tabIndex={0}
      onMouseLeave={() => setHoveredIndex(null)}
      onFocus={() => setHoveredIndex(0)}
      onBlur={() => setHoveredIndex(null)}
    >
      {arcs.map((arc, index) => {
        const isHovered = hoveredIndex === index;
        const midAngle = (arc.startAngle + arc.endAngle) / 2;
        const labelX = 100 + 110 * Math.cos(midAngle * Math.PI / 180);
        const labelY = 100 + 110 * Math.sin(midAngle * Math.PI / 180);

        return (
          <g key={arc.segment.key} onMouseEnter={() => setHoveredIndex(index)} onMouseLeave={() => setHoveredIndex(null)} onFocus={() => setHoveredIndex(index)} onBlur={() => setHoveredIndex(null)}>
            <path
              d={`M 100 100 L ${arc.startX} ${arc.startY} A 80 80 0 ${arc.largeArcFlag} 1 ${arc.endX} ${arc.endY} Z`}
              fill={arc.segment.color}
              className={`transition-all ${isHovered ? 'opacity-100 cursor-pointer filter drop-shadow-lg' : 'opacity-90 hover:opacity-100'}`}
              transform={isHovered ? `scale(1.05) translate(${(100 - labelX) * 0.1} ${(100 - labelY) * 0.1})` : undefined}
              transformOrigin="100 100"
            />
            {/* Center label on hover */}
            {isHovered && (
              <g className="pointer-events-none">
                <circle cx={100} cy={100} r={50} fill="rgba(10, 14, 23, 0.95)" className="dark:fill-stone-50" stroke="currentColor" strokeWidth="1" strokeOpacity={0.3} />
                <text x={100} y={95} textAnchor="middle" dominantBaseline="middle" fontSize={14} fontWeight={600} fill="#F5F0EB" className="dark:fill-stone-900">
                  {arc.segment.label}
                </text>
                <text x={100} y={115} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#A8A29E" className="dark:fill-stone-400">
                  {arc.segment.value}%
                </text>
              </g>
            )}
            {/* Label outside */}
            <text
              x={labelX}
              y={labelY}
              textAnchor={midAngle > -90 && midAngle < 90 ? 'start' : 'end'}
              dominantBaseline="middle"
              fontSize={11}
              fill="#78716C"
              className="dark:fill-stone-500"
              dx={midAngle > -90 && midAngle < 90 ? 8 : -8}
            >
              {arc.segment.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
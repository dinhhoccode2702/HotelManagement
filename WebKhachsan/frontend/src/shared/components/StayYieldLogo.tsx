interface StayYieldLogoProps {
  className?: string;
  showText?: boolean;
  subtitle?: string;
}

export function StayYieldLogo({
  className = '',
  showText = true,
  subtitle,
}: StayYieldLogoProps) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {/* Sunburst radial emblem inspired by luxury coastal resorts */}
      <svg
        viewBox="0 0 40 40"
        className="h-9 w-9 shrink-0 text-[#D9B07B]"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="20" cy="20" r="3.2" fill="currentColor" />
        {Array.from({ length: 16 }).map((_, i) => {
          const angle = (i * 22.5 * Math.PI) / 180;
          const x1 = 20 + Math.cos(angle) * 6.5;
          const y1 = 20 + Math.sin(angle) * 6.5;
          const x2 = 20 + Math.cos(angle) * (i % 2 === 0 ? 17 : 13.5);
          const y2 = 20 + Math.sin(angle) * (i % 2 === 0 ? 17 : 13.5);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="currentColor"
              strokeWidth={i % 2 === 0 ? '1.8' : '1.2'}
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {showText && (
        <div>
          <div className="text-base font-semibold tracking-[0.26em] text-[#F4E6D4] uppercase">
            STAYYIELD
          </div>
          {subtitle && (
            <div className="text-[10px] tracking-[0.14em] text-[#C8B9A6] uppercase">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

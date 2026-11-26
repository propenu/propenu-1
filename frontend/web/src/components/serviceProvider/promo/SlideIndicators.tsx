"use client";

type SlideIndicatorsProps = {
  count: number;
  activeIndex: number;
  onChange: (index: number) => void;
  labels?: string[];
};

export default function SlideIndicators({
  count,
  activeIndex,
  onChange,
  labels = [],
}: SlideIndicatorsProps) {
  return (
    <div className="relative z-20 flex items-center justify-center gap-2.5 pb-1">
      {Array.from({ length: count }).map((_, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={index}
            type="button"
            aria-label={labels[index] || `Show slide ${index + 1}`}
            aria-current={active ? "true" : undefined}
            onClick={() => onChange(index)}
            className={`h-2.5 rounded-full transition-all duration-500 ${
              active
                ? "w-8 bg-[#7CFF70] shadow-[0_0_14px_rgba(124,255,112,0.75)]"
                : "w-2.5 bg-[#C7F5D9]/35 hover:bg-[#C7F5D9]/55"
            }`}
          />
        );
      })}
    </div>
  );
}

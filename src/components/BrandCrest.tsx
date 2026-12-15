interface BrandCrestProps {
  className?: string;
  onLightSurface?: boolean;
}

export function BrandCrest({ className = 'h-9 w-auto', onLightSurface = false }: BrandCrestProps) {
  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${
        onLightSurface
          ? ''
          : 'bg-white/95 rounded-lg px-2 py-1 shadow-sm border border-white/25'
      }`}
    >
      <img
        src="/assets/aistudio/ku-logo_3227cbf8.webp"
        alt="Kampala University Logo"
        referrerPolicy="no-referrer"
        className={`object-contain ${className}`}
      />
    </div>
  );
}

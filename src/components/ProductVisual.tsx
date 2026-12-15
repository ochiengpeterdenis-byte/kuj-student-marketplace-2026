import { useState } from 'react';
import { BookOpen, Laptop, Shirt, BedDouble, Utensils, Armchair, Package } from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  name: string;
  category: string;
  className?: string;
}

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('book')) return BookOpen;
  if (lower.includes('electron')) return Laptop;
  if (lower.includes('fashion') || lower.includes('cloth')) return Shirt;
  if (lower.includes('hostel')) return BedDouble;
  if (lower.includes('food')) return Utensils;
  if (lower.includes('furni')) return Armchair;
  return Package;
}

export function ProductVisual({ imageUrl, name, category, className = 'w-full h-52' }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);
  const Icon = getCategoryIcon(category);

  const hasValidImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgError);

  if (hasValidImage) {
    return (
      <div className={`relative overflow-hidden bg-emerald-950/60 ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-900/55 via-emerald-950/75 to-amber-950/35 border-b border-white/10 ${className}`}
    >
      <div className="w-12 h-12 rounded-xl bg-white/8 border border-white/15 flex items-center justify-center text-emerald-300">
        <Icon className="w-6 h-6" />
      </div>
      <span className="text-xs text-emerald-100/65 px-4 text-center line-clamp-1 max-w-full">
        {category || 'Marketplace Item'}
      </span>
    </div>
  );
}

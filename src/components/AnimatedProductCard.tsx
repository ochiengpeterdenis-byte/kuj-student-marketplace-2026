import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { formatUGX } from '../firebase/services';
import { ProductVisual } from './ProductVisual';
import type { AppRoute, Product } from '../types/marketplace';

interface AnimatedProductCardProps {
  product: Product;
  index?: number;
  isAdded: boolean;
  onAdd: (product: Product) => void;
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
  detailsLabel?: string;
  emptyDescription?: string;
}

export function AnimatedProductCard({
  product,
  index = 0,
  isAdded,
  onAdd,
  onNavigate,
  detailsLabel = 'Details',
  emptyDescription = 'Listed by a Kampala University student.',
}: AnimatedProductCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const lastSpinAtRef = useRef(0);
  const navTimerRef = useRef<number | null>(null);
  const prefersReduced = useReducedMotion();

  const [spinAngle, setSpinAngle] = useState(0);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 260, damping: 22, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 260, damping: 22, mass: 0.5 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [9, -9]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-11, 11]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], [15, 85]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [15, 85]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.18) 0%, rgba(110, 231, 183, 0.06) 38%, transparent 72%)`;

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const triggerSpin = (force = false) => {
    if (prefersReduced) return;
    const now = Date.now();
    if (!force && now - lastSpinAtRef.current < 850) return;
    lastSpinAtRef.current = now;
    setSpinAngle((prev) => prev + 360);
  };

  const handleOpenDetails = () => {
    if (prefersReduced) {
      onNavigate('product-details', { id: product.id });
      return;
    }
    triggerSpin(true);
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
    }
    navTimerRef.current = window.setTimeout(() => {
      onNavigate('product-details', { id: product.id });
    }, 520);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    triggerSpin(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(xPct);
    pointerY.set(yPct);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleAddClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggerSpin(true);
    onAdd(product);
  };

  return (
    <div className="perspective-1000 h-full">
      <motion.article
        ref={cardRef}
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{
          duration: 0.45,
          delay: prefersReduced ? 0 : Math.min(index * 0.06, 0.3),
          ease: [0.16, 1, 0.3, 1],
        }}
        whileHover={
          prefersReduced
            ? undefined
            : {
                scale: 1.025,
                y: -6,
              }
        }
        whileTap={prefersReduced ? undefined : { scale: 0.985 }}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
              }
        }
        className="group relative h-full preserve-3d"
      >
        <motion.div
          animate={prefersReduced ? undefined : { rotateY: spinAngle }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-full glass-panel preserve-3d rounded-2xl overflow-hidden flex flex-col justify-between transition-colors duration-300 hover:border-emerald-300/45 hover:shadow-[0_24px_52px_rgba(10,70,35,0.45)]"
        >
          {!prefersReduced && (
            <motion.div
              aria-hidden="true"
              style={{ background: glareBackground }}
              className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
          )}

          <div className="relative z-20">
            <button
              type="button"
              onClick={handleOpenDetails}
              className="w-full block text-left cursor-pointer overflow-hidden"
            >
              <div className="transition-transform duration-500 ease-out group-hover:scale-[1.04]">
                <ProductVisual
                  imageUrl={product.imageUrl}
                  name={product.productName}
                  category={product.productCategory}
                  className="w-full h-52"
                />
              </div>
            </button>

            <div className="p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-emerald-200/75">
                <span>{product.productCategory}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{product.sellerName}</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-white line-clamp-1 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-emerald-100">
                {product.productName}
              </h3>
              <p className="text-sm text-emerald-100/75 line-clamp-2 min-h-[2.5rem]">
                {product.productDescription || emptyDescription}
              </p>
            </div>
          </div>

          <div className="relative z-20 px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <span className="font-mono-tabular text-base font-semibold text-amber-300">
              UGX {formatUGX(product.productPrice)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenDetails}
                className="px-3 py-2 rounded-lg glass-surface text-xs font-medium text-white hover:border-white/30 whitespace-nowrap cursor-pointer"
              >
                {detailsLabel}
              </button>
              <button
                type="button"
                onClick={handleAddClick}
                className="px-3.5 py-2 rounded-lg btn-primary-glass text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {isAdded ? 'Added' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.article>
    </div>
  );
}


import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import type { LiquidGlassConfig, SurfaceCategoryName } from '../engine/types';
import { buildGlassCssVars, type LiquidGlassWasmExports } from '../engine/wasmBridge';

interface GlassSurfaceProps {
  core: LiquidGlassWasmExports;
  config: LiquidGlassConfig;
  category: SurfaceCategoryName;
  systemPrefersDark?: boolean;
  active?: boolean;
  interactiveSheen?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
  role?: string;
  'aria-label'?: string;
  'data-surface-id'?: string;
}

export function GlassSurface({
  core,
  config,
  category,
  systemPrefersDark = false,
  active = true,
  interactiveSheen = true,
  className = '',
  style,
  children,
  onClick,
  role,
  'aria-label': ariaLabel,
  'data-surface-id': surfaceId,
}: GlassSurfaceProps) {
  const vars = active
    ? (buildGlassCssVars(core, config, category, systemPrefersDark) as CSSProperties)
    : undefined;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!active || !interactiveSheen || config.animation === 'none') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    e.currentTarget.style.setProperty('--lg-pointer-x', `${x}%`);
    e.currentTarget.style.setProperty('--lg-pointer-y', `${y}%`);
  };

  return (
    <div
      className={`${active ? 'lg-glass' : ''} ${className}`.trim()}
      style={{ ...vars, ...style }}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      role={role}
      aria-label={ariaLabel}
      data-lg-surface={active ? category : undefined}
      data-surface-id={surfaceId}
    >
      {children}
    </div>
  );
}

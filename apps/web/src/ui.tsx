// 药安心 · 共享图标与基元组件。
import type { CSSProperties, ReactNode } from 'react';

type SvgProps = { size?: number; style?: CSSProperties; className?: string; strokeWidth?: string | number };

export function Mascot({ size = 44, height, style }: { size?: number; height?: number; style?: CSSProperties }) {
  const h = height ?? size * 1.2;
  return (
    <svg width={size} height={h} viewBox="0 0 100 120" role="img" aria-label="药安心吉祥物" style={style}>
      <g fill="none" stroke="#0B2D5E" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M75 56q10-4 12-15" />
        <path d="M62 94l7 13 9-6" />
        <path d="M40 94l-3 9" />
        <path d="M23 62q-6 0-7 7" />
      </g>
      <circle cx="88" cy="39" r="6.5" fill="#0B2D5E" />
      <g stroke="#00D1C1" strokeWidth="7" strokeLinecap="round">
        <path d="M84 7l-3 9" />
        <path d="M89 24l8-3" />
      </g>
      <g transform="rotate(3 48 53)">
        <rect x="20" y="10" width="56" height="86" rx="28" fill="#00D1C1" />
        <path d="M20 60V38a28 28 0 0 1 56 0v17z" fill="#1A86FF" />
        <path d="M31 37a12 12 0 0 1 12-12h11a12 12 0 0 1 12 12v13q-17.5 9-35 0z" fill="#FFFFFF" />
        <g stroke="#0B2D5E" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M36 40q3.5-4.5 7 0" />
          <path d="M52 40q3.5-4.5 7 0" />
          <path d="M44 46q3.5 3 7 0" />
        </g>
      </g>
      <path d="M12 80v-5a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5v5" fill="none" stroke="#0B2D5E" strokeWidth="4.5" />
      <rect x="3" y="79" width="35" height="28" rx="6" fill="#FFFFFF" stroke="#0B2D5E" strokeWidth="4.5" />
      <path d="M20.5 86v14M13.5 93h14" stroke="#00D1C1" strokeWidth="5" strokeLinecap="round" />
      <circle cx="15.5" cy="70.5" r="5" fill="#0B2D5E" />
    </svg>
  );
}

function I({ size = 24, children, ...rest }: SvgProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const IconHome = (p: SvgProps) => <I {...p}><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></I>;
export const IconPlan = (p: SvgProps) => <I {...p}><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-40 12 12)" /><path d="m9.3 8.8 5.4 6.4" /></I>;
export const IconReport = (p: SvgProps) => <I {...p}><path d="M5 20v-8M11 20V5M17 20v-5M3 20h18" /></I>;
export const IconSettings = (p: SvgProps) => (
  <I {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </I>
);
export const IconScan = (p: SvgProps) => <I {...p}><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M11 9v6M14 9v6M17 9v6" /></I>;
export const IconPhone = (p: SvgProps) => <I {...p}><path d="M5 4h3.5l2 5-2.4 1.5a11 11 0 0 0 5.4 5.4L15 13.5l5 2V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></I>;
export const IconAlert = (p: SvgProps) => <I {...p} strokeWidth="2.4"><path d="M12 3.5 2.5 20h19z" /><path d="M12 10v4.5M12 17.5v.2" /></I>;
export const IconCheck = (p: SvgProps) => <I {...p} strokeWidth="2.6"><path d="m5 12 5 5 9-10" /></I>;
export const IconChevron = (p: SvgProps) => <I {...p}><path d="m9 6 6 6-6 6" /></I>;
export const IconClose = (p: SvgProps) => <I {...p}><path d="M6 6l12 12M18 6 6 18" /></I>;
export const IconClock = (p: SvgProps) => <I {...p}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2" /></I>;
export const IconMic = (p: SvgProps) => <I {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></I>;
export const IconPlay = (p: SvgProps) => <I {...p}><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></I>;
export const IconUpload = (p: SvgProps) => <I {...p}><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></I>;

export function Battery({ pct = 100, color = '#0B2D5E' }: { pct?: number; color?: string }) {
  const inner = Math.max(1.5, Math.round((pct / 100) * 15 * 10) / 10);
  return (
    <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true">
      <rect x="0.75" y="0.75" width="18" height="10.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="19.5" y="3.5" width="2" height="5" rx="1" fill="currentColor" />
      <rect x="2.5" y="2.5" width={inner} height="7" rx="1.2" fill={color} />
    </svg>
  );
}

// 半片图形
export function HalfPill({ size = 15, color = '#4A5A72' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke={color} strokeWidth="1.3" />
      <path d="M8 1.5a6.5 6.5 0 0 0 0 13z" fill={color} />
    </svg>
  );
}

// 颜色圆点（色点旁始终带文字）
export function ColorDot({ hex, size = 22 }: { hex: string; size?: number }) {
  return <span style={{ width: size, height: size, borderRadius: '50%', background: hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', flex: '0 0 auto' }} />;
}

// 颜色文字（色点旁的颜色名）
export function ColorName({ name }: { name: string }) {
  return <span>{name}色</span>;
}

import { AppProvider, useApp } from './state/yaoanxin';
import { Today } from './pages/Today';
import { Plan } from './pages/Plan';
import { Report } from './pages/Report';
import { Settings } from './pages/Settings';
import { Overlays } from './overlays';
import { C, FONT } from './lib/tokens';
import { Mascot, IconHome, IconPlan, IconReport, IconSettings, IconScan, Battery } from './ui';

function DemoBar() {
  const { vals, act } = useApp();
  return (
    <div style={{ background: C.demoBar, color: C.white, padding: '10px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.04em', color: C.badgeText, whiteSpace: 'nowrap' }}>DEMO 状态 · 非产品界面</div>
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', flex: '1 1 320px', minWidth: 320, padding: '2px 0' }}>
        {vals.demos.map((d) => (
          <button key={d.id} type="button" onClick={() => act.applyDemo(d.id)} style={{ border: `1px solid ${d.on ? C.mint : C.badgeLine}`, background: d.on ? C.mint : 'transparent', color: d.on ? C.demoActiveFg : C.badgeFg, font: 'inherit', fontSize: 13, fontWeight: 600, padding: '6px 12px', borderRadius: 999, cursor: 'pointer', whiteSpace: 'nowrap', minHeight: 32 }}>
            {d.label}
          </button>
        ))}
      </div>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.badgeFg, cursor: 'pointer', whiteSpace: 'nowrap' }}>
        <input type="checkbox" checked={vals.dev} onChange={act.toggleDev} style={{ width: 16, height: 16, margin: 0, accentColor: C.mint }} />
        显示联调字段
      </label>
    </div>
  );
}

function SideNav() {
  const { vals, act } = useApp();
  const item = (key: 'today' | 'plan' | 'report' | 'settings', label: string, icon: React.ReactNode, badge?: string | null) => {
    const n = vals.nav[key];
    return (
      <button type="button" onClick={() => act.go(key)} style={{ border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, padding: '14px 14px', borderRadius: 16, fontSize: 17, textAlign: 'left', background: n.bg, color: n.fg, fontWeight: n.fw, minHeight: 54 }}>
        {icon}
        {label}
        {badge && <span style={{ marginLeft: 'auto', width: 10, height: 10, borderRadius: '50%', background: badge }} />}
      </button>
    );
  };
  return (
    <aside style={{ flex: '0 0 264px', boxSizing: 'border-box', background: C.white, borderRight: `1px solid ${C.line}`, padding: '28px 18px', display: 'flex', flexDirection: 'column', gap: 28 }}>
      <button type="button" onClick={act.toggleDemo} aria-label="显示或隐藏演示工具栏" style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px' }}>
        <Mascot size={48} height={57} />
        <div style={{ fontFamily: "'Noto Sans SC', 'PingFang SC', sans-serif", fontWeight: 900, fontSize: 26, letterSpacing: '0.04em', color: C.navy }}>药安心</div>
      </button>
      <nav aria-label="主导航" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {item('today', '今天', <IconHome size={24} />, vals.alertBadge ? C.danger : null)}
        {item('plan', '计划', <IconPlan size={24} />, vals.hasReview ? C.amber : null)}
        {item('report', '报告', <IconReport size={24} />)}
        {item('settings', '设置', <IconSettings size={24} />)}
      </nav>
      <button type="button" onClick={() => act.openAdd()} style={{ border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, padding: '16px 14px', borderRadius: 16, minHeight: 56 }}>
        <IconScan size={22} />
        扫码录药
      </button>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 6px' }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: C.surfaceBlue2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 17, color: C.primaryInk }}>{vals.avatarChar}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{vals.patientTitle}</div>
          <div style={{ fontSize: 14, color: C.ink3 }}>{vals.patientSub}</div>
        </div>
      </div>
    </aside>
  );
}

function TopBar() {
  const { vals, act } = useApp();
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 20px', background: C.white }}>
      <button type="button" onClick={act.toggleDemo} aria-label="显示或隐藏演示工具栏" style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0 }}>
        <Mascot size={37} height={44} />
        <div style={{ fontFamily: "'Noto Sans SC', 'PingFang SC', sans-serif", fontWeight: 900, fontSize: 22, letterSpacing: '0.04em' }}>药安心</div>
      </button>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: vals.hw.chipBg, borderRadius: 999, padding: '7px 12px', fontSize: 15, fontWeight: 700, color: vals.hw.batFg }}>
        <Battery pct={Number(vals.hw.batText.replace('%', '')) || 0} color={vals.hw.batFg === C.dangerInk ? C.danger : C.navy} />
        {vals.hw.batText}
      </div>
    </header>
  );
}

function BottomTabs() {
  const { vals, act } = useApp();
  const tab = (key: 'today' | 'plan' | 'report' | 'settings', label: string, icon: React.ReactNode, badge?: string | null) => {
    const n = vals.nav[key];
    return (
      <button type="button" onClick={() => act.go(key)} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 0', minHeight: 58, color: n.tab, fontSize: 14, fontWeight: n.fw, position: 'relative' }}>
        {icon}
        {label}
        {badge && <span style={{ position: 'absolute', top: 4, left: '58%', width: 11, height: 11, borderRadius: '50%', background: badge, boxShadow: `0 0 0 2px ${C.white}` }} />}
      </button>
    );
  };
  return (
    <nav aria-label="主导航" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 30, background: C.white, borderTop: `1px solid ${C.line}`, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', padding: '6px 8px 14px' }}>
      {tab('today', '今天', <IconHome size={26} />, vals.alertBadge ? C.danger : null)}
      {tab('plan', '计划', <IconPlan size={26} />, vals.hasReview ? C.amber : null)}
      {tab('report', '报告', <IconReport size={26} />)}
      {tab('settings', '设置', <IconSettings size={26} />)}
    </nav>
  );
}

function ScanFab() {
  const { act } = useApp();
  return (
    <button type="button" onClick={() => act.openAdd()} style={{ position: 'fixed', right: 18, bottom: 92, zIndex: 31, border: 0, font: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, padding: '15px 20px', borderRadius: 999, boxShadow: C.fabShadow, minHeight: 56 }}>
      <IconScan size={22} />
      扫码录药
    </button>
  );
}

function Shell() {
  const { vals } = useApp();
  // 联调列表会增长，允许在原来的手机预览框内滚动，不移动底部导航。
  const scrollable = vals.narrow && vals.edgeMode;
  // 真实触屏手机（手机登录 demo）不套「手机外框」；桌面窄窗口 / 窄屏 e2e 才套（对齐原型截图）。
  const isTouch = typeof window !== 'undefined' && ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0);
  const bezel = vals.narrow && !isTouch;
  const frame = bezel
    ? { ...(scrollable ? { display: 'flex', flexDirection: 'column' as const } : {}), marginTop: 24, height: 844, transform: 'translateZ(0)', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' as const }
    : {};
  return (
    <div style={{ fontFamily: FONT.family, color: C.navy, background: C.white, lineHeight: 1.5, minHeight: 844, position: 'relative', ...frame }}>
      {vals.showDemo && <DemoBar />}
      <div style={{ display: 'flex', ...(scrollable ? { overflowY: 'auto', scrollbarWidth: 'none' } as const : {}), flexDirection: vals.shellDir as React.CSSProperties['flexDirection'], alignItems: 'stretch' }}>
        {vals.wide && <SideNav />}
        {vals.narrow && <TopBar />}
        <main style={{ flex: '1 1 auto', minWidth: 0, boxSizing: 'border-box', padding: vals.mainPad, zoom: vals.zoom }}>
          {vals.isToday && <Today />}
          {vals.isPlan && <Plan />}
          {vals.isReport && <Report />}
          {vals.isSettings && <Settings />}
        </main>
      </div>
      {vals.showFab && <ScanFab />}
      {vals.narrow && <BottomTabs />}
      <Overlays />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

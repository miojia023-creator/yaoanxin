// 阶段 0 空壳：真正的界面（4 页面 + 7 浮层 + DemoBar）在阶段 1 按原型还原。
export default function App() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-6">
      <div className="text-center">
        <div className="text-4xl font-black tracking-widest text-navy">药安心</div>
        <p className="mt-3 text-lg text-ink-2">安心胶囊 · 服药助手</p>
        <p className="mt-6 text-sm text-muted">阶段 0 部署空壳 · 界面将在阶段 1 还原（100% 按原型）</p>
      </div>
    </div>
  );
}

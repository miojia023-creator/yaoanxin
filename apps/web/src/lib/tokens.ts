// 设计令牌：颜色取自 @yaoanxin/contracts 的 TOKEN_COLOR（与 design/tokens.json 一致）。
// 规则：代码里只引用令牌名，不写裸色值。阶段 1 补齐字号阶梯、圆角、间距、字号缩放、交互时长。
export { TOKEN_COLOR, TOKEN_TIMING, FONT_SCALE, BREAKPOINT_CONTAINER_PX } from '@yaoanxin/contracts';

export const FONT_SIZES = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 34, 44, 64] as const;

export const RADII = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 999] as const;

export const CONTROL = {
  minTouch: 44,
  buttonPrimary: '56–58px',
  buttonSecondary: '46–54px',
  chip: 'min 32–44px',
} as const;

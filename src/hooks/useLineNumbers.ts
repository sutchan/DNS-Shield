// src/hooks/useLineNumbers.ts v3.23.43
// 视图辅助：依据文本内容为行号槽位生成行号。操作 DOM ref，属 UI 层逻辑，
// 故置于 hooks/ 而非纯逻辑 utils/（utils/ 约定不含 React/DOM 依赖）。
// v3.23.43：超长文本（> VIRTUAL_THRESHOLD 行）改为「滚动窗口」渲染，
// 只写可视区附近的行号并以 padding 撑满总高度，避免 20 万行行号产生
// 500 万像素高的整块文本节点，导致每次重排耗时数百毫秒（AdGuard 清单卡顿根因）。
import { countLines } from '../utils/lineCount';

/** 与 editor.css 中 .line-numbers / .editor-textarea 的 line-height: 1.5rem 对齐 */
export const LINE_NUMBER_HEIGHT = 24;
/** .line-numbers 的上/下内边距（0.75rem） */
const GUTTER_PADDING = 12;
/** 低于该行数继续整块渲染行号（与既有行为一致，测试依赖） */
export const VIRTUAL_LINE_NUMBER_THRESHOLD = 500;
/** 视口上下额外渲染的缓冲行数，降低快速滚动时露白 */
const OVERSCAN_ROWS = 12;
/** 容器尚未测量高度时的视口兜底值（与移动端编辑器高度一致） */
const FALLBACK_VIEWPORT_HEIGHT = 360;

// 记录各行号槽位已渲染的行数：行数未变时无需重建文本内容，
// 避免在超长文本中编辑时每次按键都生成数十万字符（T-P2-01）。
const renderedLineCounts = new WeakMap<HTMLElement, number>();
// 记录槽位总行数，供滚动时按窗口刷新（虚拟模式）
const totalLineCounts = new WeakMap<HTMLElement, number>();
// 记录当前虚拟窗口范围，滚动未跨出窗口时跳过多余 DOM 写入
const renderedWindows = new WeakMap<HTMLElement, string>();

// 直接拼接字符串，避免 Array.from 分配 N 元素中间数组
const buildNumberText = (start: number, end: number): string => {
  let text = '';
  for (let i = start; i <= end; i += 1) {
    text += i;
    if (i < end) text += '\n';
  }
  return text;
};

// 按当前滚动位置渲染可视区附近的行号：
// paddingTop 把首行推到正确位置，paddingBottom 补齐剩余行高，
// 使槽位 scrollHeight 恒等于「总行数 × 行高 + 上下内边距」，与原整块渲染一致，
// 外部设置 scrollTop 同步滚动时不会被截断。
const renderWindow = (el: HTMLElement, lineCount: number, scrollTop: number): void => {
  const viewport = el.clientHeight > 0 ? el.clientHeight : FALLBACK_VIEWPORT_HEIGHT;
  const visibleRows = Math.max(1, Math.ceil(viewport / LINE_NUMBER_HEIGHT));
  const rawStart = Math.floor(Math.max(0, scrollTop) / LINE_NUMBER_HEIGHT) - OVERSCAN_ROWS + 1;
  const start = Math.min(lineCount, Math.max(1, rawStart));
  const end = Math.min(lineCount, start + visibleRows + OVERSCAN_ROWS * 2 - 1);
  const key = `${lineCount}:${start}:${end}`;
  if (renderedWindows.get(el) === key) return;
  renderedWindows.set(el, key);
  el.style.paddingTop = `${GUTTER_PADDING + (start - 1) * LINE_NUMBER_HEIGHT}px`;
  el.style.paddingBottom = `${GUTTER_PADDING + (lineCount - end) * LINE_NUMBER_HEIGHT}px`;
  el.textContent = buildNumberText(start, end);
};

// 生成行号 - 使用 textContent，避免 XSS 风险和不必要的布局回流
export const generateLineNumbers = (text: string, ref: React.RefObject<HTMLDivElement | null>): void => {
  const el = ref.current;
  if (!el) return;
  // 与既有实现保持一致：空文本同样显示 1 行行号
  const lineCount = Math.max(countLines(text), 1);
  // 行数未变化时跳过重绘（用户在同一行内编辑的常见场景）
  if (renderedLineCounts.get(el) === lineCount) return;
  renderedLineCounts.set(el, lineCount);
  totalLineCounts.set(el, lineCount);
  if (lineCount <= VIRTUAL_LINE_NUMBER_THRESHOLD) {
    // 小文本恢复整块行号，并清掉虚拟窗口遗留的内边距
    el.style.paddingTop = '';
    el.style.paddingBottom = '';
    renderedWindows.delete(el);
    el.textContent = buildNumberText(1, lineCount);
    return;
  }
  renderWindow(el, lineCount, el.scrollTop || 0);
};

/** 滚动同步后刷新虚拟行号窗口（小文本为原生滚动，无需刷新） */
export const refreshLineNumbers = (el: HTMLElement | null): void => {
  if (!el) return;
  const lineCount = totalLineCounts.get(el);
  if (!lineCount || lineCount <= VIRTUAL_LINE_NUMBER_THRESHOLD) return;
  renderWindow(el, lineCount, el.scrollTop || 0);
};

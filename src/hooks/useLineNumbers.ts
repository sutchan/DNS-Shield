// src/hooks/useLineNumbers.ts v3.23.43
// 视图辅助：依据文本内容为行号槽位生成行号。操作 DOM ref，属 UI 层逻辑，
// 故置于 hooks/ 而非纯逻辑 utils/（utils/ 约定不含 React/DOM 依赖）。
// v3.23.43：超长文本（> VIRTUAL_LINE_NUMBER_THRESHOLD 行）改为「滚动窗口」渲染，
// 仅在绝对定位子层里挂载可视区附近的行号并随滚动平移，避免 20 万行行号形成
// 巨型文本节点（数百万像素高），造成每次重排数百毫秒（AdGuard 清单卡顿根因）。
import { countLines } from '../utils/lineCount';

/** 与 editor.css 中 .line-numbers / .editor-textarea 的 line-height: 1.5rem 对齐 */
export const LINE_NUMBER_HEIGHT = 24;
/** .line-numbers 的上内边距（0.75rem），虚拟行号首行起始偏移 */
const GUTTER_PADDING_TOP = 12;
/** 低于该行数继续整块渲染行号（与既有行为一致，测试依赖） */
export const VIRTUAL_LINE_NUMBER_THRESHOLD = 500;
/** 视口上下额外渲染的缓冲行数，降低快速滚动时露白 */
const OVERSCAN_ROWS = 12;
/** 容器尚未测量高度时的视口兜底值 */
const FALLBACK_VIEWPORT_HEIGHT = 360;

// 记录各行号槽位已渲染的行数：行数未变时无需重建文本内容，
// 避免在超长文本中编辑时每次按键都生成数十万字符（T-P2-01）。
const renderedLineCounts = new WeakMap<HTMLElement, number>();
// 记录槽位总行数，供滚动时按窗口刷新（虚拟模式）
const totalLineCounts = new WeakMap<HTMLElement, number>();
// 虚拟模式下的滚动窗口子层与当前渲染范围
const virtualNodes = new WeakMap<HTMLElement, HTMLDivElement>();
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

const ensureVirtualNode = (el: HTMLElement): HTMLDivElement => {
  const existing = virtualNodes.get(el);
  if (existing) return existing;
  // 清掉整块文本节点，改由绝对定位子层承载可视行号（不参与槽位高度计算）
  el.textContent = '';
  const layer = document.createElement('div');
  layer.className = 'line-numbers-window';
  layer.setAttribute('data-line-numbers-window', '');
  el.appendChild(layer);
  virtualNodes.set(el, layer);
  return layer;
};

// 按当前滚动位置渲染可视区附近的行号，并用 translateY 对齐滚动偏移：
// 第 n 行（1 起）的 y = 12 + (n-1)*24 - scrollTop，与原生整块行号滚动位置一致。
const renderWindow = (el: HTMLElement, lineCount: number, scrollTop: number): void => {
  const safeScroll = Math.max(0, scrollTop);
  const viewport = el.clientHeight > 0 ? el.clientHeight : FALLBACK_VIEWPORT_HEIGHT;
  const visibleRows = Math.max(1, Math.ceil(viewport / LINE_NUMBER_HEIGHT));
  const rawStart = Math.floor(safeScroll / LINE_NUMBER_HEIGHT) - OVERSCAN_ROWS + 1;
  const start = Math.min(lineCount, Math.max(1, rawStart));
  const end = Math.min(lineCount, start + visibleRows + OVERSCAN_ROWS * 2 - 1);
  const layer = ensureVirtualNode(el);
  const key = `${lineCount}:${start}:${end}`;
  if (renderedWindows.get(el) !== key) {
    renderedWindows.set(el, key);
    layer.textContent = buildNumberText(start, end);
  }
  const offsetY = GUTTER_PADDING_TOP + (start - 1) * LINE_NUMBER_HEIGHT - safeScroll;
  layer.style.transform = `translateY(${offsetY}px)`;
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
    // 小文本恢复整块行号，并移除虚拟窗口子层
    const layer = virtualNodes.get(el);
    if (layer) {
      layer.remove();
      virtualNodes.delete(el);
    }
    renderedWindows.delete(el);
    el.textContent = buildNumberText(1, lineCount);
    return;
  }
  // 虚拟模式固定从顶部开始渲染；后续由滚动同步（syncScroll / syncOutputScroll）驱动平移
  renderWindow(el, lineCount, 0);
};

/** 滚动同步：小文本沿用原生 scrollTop 同步；超长文本改由虚拟窗口按源滚动位置平移 */
export const syncLineNumberScroll = (el: HTMLElement | null, scrollTop: number): void => {
  if (!el) return;
  const lineCount = totalLineCounts.get(el);
  if (lineCount && lineCount > VIRTUAL_LINE_NUMBER_THRESHOLD) {
    // 虚拟模式下行号槽自身不滚动（避免与 translateY 叠加位移）
    if (el.scrollTop !== 0) el.scrollTop = 0;
    renderWindow(el, lineCount, scrollTop);
    return;
  }
  el.scrollTop = scrollTop;
};

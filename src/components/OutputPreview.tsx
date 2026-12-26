// src/components/OutputPreview.tsx v3.23.36
// 输出预览区：对超长规则文本启用虚拟渲染（仅挂载可视区切片），
// 显著降低 DOM 内存与首次布局/绘制成本；行数较少时保持原有整体渲染，
// 保留自动换行与文本选择的既有体验。
// v3.23.26：改用行偏移表（lineSlice）按需切片，不再对整份输出 split('\n')
// 分配十余万行字符串（性能对齐 T-PERF-01/T-PERF-02）。
// v3.23.35：预览容器可聚焦键盘滚动；内容横向溢出时显示滚动提示；
// 虚拟化模式在打印/整页输出时以静态副本兜底，避免仅输出可视切片。

import { useEffect, useMemo, useState, type FC, type RefObject } from 'react';
import { useVirtualList } from '../hooks/useVirtualList';
import { countLines } from '../utils/lineCount';
import { buildLineOffsets, sliceLines } from '../utils/lineSlice';

/** 打印静态副本字符上限：超长文本不复制完整 DOM，避免打印内存膨胀 */
const PRINT_FALLBACK_MAX_CHARS = 200_000;

interface OutputPreviewProps {
  /** 当前格式的完整输出文本 */
  content: string;
  /** 滚动容器 ref：供虚拟列表读取 scrollTop，并供外部同步行号列 */
  scrollRef: RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  id: string;
  ariaLabel: string;
  /** 横向滚动提示文案（i18n 注入） */
  scrollHint: string;
}

export const OutputPreview: FC<OutputPreviewProps> = ({
  content,
  scrollRef,
  onScroll,
  id,
  ariaLabel,
  scrollHint
}) => {
  // 行数统计走非分配实现（countLines 带单槽记忆化，同一文本不重复扫描）
  const itemCount = useMemo(() => countLines(content), [content]);
  const { isVirtualized, startIndex, endIndex, offsetY, totalHeight } = useVirtualList({
    itemCount,
    containerRef: scrollRef
  });

  // 仅在虚拟化模式下构建行偏移表；小文本直接整体渲染正文，无需任何切片
  const lineOffsets = useMemo(
    () => (isVirtualized ? buildLineOffsets(content) : null),
    [isVirtualized, content]
  );
  const visible = useMemo(
    () => (lineOffsets ? sliceLines(content, lineOffsets, startIndex, endIndex) : []),
    [content, lineOffsets, startIndex, endIndex]
  );

  // 横向溢出检测：仅在需要横向滚动时提示（移动端长规则行）
  const [overflowX, setOverflowX] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setOverflowX(el.scrollWidth > el.clientWidth + 1);
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [scrollRef, content]);

  // 小文本：保持原有整体渲染（自动换行 + 可选中复制）
  if (!isVirtualized) {
    return (
      <div
        className="editor-preview"
        id={id}
        onScroll={onScroll}
        ref={scrollRef}
        role="tabpanel"
        aria-label={ariaLabel}
        tabIndex={0}
      >
        {content}
      </div>
    );
  }

  // 大文本：仅挂载可视区切片，容器高度保持总高度以维持滚动条比例
  return (
    <>
      <div
        className="editor-preview is-virtualized"
        id={id}
        onScroll={onScroll}
        ref={scrollRef}
        role="tabpanel"
        aria-label={ariaLabel}
        tabIndex={0}
      >
        <div className="preview-virtual" style={{ height: totalHeight }} id={`${id}-virtual`}>
          <div className="preview-virtual-rows" style={{ transform: 'translateY(' + offsetY + 'px)' }} id={`${id}-virtual-rows`}>
            {visible.map((line, index) => (
              <div className="preview-line" key={startIndex + index} id={`${id}-line-${startIndex + index}`}>
                {line}
              </div>
            ))}
          </div>
        </div>
        {overflowX && (
          <span className="preview-scroll-hint" id={`${id}-scroll-hint`} aria-hidden="true">
            {scrollHint}
          </span>
        )}
      </div>
      {content.length <= PRINT_FALLBACK_MAX_CHARS && (
        <pre className="print-only-preview" id={`${id}-print`} aria-hidden="true">
          {content}
        </pre>
      )}
    </>
  );
};

// src/components/SourceVirtualView.tsx v3.23.43
// 超长输入源（如 AdGuard 5MB 清单）的只读虚拟预览：
// 原生 textarea 会把全部行排版为文本行盒，20 万行时单次布局耗时数秒导致页面卡死。
// 这里复用输出预览的虚拟列表，仅挂载可视区行并保持与行号槽位滚动同步。
'use client';
import { useEffect, useMemo, useRef, type FC } from 'react';
import { useVirtualList } from '../hooks/useVirtualList';
import { countLines } from '../utils/lineCount';
import { buildLineOffsets, sliceLines } from '../utils/lineSlice';

interface SourceVirtualViewProps {
  content: string;
  ariaBusy: boolean;
  onScroll: (scrollEl: HTMLElement) => void;
}

export const SourceVirtualView: FC<SourceVirtualViewProps> = ({ content, ariaBusy, onScroll }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  // 行数与偏移表均按文本引用缓存，避免滚动重渲染时重复扫描数百万字符
  const itemCount = useMemo(() => countLines(content), [content]);
  const lineOffsets = useMemo(() => buildLineOffsets(content), [content]);
  const { startIndex, endIndex, offsetY, totalHeight } = useVirtualList({
    itemCount,
    containerRef: scrollRef
  });
  const visible = useMemo(
    () => sliceLines(content, lineOffsets, startIndex, endIndex),
    [content, lineOffsets, startIndex, endIndex]
  );

  // 内容替换后（预设/URL/排序/去重）让行号槽跟随当前滚动位置重新对齐：
  // 容器复用时旧 scrollTop 可能超出新内容高度，浏览器会自动夹取，这里同步夹取后的值。
  useEffect(() => {
    if (scrollRef.current) onScroll(scrollRef.current);
  }, [content, onScroll]);

  return (
    <div
      className="editor-preview is-virtualized"
      id="source-editor"
      ref={scrollRef}
      role="textbox"
      aria-multiline="true"
      aria-readonly="true"
      aria-busy={ariaBusy}
      aria-describedby="source-editor-help"
      tabIndex={0}
      onScroll={(event) => onScroll(event.currentTarget)}
    >
      <div className="preview-virtual" style={{ height: totalHeight }} id="source-editor-virtual">
        <div
          className="preview-virtual-rows"
          style={{ transform: 'translateY(' + offsetY + 'px)' }}
          id="source-editor-virtual-rows"
        >
          {visible.map((line, index) => (
            <div
              className="preview-line"
              key={startIndex + index}
              id={`source-editor-line-${startIndex + index}`}
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

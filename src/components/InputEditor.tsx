// src/components/InputEditor.tsx v3.23.43
// 域名编辑器组件 —— 从 InputPanel 拆分
// DOM id 统一为 kebab-case 语义命名（source-editor / input-line-numbers），
// 与项目规范及 useHomeController.scrollToInput 的 getElementById 契约一致。
// v3.23.43：超长输入（行数或字符数超过阈值）改为只读虚拟预览 SourceVirtualView，
// 避免原生 textarea 排版 20 万行导致主线程数秒卡死；常规规模仍为可编辑 textarea。
'use client';
import * as React from 'react';
import { useT } from '../context/AppContext';
import { countLines } from '../utils/lineCount';
import { SourceVirtualView } from './SourceVirtualView';

/** 超过该行数或字符数时切换为虚拟只读预览（原生 textarea 排版成本随行数线性膨胀） */
export const VIRTUAL_INPUT_LINE_THRESHOLD = 20000;
export const VIRTUAL_INPUT_CHAR_THRESHOLD = 1_000_000;

interface InputEditorProps {
  sourceInput: string;
  lineNumbersRef: React.RefObject<HTMLDivElement | null>;
  sourceTextareaRef: React.RefObject<HTMLTextAreaElement | null>;
  handleSourceInput: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  syncScroll: (scrollEl?: HTMLElement | null) => void;
  /** 首屏 / 远端数据加载中：显示加载遮罩而非空编辑器（v3.23.14） */
  isLoading: boolean;
}

const InputEditor: React.FC<InputEditorProps> = ({
  sourceInput,
  lineNumbersRef,
  sourceTextareaRef,
  handleSourceInput,
  syncScroll,
  isLoading,
}) => {
  const t = useT();
  // countLines 带单槽记忆化，同一文本引用不重复扫描
  const isOversize =
    sourceInput.length >= VIRTUAL_INPUT_CHAR_THRESHOLD ||
    countLines(sourceInput) >= VIRTUAL_INPUT_LINE_THRESHOLD;
  // 文本内容变化（含程序化替换预设/清空）后刷新行号槽：
  // 从虚拟预览切回 textarea 时重置旧滚动位置；输入时同步虚拟行号窗口的行数变化。
  React.useEffect(() => {
    if (!isOversize) syncScroll(sourceTextareaRef.current);
  }, [sourceInput, isOversize, sourceTextareaRef, syncScroll]);
  return (
    <>
      <div className="editor-container" id="editor-container" aria-busy={isLoading}>
        <div className="line-numbers" id="input-line-numbers" ref={lineNumbersRef} aria-hidden="true"></div>
        <label htmlFor="source-editor" className="sr-only">{t.inputPlaceholder}</label>
        {isOversize ? (
          <SourceVirtualView content={sourceInput} ariaBusy={isLoading} onScroll={syncScroll} />
        ) : (
          <textarea
            id="source-editor"
            placeholder={isLoading ? String(t.toast.loading) : t.inputPlaceholder}
            value={sourceInput}
            onChange={handleSourceInput}
            onScroll={(e) => syncScroll(e.currentTarget)}
            ref={sourceTextareaRef}
            aria-describedby="source-editor-help"
            aria-busy={isLoading}
            className="editor-textarea"
          />
        )}
        {isLoading && (
          <div className="editor-loading" id="editor-loading" role="status">
            <span className="editor-loading-spinner" aria-hidden="true" />
            <span>{String(t.toast.loading)}</span>
          </div>
        )}
      </div>
      <div id="source-editor-help" className="sr-only">
        {t.inputHelp}
      </div>
    </>
  );
};

export default InputEditor;

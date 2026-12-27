// src/components/__tests__/InputEditor.virtual.test.ts v3.23.43
// 超长输入虚拟只读预览契约：常规规模保持可编辑 textarea；
// 超过阈值（2 万行或 100 万字符）改用虚拟只读视图，避免原生 textarea 排版 20 万行卡死主线程。
// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import React from 'react';
import InputEditor from '../InputEditor';
import { AppProvider } from '../../context/AppContext';
import { getTranslation } from '../../utils/i18n';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const renderEditor = (overrides: Partial<React.ComponentProps<typeof InputEditor>> = {}) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const Provider = AppProvider as unknown as React.FC<{
    value: { t: ReturnType<typeof getTranslation> };
    children?: React.ReactNode;
  }>;
  const props: React.ComponentProps<typeof InputEditor> = {
    sourceInput: 'a.example.com\nb.example.com',
    lineNumbersRef: { current: null },
    sourceTextareaRef: { current: null },
    handleSourceInput: vi.fn(),
    syncScroll: vi.fn(),
    isLoading: false,
    ...overrides
  };
  act(() => {
    root.render(
      React.createElement(
        Provider,
        { value: { t: getTranslation('zh-cn') } },
        React.createElement(InputEditor, props)
      )
    );
  });
  return {
    host,
    props,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    }
  };
};

afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

describe('InputEditor · 超长输入虚拟只读视图（v3.23.43）', () => {
  it('常规规模渲染可编辑 textarea 并传递 aria-busy', () => {
    const { host, unmount } = renderEditor({ sourceInput: 'a.example.com\nb.example.com', isLoading: true });
    const editor = host.querySelector('#source-editor');
    expect(editor?.tagName).toBe('TEXTAREA');
    expect((editor as HTMLTextAreaElement).value).toBe('a.example.com\nb.example.com');
    expect(editor?.getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('.editor-preview')).toBeNull();
    unmount();
  });

  it('超过 2 万行切换为虚拟只读 textbox，仅挂载可视区少量行', () => {
    const sourceInput = Array.from({ length: 20001 }, (_, i) => `ad${i}.example.com^`).join('\n');
    const syncScroll = vi.fn();
    const { host, unmount } = renderEditor({ sourceInput, syncScroll });
    const editor = host.querySelector('#source-editor');
    expect(editor?.tagName).toBe('DIV');
    expect(editor?.getAttribute('role')).toBe('textbox');
    expect(editor?.getAttribute('aria-readonly')).toBe('true');
    expect(editor?.getAttribute('tabindex')).toBe('0');
    expect(host.querySelector('textarea#source-editor')).toBeNull();
    const rows = host.querySelectorAll('#source-editor .preview-line');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(100);
    // 挂载后主动同步一次行号槽（源滚动位置初始为 0）
    expect(syncScroll).toHaveBeenCalled();
    unmount();
  });

  it('超过 100 万字符（即使单行）同样切换为虚拟只读视图', () => {
    const { host, unmount } = renderEditor({ sourceInput: 'a'.repeat(1_000_001) });
    const editor = host.querySelector('#source-editor');
    expect(editor?.tagName).toBe('DIV');
    expect(editor?.getAttribute('aria-readonly')).toBe('true');
    unmount();
  });
});

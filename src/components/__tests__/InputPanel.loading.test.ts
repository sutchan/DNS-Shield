// src/components/__tests__/InputPanel.loading.test.ts v3.23.48
// 首屏加载态契约：加载中统计区以占位符「—」替代 0，并展示加载提示，编辑器显示加载遮罩；
// 加载完成后恢复真实统计、移除加载提示与遮罩。防止「先显示 0 再跳变为真实值」的闪变回归。
// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import React from 'react';
import InputPanel from '../InputPanel';
import type { InputPanelProps } from '../InputPanel.types';
import { AppProvider } from '../../context/AppContext';
import { getTranslation } from '../../utils/i18n';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const makeProps = (overrides: Partial<InputPanelProps> = {}): InputPanelProps => ({
  sourceInput: '',
  urls: [],
  isUrlSectionCollapsed: false,
  stats: {
    domainCount: 0,
    validCount: 0,
    commentCount: 20,
    blacklistCount: 495,
    whitelistCount: 232,
    customDnsCount: 0,
    totalLines: 912,
    invalidCount: 0
  },
  activePreset: '',
  lineNumbersRef: { current: null },
  sourceTextareaRef: { current: null },
  urlInput: '',
  setUrlInput: vi.fn(),
  urlErrorCode: null,
  clearUrlError: vi.fn(),
  toggleSection: vi.fn(),
  handleSourceInput: vi.fn(),
  syncScroll: vi.fn(),
  clearAll: vi.fn(),
  sortDomains: vi.fn(),
  generateRules: vi.fn(),
  dedupeDomains: vi.fn(),
  loadPreset: vi.fn(),
  fetchFromUrl: vi.fn(),
  addUrl: vi.fn(),
  sortUrls: vi.fn(),
  fetchAllUrls: vi.fn(),
  setUrls: vi.fn(),
  isLoading: true,
  progress: null,
  isProcessing: false,
  categoryAvailable: false,
  categoryIndex: new Map(),
  selectedCategories: new Set(),
  onToggleCategory: vi.fn(),
  onClearCategories: vi.fn(),
  ...overrides
});

const renderPanel = (props: InputPanelProps) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  // AppProvider 的 children 在类型上是必填 prop；测试里按 React 规范作为 createElement 第三参数传入
  const Provider = AppProvider as unknown as React.FC<{
    value: { t: ReturnType<typeof getTranslation> };
    children?: React.ReactNode;
  }>;
  act(() => {
    root.render(
      React.createElement(Provider, { value: { t: getTranslation('zh-cn') } },
        React.createElement(InputPanel, props)
      )
    );
  });
  return {
    host,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    }
  };
};

describe('InputPanel · 首屏加载态', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  it('加载中：统计值显示占位符并出现加载提示与编辑器遮罩', () => {
    const { host, unmount } = renderPanel(makeProps({ isLoading: true }));
    expect(host.querySelector('#stats-bar')?.getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('#stat-domains')?.textContent).toBe('—');
    expect(host.querySelector('#stats-bar')?.querySelectorAll('.stat-skeleton').length).toBe(6);
    expect(host.querySelector('#stats-loading')?.classList.contains('sr-only')).toBe(true);
    expect(host.querySelector('#stats-loading')).not.toBeNull();
    expect(host.querySelector('#editor-loading')).not.toBeNull();
    expect(host.querySelector('#source-editor')?.getAttribute('aria-busy')).toBe('true');
    unmount();
  });

  it('加载完成：显示真实统计并移除加载提示与遮罩', () => {
    const { host, unmount } = renderPanel(makeProps({ isLoading: false }));
    expect(host.querySelector('#stats-bar')?.getAttribute('aria-busy')).toBe('false');
    expect(host.querySelector('#stat-domains')?.textContent).toBe('495');
    expect(host.querySelector('#stat-whitelist')?.textContent).toBe('232');
    expect(host.querySelector('#stats-loading')).toBeNull();
    expect(host.querySelector('#editor-loading')).toBeNull();
    expect(host.querySelector('#source-editor')?.getAttribute('aria-busy')).toBe('false');
    // v3.23.48 层级重排：前 3 项主读数 / 后 3 项辅助读数 / 细分隔线
    expect(host.querySelectorAll('#stats-bar .stat-badge.primary').length).toBe(3);
    expect(host.querySelectorAll('#stats-bar .stat-badge.secondary').length).toBe(3);
    expect(host.querySelector('#stats-divider')).not.toBeNull();
    unmount();
  });
});

describe('InputPanel · URL 错误常驻与分类说明（v3.23.35）', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  it('host 不在白名单时输入框下方常驻错误并关联 aria-invalid / aria-errormessage', () => {
    const clearUrlError = vi.fn();
    const { host, unmount } = renderPanel(makeProps({
      urlErrorCode: 'urlHostNotAllowed',
      clearUrlError
    }));
    const input = host.querySelector('#url-input')!;
    const error = host.querySelector('#url-error')!;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-errormessage')).toBe('url-error');
    expect(input.getAttribute('aria-describedby')).toContain('url-error');
    expect(error.getAttribute('role')).toBe('alert');
    expect(error.textContent).toContain('不在允许列表');

    act(() => {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // React 受控输入需经原生 setter 触发变更
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(input, 'https://raw.githubusercontent.com/ok.txt');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(clearUrlError).toHaveBeenCalled();
    unmount();
  });

  it('无效格式与空输入分别展示对应常驻文案', () => {
    const invalid = renderPanel(makeProps({ urlErrorCode: 'invalidUrl' }));
    expect(invalid.host.querySelector('#url-error')?.textContent).toContain('有效');
    invalid.unmount();

    const empty = renderPanel(makeProps({ urlErrorCode: 'urlEnter' }));
    expect(empty.host.querySelector('#url-error')?.textContent).toContain('URL');
    empty.unmount();
  });

  it('分类筛选渲染口径说明并收敛零计数来源', () => {
    const index = new Map([['a.example.com', new Set(['curated' as const])]]);
    const { host, unmount } = renderPanel(makeProps({
      categoryAvailable: true,
      categoryIndex: index
    }));
    const group = host.querySelector('#category-filter')!;
    expect(group.getAttribute('aria-label')).toContain('上游来源');
    expect(group.getAttribute('aria-describedby')).toBe('category-filter-hint');
    expect(host.querySelector('#category-filter-hint')?.textContent).toContain('命中数');
    expect(host.querySelector('#category-adguard-btn')).toBeNull();
    expect(host.querySelector('#category-curated-btn .category-chip-count')?.textContent).toBe('1');
    unmount();

    // 已选中的零计数来源保留芯片以便取消选中，并显示「清空」文字操作
    const selectedZero = renderPanel(makeProps({
      categoryAvailable: true,
      categoryIndex: index,
      selectedCategories: new Set(['adguard' as const])
    }));
    expect(selectedZero.host.querySelector('#category-adguard-btn')).not.toBeNull();
    expect(selectedZero.host.querySelector('#category-clear-btn')?.className).toContain('category-clear-btn');
    selectedZero.unmount();
  });
});

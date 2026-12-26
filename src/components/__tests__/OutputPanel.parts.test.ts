// src/components/__tests__/OutputPanel.parts.test.ts v3.23.36
// 输出读数带与加载骨架契约：加载中显示骨架条（aria-busy），完成后显示真实读数；
// 域名合计带口径拆分 title 与读屏说明（黑名单 + 白名单 + 改道），避免与「唯一域名」混淆。
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act, createElement } from 'react';
import { PreviewStats, PreviewSkeleton } from '../OutputPanel.parts';
import { ALL_FORMATS } from '../../types/formats';
import type { FormatType } from '../../types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const formatLabel = Object.fromEntries(ALL_FORMATS.map((f) => [f, `label-${f}`])) as Record<FormatType, string>;
const t = { psFormat: '格式', psLines: '行', psDomains: '域名合计', psFormats: '种格式' };

function render(node: React.ReactNode) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(node));
  return {
    host,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

describe('OutputPanel · 读数带与加载骨架（v3.23.36）', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('加载中：四个读数位显示骨架条且标签保持可见', () => {
    const { host, unmount } = render(
      createElement(PreviewStats, {
        currentFormat: ALL_FORMATS[0],
        formatLabel,
        ruleLines: 0,
        domainTotal: 0,
        formatCount: 0,
        isLoading: true,
        t,
      })
    );
    const stats = host.querySelector('#preview-stats')!;
    expect(stats.getAttribute('aria-busy')).toBe('true');
    expect(stats.querySelectorAll('.preview-stat-skeleton').length).toBe(4);
    expect(stats.querySelectorAll('.preview-stat-label').length).toBe(4);
    expect(host.querySelector('#preview-stat-domains .preview-stat-value')?.textContent).toBe('—');
    unmount();
  });

  it('加载完成：展示真实读数，域名合计附口径拆分说明', () => {
    const breakdown = '黑名单 495 · 白名单 232 · 改道 0';
    const { host, unmount } = render(
      createElement(PreviewStats, {
        currentFormat: ALL_FORMATS[0],
        formatLabel,
        ruleLines: 742,
        domainTotal: 727,
        formatCount: 12,
        domainBreakdown: breakdown,
        t,
      })
    );
    const stats = host.querySelector('#preview-stats')!;
    expect(stats.getAttribute('aria-busy')).toBe('false');
    const domainCell = host.querySelector('#preview-stat-domains')!;
    expect(domainCell.getAttribute('title')).toBe(breakdown);
    expect(domainCell.textContent).toContain('727');
    expect(domainCell.textContent).toContain('域名合计');
    expect(domainCell.querySelector('.sr-only')?.textContent).toBe(breakdown);
    expect(host.querySelectorAll('.preview-stat-skeleton').length).toBe(0);
    unmount();
  });

  it('预览骨架：状态区域与固定宽度占位条', () => {
    const { host, unmount } = render(createElement(PreviewSkeleton, { label: '加载中...' }));
    const skeleton = host.querySelector('#output-preview-skeleton')!;
    expect(skeleton.getAttribute('role')).toBe('status');
    expect(skeleton.textContent).toContain('加载中...');
    expect(skeleton.querySelectorAll('.preview-skeleton-line').length).toBe(6);
    unmount();
  });
});

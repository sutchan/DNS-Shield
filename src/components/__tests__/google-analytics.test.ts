// src/components/__tests__/google-analytics.test.ts v3.23.36
// GA4 加载失败静默降级：外部 /gtag/js 返回 503 触发 onError 后卸载注入脚本，
// 不再初始化 gtag（AnalyticsScripts 为无环境守卫的内部实现，便于 jsdom 单测）。
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act, createElement } from 'react';
import React from 'react';
import { AnalyticsScripts } from '../google-analytics';

const mocks = vi.hoisted(() => ({ scripts: [] as Record<string, unknown>[] }));
vi.mock('next/script', () => ({
  default: (props: Record<string, unknown>) => {
    mocks.scripts.push(props);
    return React.createElement('span', { 'data-mock-script': props.id });
  },
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('GoogleAnalytics · 脚本失败静默降级（v3.23.36）', () => {
  beforeEach(() => {
    mocks.scripts.length = 0;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('加载失败触发 onError 后卸载脚本并跳过初始化', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(createElement(AnalyticsScripts, { measurementId: 'G-TEST123' })));

    expect(host.querySelector('[data-mock-script="ga4-src"]')).not.toBeNull();
    expect(host.querySelector('[data-mock-script="ga4-init"]')).not.toBeNull();
    const srcProps = mocks.scripts.find((p) => p.id === 'ga4-src');
    expect(String(srcProps?.src)).toContain('G-TEST123');
    expect(typeof srcProps?.onError).toBe('function');

    act(() => {
      (srcProps?.onError as (e: Error) => void)(new Error('503'));
    });
    expect(host.querySelector('[data-mock-script="ga4-src"]')).toBeNull();
    expect(host.querySelector('[data-mock-script="ga4-init"]')).toBeNull();

    act(() => root.unmount());
    host.remove();
  });
});

// src/components/__tests__/SettingsForm.formats.test.ts v3.23.36
// @vitest-environment jsdom
// 输出格式开关：空数组表示「全部显示」，首次点击必须先物化全集再移除当前项。
import { describe, it, expect, afterEach } from 'vitest';
import { createElement, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import SettingsForm from '../SettingsForm';
import { t, baseSettings } from '../../test-utils/rulesTestKit';
import { ALL_FORMATS } from '../../types/formats';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('SettingsForm · 输出格式开关', () => {
  it('默认全选时首次点击只关闭当前格式，其余 11 项仍保持可见', () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    let nextSettings = baseSettings;
    const setSettings = (updater: SetStateAction<typeof baseSettings>) => {
      nextSettings = typeof updater === 'function' ? updater(nextSettings) : updater;
    };

    act(() => {
      root.render(createElement(SettingsForm, {
        settings: baseSettings,
        setSettings,
        t,
        theme: 'light',
        toggleTheme: () => {},
        currentLang: 'zh-cn',
        supportedLanguages: [],
        switchLang: () => {},
      }));
    });

    const btn = container.querySelector('#settings-fmt-toggle-hosts') as HTMLButtonElement;
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    act(() => { btn.click(); });

    expect(nextSettings.visibleFormats).toEqual(ALL_FORMATS.filter((f) => f !== 'hosts'));
    act(() => { root.unmount(); });
  });

  it('语言与外观主题分组位于首屏可见区（先于输出规则类型分组，v3.23.35）', () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => {
      root.render(createElement(SettingsForm, {
        settings: baseSettings,
        setSettings: () => {},
        t,
        theme: 'light',
        toggleTheme: () => {},
        currentLang: 'zh-cn',
        supportedLanguages: [],
        switchLang: () => {},
      }));
    });

    const appearance = container.querySelector('#settings-group-appearance')!;
    const outtypes = container.querySelector('#settings-group-outtypes')!;
    const options = container.querySelector('#settings-group-options')!;
    expect(appearance.compareDocumentPosition(outtypes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(appearance.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector('#theme-seg-light')?.getAttribute('aria-pressed')).toBe('true');
    act(() => { root.unmount(); });
  });
});

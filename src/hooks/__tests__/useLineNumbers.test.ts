// src/hooks/__tests__/useLineNumbers.test.ts v3.23.43
// @vitest-environment jsdom
// 行号槽位生成契约（T-P2-01）：按文本行数输出连续行号；行数未变化时跳过重绘，
// 避免在超长文本中编辑时每次按键都重新生成数十万字符。
// v3.23.43：超过阈值改为虚拟窗口（只渲染可视区附近行），滚动同步改为平移子层。
import { describe, it, expect, beforeEach } from 'vitest';
import { generateLineNumbers, syncLineNumberScroll } from '../useLineNumbers';

let slot: HTMLDivElement;

beforeEach(() => {
  slot = document.createElement('div');
  document.body.appendChild(slot);
});

describe('generateLineNumbers', () => {
  it('按行数输出连续行号', () => {
    const ref = { current: slot };
    generateLineNumbers('a.example.com\nb.example.com\nc.example.com', ref);
    expect(slot.textContent).toBe('1\n2\n3');
  });

  it('空文本仍显示 1 行行号（与既有行为一致）', () => {
    const ref = { current: slot };
    generateLineNumbers('', ref);
    expect(slot.textContent).toBe('1');
  });

  it('结尾换行按行数计（a\\nb\\n → 3 行）', () => {
    const ref = { current: slot };
    generateLineNumbers('a\nb\n', ref);
    expect(slot.textContent).toBe('1\n2\n3');
  });

  it('行数未变化时跳过重绘（避免重复大字符串分配）', () => {
    const ref = { current: slot };
    generateLineNumbers('a\nb', ref);
    expect(slot.textContent).toBe('1\n2');

    // 模拟外部改写槽位后再次以相同行数渲染：应保持不变
    slot.textContent = 'sentinel';
    generateLineNumbers('c\nd', ref);
    expect(slot.textContent).toBe('sentinel');
  });

  it('行数变化时重新渲染', () => {
    const ref = { current: slot };
    generateLineNumbers('a\nb', ref);
    generateLineNumbers('a\nb\nc', ref);
    expect(slot.textContent).toBe('1\n2\n3');
  });

  it('ref 无挂载节点时不抛错', () => {
    const ref = { current: null };
    expect(() => generateLineNumbers('a\nb', ref)).not.toThrow();
  });

  it('超长文本只渲染可视区附近行号，不写入整块长文本', () => {
    Object.defineProperty(slot, 'clientHeight', { value: 240, configurable: true });
    const ref = { current: slot };
    const text = Array.from({ length: 1000 }, (_, i) => `d${i}.example.com`).join('\n');
    generateLineNumbers(text, ref);

    const layer = slot.querySelector('.line-numbers-window') as HTMLElement;
    expect(layer).not.toBeNull();
    const lines = (slot.textContent || '').split('\n');
    expect(lines.length).toBeLessThan(100);
    expect(lines[0]).toBe('1');
    expect(layer.style.transform).toBe('translateY(12px)');
  });

  it('虚拟行号随源滚动位置平移窗口（不依赖槽位自身 scrollTop）', () => {
    Object.defineProperty(slot, 'clientHeight', { value: 240, configurable: true });
    const ref = { current: slot };
    const text = Array.from({ length: 1000 }, (_, i) => `d${i}.example.com`).join('\n');
    generateLineNumbers(text, ref);

    // scrollTop=2400 → floor(2400/24)-12+1 = 89 起始行，偏移 12+(89-1)*24-2400 = -276
    syncLineNumberScroll(slot, 2400);
    const lines = (slot.textContent || '').split('\n');
    expect(lines[0]).toBe('89');
    const layer = slot.querySelector('.line-numbers-window') as HTMLElement;
    expect(layer.style.transform).toBe('translateY(-276px)');
    expect(slot.scrollTop).toBe(0);
  });

  it('从超长文本切回小文本时移除虚拟窗口并恢复整块行号', () => {
    const ref = { current: slot };
    generateLineNumbers(Array.from({ length: 1000 }, (_, i) => `d${i}.com`).join('\n'), ref);
    expect(slot.querySelector('.line-numbers-window')).not.toBeNull();

    generateLineNumbers('a.com\nb.com', ref);
    expect(slot.querySelector('.line-numbers-window')).toBeNull();
    expect(slot.textContent).toBe('1\n2');
  });

  it('小文本滚动同步仍写原生 scrollTop', () => {
    const ref = { current: slot };
    generateLineNumbers('a.com\nb.com', ref);
    syncLineNumberScroll(slot, 96);
    expect(slot.scrollTop).toBe(96);
  });
});

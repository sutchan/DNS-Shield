// src/hooks/__tests__/useUrlManager.validate.test.ts v3.23.36
// @vitest-environment jsdom
// URL 校验与增删契约（无效 URL 过滤、添加去重、排序与删除）。
// （原 useUrlManager.test.ts 按关注点拆分，本文件承接「URL 校验与增删」分组）
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { setup } from '../../test-utils/urlManagerTestKit';

const mocks = vi.hoisted(() => ({
  fetchWithCache: vi.fn<(url: string) => Promise<string | null>>(),
  fetchFromUrls: vi.fn<
    (urls: string[]) => Promise<{ content: string; failedUrls: { url: string; error: string }[] }>
  >()
}));

vi.mock('../../utils/cachedFetch', () => ({
  fetchWithCache: mocks.fetchWithCache
}));

vi.mock('../../browser/fileUtils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../browser/fileUtils')>();
  return { ...actual, fetchFromUrls: mocks.fetchFromUrls };
});

beforeEach(() => {
  mocks.fetchWithCache.mockReset();
  mocks.fetchFromUrls.mockReset();
  mocks.fetchWithCache.mockResolvedValue(null);
});

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

describe('useUrlManager · URL 校验与增删', () => {
  it('空输入时 addUrl 提示 urlEnter 且不添加', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrlInput('   ');
    });
    act(() => {
      result.current.addUrl();
    });

    expect(showToast).toHaveBeenCalledWith('urlEnter');
    expect(result.current.urls).toEqual([]);
    unmount();
  });

  it('非法协议时提示 invalidUrl 且不添加', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrlInput('ftp://example.com/list.txt');
    });
    act(() => {
      result.current.addUrl();
    });

    expect(showToast).toHaveBeenCalledWith('invalidUrl');
    expect(result.current.urls).toEqual([]);
    unmount();
  });

  it('白名单内的合法 URL 去除首尾空格后入列，并清空输入框', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrlInput('  https://raw.githubusercontent.com/a.txt  ');
    });
    act(() => {
      result.current.addUrl();
    });

    expect(result.current.urls).toEqual(['https://raw.githubusercontent.com/a.txt']);
    expect(result.current.urlInput).toBe('');
    expect(showToast).toHaveBeenCalledWith('urlAdded');
    unmount();
  });

  it('非白名单 host 即使协议合法也提示 urlHostNotAllowed 且不入列（T-AUD-M02 / v3.23.35）', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrlInput('https://evil.example.com/list.txt');
    });
    act(() => {
      result.current.addUrl();
    });

    expect(showToast).toHaveBeenCalledWith('urlHostNotAllowed');
    expect(result.current.urlErrorCode).toBe('urlHostNotAllowed');
    expect(result.current.urls).toEqual([]);
    unmount();
  });

  it('非法格式与空输入分别设置 invalidUrl / urlEnter 错误码，clearUrlError 重置', () => {
    const { result, unmount } = setup();
    act(() => { result.current.setUrlInput('not-a-url'); });
    act(() => { result.current.addUrl(); });
    expect(result.current.urlErrorCode).toBe('invalidUrl');

    act(() => { result.current.setUrlInput('   '); });
    act(() => { result.current.addUrl(); });
    expect(result.current.urlErrorCode).toBe('urlEnter');

    act(() => { result.current.clearUrlError(); });
    expect(result.current.urlErrorCode).toBeNull();
    unmount();
  });

  it('白名单内 URL 校验通过后清空历史错误码', () => {
    const { result, unmount } = setup();
    act(() => { result.current.setUrlInput('https://evil.example.com/list.txt'); });
    act(() => { result.current.addUrl(); });
    expect(result.current.urlErrorCode).toBe('urlHostNotAllowed');

    act(() => { result.current.setUrlInput('https://raw.githubusercontent.com/ok.txt'); });
    act(() => { result.current.addUrl(); });
    expect(result.current.urlErrorCode).toBeNull();
    expect(result.current.urls).toEqual(['https://raw.githubusercontent.com/ok.txt']);
    unmount();
  });

  it('同源相对路径（默认内置 /domains.txt）可入列，协议相对 //host 仍被拒绝', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrlInput('/domains.txt');
    });
    act(() => {
      result.current.addUrl();
    });
    expect(result.current.urls).toEqual(['/domains.txt']);

    act(() => {
      result.current.setUrlInput('//evil.example.com/list.txt');
    });
    act(() => {
      result.current.addUrl();
    });
    expect(showToast).toHaveBeenCalledWith('invalidUrl');
    expect(result.current.urls).toEqual(['/domains.txt']);
    unmount();
  });

  it('sortUrls 按字典序排序并提示 urlsSorted', () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrls(['https://c.example.com', 'https://a.example.com', 'https://b.example.com']);
    });
    act(() => {
      result.current.sortUrls();
    });

    expect(result.current.urls).toEqual([
      'https://a.example.com',
      'https://b.example.com',
      'https://c.example.com'
    ]);
    expect(showToast).toHaveBeenCalledWith('urlsSorted');
    unmount();
  });

  it('全部 URL 语法合法但 host 不在白名单时提示 urlHostNotAllowed（v3.23.35）', async () => {
    const { result, showToast, unmount } = setup();
    act(() => {
      result.current.setUrls(['https://evil.example.com/a.txt', 'https://other.example.org/b.txt']);
    });
    await act(async () => {
      await result.current.fetchAllUrls();
    });

    expect(mocks.fetchFromUrls).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('urlHostNotAllowed');
    expect(result.current.urlErrorCode).toBe('urlHostNotAllowed');
    unmount();
  });

  it('批量抓取成功后清空历史错误码（v3.23.35）', async () => {
    mocks.fetchFromUrls.mockResolvedValue({ content: 'a.example.com\n', failedUrls: [] });
    const { result, unmount } = setup();
    act(() => {
      result.current.setUrls(['https://evil.example.com/a.txt']);
    });
    await act(async () => { await result.current.fetchAllUrls(); });
    expect(result.current.urlErrorCode).toBe('urlHostNotAllowed');

    act(() => {
      result.current.setUrls(['https://raw.githubusercontent.com/ok.txt']);
    });
    await act(async () => { await result.current.fetchAllUrls(); });
    expect(result.current.urlErrorCode).toBeNull();
    unmount();
  });
});

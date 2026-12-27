// src/utils/prepareRuleData.ts v3.23.43
// 规则生成公共变换（自 rulesGenerator.ts 拆出，v3.23.43）：去通配 + 去重 + 白名单剔除。
// generateRules（导出头部计数）、computeEffectiveStats（UI 统计面板）与
// formatGenerators.single / OutputPanel.derived 共用，确保口径永不漂移（T-P2-07）。
// 口径约定：blockedDomains = 实际拦截域名（黑名单剔除白名单）+ 自定义 DNS；
// 统计面板的「有效规则数」另含白名单豁免，属不同指标，不得与前者混用。
import { CustomDnsEntry, Settings } from '../types';
import { buildDomainSet, isCoveredByWhitelist } from './domainMatch';

// 单槽结果缓存（v3.23.43）：同一次渲染中 useVisibleFormats / generateSingleFormat /
// computeEffectiveStats 会以同一组数组与 settings 引用各调用一次；20 万行清单下每次
// 去重排序 + 白名单剔除耗时约百毫秒，缓存后只计算一次（返回值供只读消费，禁止调用方原地修改）。
let lastPreparedInputs: {
  domains: string[];
  whitelist: string[];
  customDns: CustomDnsEntry[];
  settings: Settings;
} | null = null;
let lastPreparedResult: {
  filteredWhitelist: string[];
  blockedDomains: string[];
  customDns: CustomDnsEntry[];
} | null = null;

export const prepareRuleData = (
  domains: string[],
  whitelist: string[],
  customDns: CustomDnsEntry[],
  settings: Settings
): { filteredWhitelist: string[]; blockedDomains: string[]; customDns: CustomDnsEntry[] } => {
  if (
    lastPreparedInputs &&
    lastPreparedResult &&
    lastPreparedInputs.domains === domains &&
    lastPreparedInputs.whitelist === whitelist &&
    lastPreparedInputs.customDns === customDns &&
    lastPreparedInputs.settings === settings
  ) {
    return lastPreparedResult;
  }
  const { dedupDomains, removeWildcard } = settings;

  let filteredDomains = [...domains];
  if (removeWildcard) {
    filteredDomains = filteredDomains.map((d) => d.replace(/^\*\./, ''));
  }
  if (dedupDomains) {
    filteredDomains = [...new Set(filteredDomains)].sort();
  }

  let filteredWhitelist = [...whitelist];
  if (removeWildcard) {
    filteredWhitelist = filteredWhitelist.map((d) => d.replace(/^\*\./, ''));
  }
  if (dedupDomains) {
    filteredWhitelist = [...new Set(filteredWhitelist)].sort();
  }

  // 黑名单生成时必须剔除白名单域名：dnsmasq 的 address=/domain/IP 黑洞规则
  // 无法被后续 server=/domain/ 可靠覆盖，hosts 也无白名单语义，因此直接从拦截
  // 列表中排除白名单域名，使白名单在 dnsmasq/hosts 格式下真正生效（而非仅注释）。
  // v3.23.0：与 ruleMatcher 统一为「全等 + 子域继承」语义——白名单 example.com 同样
  // 豁免 api.example.com，否则测试器判定已豁免、导出产物仍会拦截该子域。
  // v3.23.30：白名单同时优先于自定义 DNS，否则测试器判「白名单豁免」而导出仍下发
  // address=/domain/IP 改道规则，两侧口径漂移。
  const whitelistSet = buildDomainSet(filteredWhitelist);
  const blockedDomains = filteredDomains.filter((domain) => !isCoveredByWhitelist(domain, whitelistSet));
  const filteredCustomDns = customDns.filter((item) => !isCoveredByWhitelist(item.domain, whitelistSet));

  const result = { filteredWhitelist, blockedDomains, customDns: filteredCustomDns };
  lastPreparedInputs = { domains, whitelist, customDns, settings };
  lastPreparedResult = result;
  return result;
};

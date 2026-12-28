-- openwrt-package/luasrc/controller/dnsshield.lua v3.23.49
-- DNS Shield 规则订阅控制器：在 OpenWrt 后台拉取并落地过滤规则。
-- 规则写入 /etc/dnsshield/rules.conf（hosts 格式），供 dnsmasq / AdGuardHome 引用。

local fs = require "nixio.fs"
local uhttp = require "luci.http"

local RULES_DIR = "/etc/dnsshield"
local RULES_FILE = RULES_DIR .. "/rules.conf"
local TMP_FILE = RULES_DIR .. "/.download"
-- 与 Web 端 domainFetch 的 10MB 上限保持一致，防止超大响应撑爆闪存
local MAX_BYTES = 10 * 1024 * 1024
local MAX_URL_LEN = 2048

module("luci.controller.dnsshield", package.seeall)

local function ensure_dir()
  if not fs.access(RULES_DIR) then
    fs.mkdirr(RULES_DIR)
  end
end

local function rules_size()
  if not fs.access(RULES_FILE) then return 0 end
  return fs.stat(RULES_FILE, "size") or 0
end

-- URL 只放行 RFC 3986 字符集，显式排除单引号、双引号、反引号、$、反斜杠与空白，
-- 杜绝 shell 元字符注入（download 会把 URL 拼进单引号包裹的 shell 命令）
local function valid_url(url)
  if type(url) ~= "string" or #url == 0 or #url > MAX_URL_LEN then return false end
  if url:find("'", 1, true) then return false end
  return url:match("^https?://[%w%-%._~:/?#%[%]@!&;=%%+,]+$") ~= nil
end

-- 校验下载内容至少包含一条合法 hosts 规则行（0.0.0.0 / 127.0.0.1 / :: + 域名），
-- 避免任意响应覆盖规则文件
local function valid_rules_file(path)
  local fh = io.open(path, "rb")
  if not fh then return false end
  local head = fh:read(65536) or ""
  fh:close()
  for line in head:gmatch("[^\r\n]+") do
    if line:match("^%s*0%.0%.0%.0%s+[%w%._%-]+")
      or line:match("^%s*127%.0%.0%.1%s+[%w%._%-]+")
      or line:match("^%s*::%s+[%w%._%-]+") then
      return true
    end
  end
  return false
end

local function download(url)
  local tmp = TMP_FILE
  fs.remove(tmp)
  -- valid_url 已保证 URL 不含单引号/反斜杠/空白，单引号包裹后无法跳出命令参数
  local cmd = ("uclient-fetch -q -O '%s' --timeout=20 '%s' 2>/dev/null"):format(tmp, url)
  if os.execute(cmd) ~= 0 or not fs.access(tmp) then
    fs.remove(tmp)
    return nil, "fetch failed", 502
  end
  local size = fs.stat(tmp, "size") or 0
  if size <= 0 or size > MAX_BYTES then
    fs.remove(tmp)
    return nil, "unexpected rule file size", 502
  end
  if not valid_rules_file(tmp) then
    fs.remove(tmp)
    return nil, "not a hosts rule file", 422
  end
  return tmp
end

-- 同源校验：浏览器 POST 必带 Origin（或 Referer），其主机须与当前请求 Host 一致，
-- 阻断跨站表单 CSRF；二者皆缺失时拒绝，避免无来源的凭证请求改动规则
local function is_same_origin()
  local host = os.getenv("HTTP_HOST")
  if not host or host == "" then return false end
  host = host:lower()
  local source = os.getenv("HTTP_ORIGIN")
  if not source or source == "" then
    source = os.getenv("HTTP_REFERER")
  end
  if not source or source == "" then return false end
  local authority = source:match("^https?://([^/]+)")
  return authority ~= nil and authority:lower() == host
end

local function reload_dns()
  -- 重载 dnsmasq 使新规则生效；不存在时静默忽略
  os.execute("/etc/init.d/dnsmasq reload >/dev/null 2>&1")
end

function index()
  local page = entry({ "admin", "system", "dnsshield" }, alias("admin", "system", "dnsshield"),
                      "DNS Shield", 60)
  page.dependent = true

  local action = uhttp.formvalue("action")
  if action == "refresh" then
    -- 状态变更仅接受同源 POST，GET 刷新或跨站来源一律拒绝（405）
    if (os.getenv("REQUEST_METHOD") or "") ~= "POST" or not is_same_origin() then
      uhttp.status(405, "Content-Type: text/plain")
      uhttp.header("Allow", "POST")
      uhttp.write("method not allowed")
      return
    end
    local url = uhttp.formvalue("url")
    if not valid_url(url) then
      uhttp.status(400, "Content-Type: text/plain")
      uhttp.write("invalid url")
      return
    end
    ensure_dir()
    local tmp, err, code = download(url)
    if not tmp then
      uhttp.status(code or 502, "Content-Type: text/plain")
      uhttp.write(err)
      return
    end
    if not fs.rename(tmp, RULES_FILE) then
      fs.remove(tmp)
      uhttp.status(500, "Content-Type: text/plain")
      uhttp.write("write failed")
      return
    end
    reload_dns()
  end

  uhttp.prepare_content("application/json")
  uhttp.write(require "cjson".encode({
    rules_file = RULES_FILE,
    bytes = rules_size()
  }))
end

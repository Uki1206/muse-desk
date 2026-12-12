# MuseDesk Changelog

## v1.5.5
### 中文
- 新增完整 **中英双语界面与国际化 (i18n)** 支持（响应 GitHub Issue #2）：
  - **设置 → 外观与语言** 新增语言切换器：`跟随系统 (Auto)` / `简体中文` / `English`，默认根据操作系统区域 (`app.getLocale()`) 自动匹配，切换后即时生效
  - 全量覆盖渲染层界面（侧边栏、标题栏、分屏栏、命令面板、互动剧场、日程看板、技能与 MCP 共享中心、账号/设置弹窗、锁定屏、下载栏、页内查找等）
  - 同步本地化 Electron 主进程菜单、托盘菜单、右键菜单、环境备份/恢复弹窗、桌面通知与更新错误提示，以及「技能 & MCP 共享中心 / 双 Muse 互动剧场」内置提示词模板

### English
- Added full **bilingual Chinese / English UI & i18n support** (resolves GitHub Issue #2):
  - **Settings → Appearance & Language** adds a live language switcher (`Auto (System)` / `简体中文` / `English`), auto-detecting OS locale (`app.getLocale()`) on launch and applying immediately
  - Localized the entire renderer UI (sidebar, title bar, split bar, command palette, Dual-Muse Theater, Scheduled Tasks, Skills & MCP Hub, modals, lock screen, download bar, and find bar)
  - Localized Electron main-process application/tray/context menus, backup/restore dialogs, notifications, updater messages, and built-in prompts for Skills & MCP Hub and Dual-Muse Theater

## v1.5.4
- 彻底修复自定义网址账号（Gemini / AI Studio 等）Google OAuth 登录被拦截问题：新增智能浏览器标识 (`User-Agent` / `Sec-CH-UA` 请求头伪装) 与账号级 UA 切换（智能兼容 / 标准 Chrome / Firefox / 自定义 UA）
- 大幅优化多账号运行流畅度与打字/滚动卡顿：资料抓取消除全页面 DOM 遍历卡顿并改为仅按需温和轮询（45s），隐藏页面严格开启后台降频，内存采集降频并防抖，新增「最多同时保持活跃账号数」LRU 自动休眠（默认 3 个）
- 增强头像与名称自动同步：优化 `muse.ai` 顶部头像名称胶囊识别（Layout 0），并为非 Muse 自定义 AI 站点（豆包、DeepSeek、Kimi、Gemini 等）自动同步网页图标与品牌名称

## v1.5.3
- 修复本地 / stdio 类型的 VM 内置 MCP（如 `chrome-devtools-mcp`、`codebase-memory-mcp`、`lightpanda` 等无远程 URL 的工具）无法单项或一键批量同步的问题
- 新增 **macOS 原生支持（Apple Silicon `arm64` & Intel `x64`）**：提供 `.dmg` 安装镜像与 `.zip` 便携压缩包，自动通过 GitHub Actions 双平台构建发布
- 适配 macOS 原生界面与交互：`hiddenInset` 红绿灯标题栏、毛玻璃半透明材质 (`Vibrancy`)、原生应用/编辑/窗口菜单（支持 `⌘C/⌘V`、`⌘K/⌘M/⌘1~9` 快捷键与 Dock 点击唤起）
- `.zip` 完整环境备份与恢复全面支持 macOS（基于系统 `zip` / `unzip`），并升级至 `1024×1024` 高清 Retina 应用图标

## v1.5.2
- 「技能 & MCP 共享中心」新增「一键全量导入」按钮，可将筛选出的全部未安装 Skill 与 MCP 一次性合并发送给指定 Muse 账号，不再需要逐条点击同步

## v1.5.1
- 新增英文版仓库说明文档（`README.en.md`）及中/英文切换入口
- 新增 `CHANGELOG.md` 并在 GitHub Actions 发版时自动提取版本更新说明同步至 GitHub Releases
- 增强应用内检查更新弹窗（设置 → 软件更新）：检查后直观展示对应版本的更新内容卡片，并支持查看发布页链接
- English documentation (`README.en.md`), structured release notes in GitHub Releases, and detailed in-app changelog display after checking for updates

## v1.5.0
- 按 `muse.ai` 真实页面结构重写「双 Muse 互动剧场」，采用精准选择器与原生真点击，解决「开启旁聊」无反应与抓取回复失败问题
- 新增「技能 & MCP 共享中心」：盘点并收录各账号自定义 Skill（`SKILL.md`）与远程 MCP Connector，一键同步到其他 Muse 账号
- 开启应用内更新静默安装（从本版本升级至后续版本起不再弹出 NSIS 安装向导）

## v1.4.1
- 优化互动剧场窄屏提取与一键直传体验

## v1.4.0
- 新增「双 Muse 互动剧场」（支持原生旁聊、防记忆污染声明、单步转发与 2/3/5 轮自动接龙）
- 新增「桌面迷你伴侣小窗 (`Ctrl+M`)」置顶窄窗模式
- 新增「随 Muse 头像自动适配配色」与「多号预定任务聚合看板」

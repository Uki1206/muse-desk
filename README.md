**中文** | [English](./README.en.md)

# MuseDesk

专为 **Muse AI** 打造的 **Warm Folio** 暖纸书卷质感桌面端多账号工作台，支持同时登录多个账号、后台静默预热秒切、Muse 形象与名称自动同步以及双屏并排对比。

## 下载安装

前往 [GitHub Releases](https://github.com/Uki1206/muse-desk/releases/latest) 直接下载最新版本：

- **安装版**：`MuseDesk-Setup-x.x.x.exe`（标准 Windows 安装向导，支持自定义安装路径与桌面快捷方式）
- **便携版**：`MuseDesk-Portable-x.x.x.exe`（免安装，双击即可运行）

## 核心特性

- **彻底防串号**：每个账号拥有独立的 `persist:muse-acct-<id>` Session 分区，Cookie、LocalStorage 与缓存完全隔离；第三方 OAuth 登录弹窗自动继承当前账号分区。
- **多开保活与秒切**：基于 Electron `WebContentsView`，切换账号仅切换视图显隐，保持页面状态不刷新。
- **双账号左右分屏**：一键开启双屏并排，支持拖拽分割条实时调整比例（25%–75%）。
- **Warm Folio 暖纸质感界面**：暖纸画布、奶油浮起页面卡片、森林绿墨水强调色、书签丝带角标与 Windows 11 云母材质 (Mica)，提供浅色纸感与深色浓缩双模式。
- **后台静默预热秒切**：主账号就绪后自动在后台无降频预载其余账号，消除首次切号白屏等待。
- **Muse 形象与名称自动同步**：新账号默认以 `Muse 1` / `Muse 2` 与定制 Muse 形象展示，登录进入页面后自动抓取你在账号内设置的形象头像与名字（支持自定义上传或手动恢复同步）。
- **随头像自动适配配色**：自动提取当前 Muse 形象头像的主色调，按可读性对比度校准后平滑切换软件强调色（可在设置中关闭）。
- **双 Muse 互动剧场**：分屏模式下开启「互动剧场」，一键切入 Muse 原生「旁聊」并自动附带防记忆污染声明，支持单步转述与 2/3/5 轮自动接龙。
- **桌面迷你伴侣小窗 (`Ctrl+M`)**：一键折叠为 `420×680` 置顶伴侣小窗并隐藏侧边栏，顶部极简头像胶囊一键切换 Muse 账号。
- **多号预定任务聚合看板**：汇总各个 Muse 账号右侧面板中的「预定任务」，在标题栏「日程」一目了然查看所有待办日程。
- **技能 & MCP 共享中心**：支持盘点并收录各账号的自定义 Skill（`SKILL.md`）与远程 MCP Connector，跨账号一键同步复用。
- **实用效率工具**：
  - `Ctrl+1~9` 直达对应账号、`Ctrl+Tab` 轮换账号
  - `Ctrl+T` 账号内多子标签页、`Ctrl+W` 关闭子标签页
  - `Ctrl+K` 快速命令面板、`Ctrl+F` 页内查找、`Ctrl+\` 切换分屏、`Ctrl+M` 迷你小窗
  - `Ctrl+R` 刷新、`Ctrl+= / - / 0` 独立缩放、`Alt+Shift+M` 全局唤出/隐藏
  - Windows 11 云母材质 (Mica)、真毛玻璃弹窗过渡、网页右键菜单、窗口置顶、独立副屏弹出窗口
  - 单账号实时内存监控、掉登录检测提醒、额度冷却倒计时桌面通知、代理测速与出口检测
  - 定时自动休眠 / 一键休眠后台账号（支持置顶防休眠）、应用隐私锁 (PIN)、完整环境 `.zip` 备份迁移与静默在线自动更新

## 本地开发与手动打包

```bash
# 安装依赖
npm install

# 类型检查与构建
npm run typecheck
npm run build

# 启动桌面应用
npm start

# 打包 Windows 安装程序与便携版（输出到 release/ 目录）
npm run dist
```

## 自动发布新版本

项目已配置 GitHub Actions（`.github/workflows/release.yml`）。只需更新 `package.json` 中的版本号并推送 `v*` 标签，GitHub 云端将自动编译并发布 `.exe` 安装包到 Releases：

```bash
git add .
git commit -m "chore: release v1.0.1"
git tag v1.0.1
git push origin main --tags
```

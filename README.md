# EPlayerX API 服务

[English](./README.en.md) | **简体中文**

一个基于 [Hono](https://hono.dev/) 框架构建的媒体内容 API 服务，提供 TMDB API 代理和豆瓣热门内容爬取功能。

开启「大陆优化」的客户端可通过 [动态线路配置](./docs/mainland-routes.md) 为 API 和海报共用一次 IP 测速。

## 🚀 部署

### Docker 部署（推荐）

```bash
docker run -d \
  --name eplayerx-homepage \
  -p 3000:3000 \
  --env-file .env \
  --restart unless-stopped \
  snowleee/eplayerx-homepage:latest
```

或使用 Docker Compose，创建 `docker-compose.yml`：

```yaml
services:
  app:
    image: snowleee/eplayerx-homepage:latest
    ports:
      - "3000:3000"
    env_file:
      - .env
    restart: unless-stopped
```

```bash
docker compose up -d
```

### Vercel 部署

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fliixing%2Feplayerx-homepage&env=TMDB_API_TOKEN&envDescription=TMDB%20API%20Token%20is%20required.%20Get%20it%20from%20https%3A%2F%2Fwww.themoviedb.org%2Fsettings%2Fapi&project-name=eplayerx-api&repository-name=eplayerx-api)

### Cloudflare Workers 部署

```bash
npm run deploy:cf
```

## tvOS 内置字幕翻译（DeepSeek / OpenAI）

`POST https://api.eplayerx.com/subtitles/deepseek/v1/chat/completions` 接收 EPlayerX / KSPlayer 的单句或批量字幕翻译请求。
tvOS 默认选择「内置」，不需要用户填写地址或 Key；选择「DeepSeek」仍可填写自己的 Key 直连官方接口。
翻译开关由用户控制，已有自定义服务配置保留。内置服务按服务端配置将字幕发送给 DeepSeek 或 OpenAI；客户端自行选择的「DeepSeek」「OpenAI」则仍直连各自官方接口。

Cloudflare Workers 上配置服务端密钥后部署（不把 Key 写入代码或客户端）：

```bash
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put OPENAI_API_KEY
npm run deploy:cf
```

同一个旧接口兼容两个上游，客户端地址、`model: "deepseek-flash"`、单句/批量请求和响应格式不变。Worker 环境变量 `SUBTITLE_TRANSLATION_PROVIDER` 选择 `deepseek`（未配置时默认）或 `openai`。在 Cloudflare Worker 的 Variables and Secrets 中修改并部署该变量即可切换，后续 `npm run deploy:cf` 的 `--keep-vars` 会保留它。该变量不写入 `wrangler.toml` 的 `[vars]`，避免覆盖线上选择。
DeepSeek 固定使用 `deepseek-flash`；OpenAI 固定使用 [`gpt-6-luna`](https://developers.openai.com/api/docs/models/gpt-6-luna)，设置 `reasoning_effort: "none"` 以减少翻译延迟，`store: false`。只要求所选上游的 Key；配置错误或缺少该 Key 时返回 503，不自动切到另一家。

接口需要 `wrangler.toml` 中的 `SUBTITLE_RATE_LIMITER` 绑定；Key 或绑定缺失时返回 503，不调用上游。
每个 IP 每分钟最多 60 次（Cloudflare 按节点近似计数，同一出口共享额度，并非全局费用上限）。
请求最多 64 KiB / 30 行字幕；两个上游均非流式、关闭思考、最多 4096 输出 token，18 秒超时，不自动重试，共用同一 IP 限流额度。
客户端指令和工具参数不会直接透传；错误响应隐藏上游详情，字幕和密钥不写入应用日志或缓存。
新客户端的批量请求可携带 `names` 人物译名表（最多 32 对，每个原名/译名最多 80 个 UTF-16 单元），同一次响应返回译文及本批明确出现的人名，无须额外翻译请求。客户端仅在当前字幕轨的内存中保留最多 64 对译名，跳转保留，换影片、字幕轨、语言或服务时清空；服务端不保存这份记忆。旧客户端的数组响应格式保持兼容。
该接口依赖 Workers 的限流绑定，普通 Bun/Docker 入口不启用此功能。

验证：`node --import tsx --test src/subtitles/deepseek.test.ts` 和 `npm run test:ts`。

## 媒体库 AI 识别兜底

`POST /media/recognize` 和 `POST /media/recognize/android` 用于常规刮削后仍未识别或待确认的作品。两者默认使用 `DEEPSEEK_API_KEY` 调用 `deepseek-flash`，关闭思考模式，服务端校验 JSON 输出。要切回 OpenAI，在 Worker 远端将 `MEDIA_RECOGNITION_PROVIDER` 设为 `openai` 并部署，即可使用 `OPENAI_API_KEY` 和 `gpt-6-luna`。设为 `deepseek` 或移除该变量即可恢复默认。配置无效或缺少所选密钥返回 503，调用失败不自动换服务。字幕翻译单独配置。

Android 接口无需购买，与 Pro 接口共享 IP 限额。`/media/recognize` 仅对拥有当前平台 Pro 或全平台 Pro 权益的用户开放。客户端从 RevenueCat 的真实权益快照取得当前用户 ID，通过 `Authorization: Bearer <App User ID>` 自动发送；服务端使用固定项目的 `REVENUECAT_API_KEY` 独立核验有效权益（含终身及宽限期），最多缓存 60 秒且不超过权益到期时间。无身份返回 401，无有效 Pro 返回 403，核验失败不调用 AI。Debug 默认解锁不能绕过这一限制；用户 ID 作为此接口的持有者凭证使用，不写入应用日志。Worker 需额外配置 `REVENUECAT_API_KEY` Secret（现有项目的 RevenueCat 公共 SDK Key 即可，不接收客户端传入的 Key）。

输入包含 `filename`、最多三级 `folders` 目录名、解析后的 `title`、可选 `year`、`type`（`movie` / `tv`）、`language` 和 `reason`（`unmatched` / `confirmation`）。只传名称，不传源地址、视频内容或网盘凭证。模型综合缩写、别名、目录、地区、年份、简介和候选热度选择最可能的作品；同名且缺少版本线索时优先识别最常见版本。返回的 ID 必须来自 TMDB 查询结果，保存的标题、简介、海报等也来自 TMDB。完全没有线索时返回 `{"match":null}`；故障保留原有状态。

客户端仅在媒体库扫描时启用兜底，已匹配、明确 ID、完整 NFO、手动绑定及播放入口不调用 AI。同作品合并请求并缓存五分钟，AI 并发最多 2；季集号保留原解析结果。Worker 需配置 `MEDIA_RECOGNITION_RATE_LIMITER`（30 次/分钟/IP，Cloudflare 节点近似计数，并非全局费用上限），单次最多 8 KiB，整体 25 秒超时。模型请求不重试；调用模型前的 429 / 503 由客户端现有扫描队列限次重试，并遵守 Retry-After；401 / 403 会停止本轮后续 AI 请求。明确地区/年份下的唯一匹配和有明显支持度优势的电影目录条目可直接确定，不调用模型。已确定作品后，补充详情失败时保留搜索结果中的身份和元数据，并记录其实际语言。

缩写或 `movie` / `video` 等通用文件名优先参考明确父目录；地区版本线索优先于热度。AI 兜底允许首映与广泛上映相差一年的情况，常规精确匹配规则不因此放宽。切换前 56 条合成样本的测试结果保存在[评估记录](./artifacts/media-recognition-multi-2026-11-14.json)。

验证：`node --import tsx --test src/media-recognition.test.ts src/media-pro-access.test.ts`。

## 🔑 获取 TMDB API Token

1. 访问 [TMDB 官网](https://www.themoviedb.org/) 并注册账号
2. 进入 [API 设置页面](https://www.themoviedb.org/settings/api)
3. 申请 API Key（选择 Developer 类型即可）
4. 获取 **API Read Access Token** (以 `eyJ` 开头的长字符串)
5. 在 Vercel 部署时填入此 Token

## ✨ 功能特性

- 🎬 **TMDB API 代理** - 电影、电视剧搜索、详情、图片、演职人员等
- ⭐ **多源评分** - 按 TMDB / IMDb id 查询 IMDb、烂番茄、Metacritic 等（MDBList）
- 🔥 **豆瓣热门内容** - 爬取豆瓣热门电影、电视剧、动画、综艺节目
- 📡 **发现功能** - 按语言、平台发现电视剧内容
- 🖼️ **图片代理** - TMDB 图片代理服务，支持缓存
- ☁️ **云存储** - 使用 Cloudflare R2 存储爬取数据

## 🛠️ 本地开发

```bash
# 安装依赖
bun install

# 启动开发服务器（热重载）
bun run dev

# 或使用 Cloudflare Workers 本地模拟
bun run dev:cf
```

## ⚙️ 环境变量

| 变量名                  | 必需 | 说明                                            |
| ----------------------- | ---- | ----------------------------------------------- |
| `TMDB_API_TOKEN`        | ✅   | TMDB API 读取令牌                               |
| `TVDB_API_KEY`          | ❌   | TheTVDB v4 项目 Key，用于 `/tvdb` 季/集代理   |
| `MDBLIST_API_KEY`       | ❌   | MDBList API key，多个用逗号分隔会轮询        |
| `R2_ACCESS_KEY_ID`      | ❌   | Cloudflare R2 访问密钥                          |
| `R2_SECRET_ACCESS_KEY`  | ❌   | Cloudflare R2 秘密密钥                          |
| `R2_BUCKET_NAME`        | ❌   | R2 存储桶名称                                   |
| `R2_ACCOUNT_ID`         | ❌   | Cloudflare 账户 ID                              |
| `R2_CUSTOM_DOMAIN`      | ❌   | R2 自定义域名                                   |
| `BLOCKS_ADMIN_PASSWORD` | ❌   | EplayerX Blocks 审核后台密码（`/admin`）        |

### 播放标记后台登录

在 Cloudflare Access 中为 `api.eplayerx.com/admin/episode-timings` 及其子路径创建同一个自托管应用，登录方式选 One-time PIN，Allow 策略的 Include 选该登录方式。Access 验证邮箱，Worker 再验证该应用的签名和成员权限。配置 Worker 的 `TIMING_ACCESS_ISSUER`（Zero Trust 团队 URL）、`TIMING_ACCESS_AUDIENCE`（应用的 AUD）和 `TIMING_OWNER_EMAIL`（所有者邮箱），并在部署前应用 D1 迁移 `0017_playback_timing_members.sql`。

所有者登录后可在「成员管理」输入编辑者邮箱，再复制登录链接给对方。所有者和受邀编辑者都可以修改单集、整季和整剧的片头、片尾和广告设置。单集设置优先于整季，整季优先于整剧。启用整季标记前需应用 D1 迁移 `0018_playback_timing_seasons.sql`。

社区上报的片尾起点必须位于视频后半段，且距视频结束不超过 10 分钟。此限制同时适用于单点和区间标记。`POST /episode-timings` 拒绝不符合条件的上报，`GET /episode-timings` 忽略不符合条件的历史片尾，保留同一版本的片头。后台手动设置的片尾不受此限制。

## 🧩 EplayerX Blocks（社区自定义首页）

远程 `/crawler/crawl/*` 与 `/crawler/cron/*` 入口需要 `Authorization: Bearer <BLOCKS_ADMIN_PASSWORD>`。
GitHub Actions 直接运行本地爬虫脚本，不受影响；Worker 内部定时任务会携带管理员凭证。
Workers 的 `/ratings` 缓存未命中查询使用 `RATINGS_RATE_LIMITER`，每 IP 每分钟最多 60 次；绑定缺失时拒绝付费查询。
评分缓存按影片类型和有效 ID 统一，无关参数不会增加上游查询。限流按 Cloudflare 节点近似计数，不是全局费用上限。

社区投稿门户与审核后台。用户填一个任意数据源提交投稿；管理员在本地跑发布脚本抓取并上传 R2，再到审核后台填入 blockId（参数可编辑）发布到社区库供客户端拉取。

- `/blocks` 社区库（首页）　`/blocks/submit` 投稿页　`/admin` 审核后台（密码进入，普通用户无入口）
- 数据落在 Cloudflare D1（投稿/社区库）+ R2（快照），以 **Cloudflare Workers 部署为准**

审核发布流程（管理员本地操作）：

```bash
# 1) 复制脚本模板到对应“刷新频率”目录（daily/weekly/monthly/manual，由管理员决定），
#    按投稿数据源实现 fetchItems（参考 src/crawler/douban-scraper.ts）
cp scripts/blocks/manual/_template.ts scripts/blocks/weekly/<name>.ts
# 2) 本地运行：标题 -> TMDB 搜索+图片丰富 -> 上传 R2 -> 自动上报 D1（block_snapshots 表）
#    脚本里只写 submissionId（审核卡片上可复制），投稿者的 TMDB token 运行时从
#    worker 取（GET /admin/api/token/:id），不会出现在仓库里；
#    .env 需要 R2 凭证 + BLOCKS_ADMIN_PASSWORD
bun run scripts/blocks/weekly/<name>.ts
# 3) 打开 /admin，编辑投稿参数并填入 blockId，点“校验并通过”（blockId 必须唯一，纯查库不再请求 R2）
```

数据刷新（`.github/workflows/blocks.yml`）按目录分组调度，移动脚本即可改频率：

| 目录                      | 调度                       |
| ------------------------- | -------------------------- |
| `scripts/blocks/daily/`   | 每天 04:00（UTC+8）        |
| `scripts/blocks/weekly/`  | 每周日 05:00（UTC+8）      |
| `scripts/blocks/monthly/` | 每月 1 号 06:00（UTC+8）   |
| `scripts/blocks/manual/`  | 仅手动 dispatch / 本地运行 |

手动 dispatch 可填分组名或单个脚本路径（如 `weekly/bahamut-quarterly.ts`）。
脚本与 block 的对应关系记录在 `block_snapshots.script_path`。

首次启用需创建 D1 并执行迁移：

```bash
# 1) 创建数据库，把返回的 database_id 填入 wrangler.toml
wrangler d1 create eplayerx-blocks
# 2) 应用表结构（migrations/0001_blocks.sql）
wrangler d1 migrations apply eplayerx-blocks --remote
# 3) 设置审核密码
wrangler secret put BLOCKS_ADMIN_PASSWORD
```

## 📄 许可证

MIT License

首页 TMDB 热门电影和电视剧的前 20 项评分由 Cloudflare Cron 每日 UTC 06:17 更新（需要 `MDBLIST_API_KEY` 和 R2 凭证），每天约 40 次 MDBList 查询。已有评分也会刷新，查询失败保留旧值；服务每小时重载评分缓存。静态社区榜单仍使用手动补全脚本。

### 独立语言偏好

`/home/config`、`/home/config/v2` 和媒体列表接口支持可选的 `metadataLanguage`、`posterLanguage`、`logoLanguage`。`language` 保留旧语义和默认行为：用于首页栏目文案；未指定独立偏好时也用于媒体内容。元数据使用 TMDB 语言标签（例如 `zh-CN`），海报和 Logo 还支持 `original`。

海报和 Logo 的默认语言均跟随 App 的 `language`，不会跟随独立的 `metadataLanguage`。空值表示恢复默认；`original` 按作品原始语言选择，缺少目标语言图片时依次回退原语言和无文字图片。

例如 `language=en-US&metadataLanguage=zh-CN&posterLanguage=zh-TW&logoLanguage=ja-JP` 返回英文栏目、简中影片内容、繁中海报、日文 Logo。分类和语言浏览入口仍使用 App 语言。响应缓存按完整参数区分；已发布快照和已有刮削数据不会被重写。没有独立偏好的旧请求不增加上游查询，榜单已有中英文译文优先复用。

### 无字竖海报

首页影片条目和 `/tmdb/movie/details`、`/tmdb/tv/details` 提供 `hasNoLogoPoster`。为 `true` 时，`noLogoPoster` 是无字竖海报路径，客户端可叠加可用的标题 Logo。为 `false` 时，竖图使用 `poster_path`。旧榜单快照可能在 `noLogoPoster` 里保存普通海报，客户端应以布尔值为准。

### 客户端广告扫描完成状态

部署此版本前先应用 D1 迁移 `0026_ad_scan_completions.sql`，再部署 Worker，最后发布客户端。
`GET /episode-timings` 的 `ads.scanComplete` 表示对应时长版本已扫描完成；广告区间与完成状态统一选取最接近的版本，继续使用 ±5 秒容差。
客户端滚动预扫描到片尾后，在本次广告区间全部上传成功后，以 `POST /episode-timings` 上报
`{ "tmdbId": 10, "season": 1, "episode": 2, "kind": "ad_scan_complete", "durationMs": 2000000 }`。
完成上报幂等，只保存扫描状态，不替换广告。不同用户上传的同版本非重叠区间继续累积；一段报告不会覆盖已有三段。
没有广告命中的完成记录同样按时长版本保存，不写入管理员的整集“确认无广告”记录。旧广告数据默认未完成；旧客户端忽略新字段。

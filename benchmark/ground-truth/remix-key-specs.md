# Remix 3 Key Specs — Ground Truth

> 用于 benchmark 评估：distillation 结果应命中这些知识点。
> L1 = 文档层（README/AGENTS.md），L2 = 代码层（需要读源码才能发现）。
> 总计 44 条。666 source files / 40 packages。

## 架构 & 设计哲学 (RX-1 ~ RX-8)

**RX-1: Model-First Development**
Remix 3 优化源码、文档、工具和抽象层以适配 LLM。不仅用 AI 开发，还开发用 AI 的抽象。

**RX-2: Build on Web APIs**
全栈共享 Web API 抽象（Streams, Uint8Array, Web Crypto, Blob/File），不用 Node 特有 API。代码跨 Node/Bun/Deno/Cloudflare Workers 可移植。

**RX-3: Religiously Runtime**
禁止依赖 bundler/compiler/typegen 的 API 设计。所有 package 必须不依赖静态分析就能工作，测试不经过 bundling。仅允许 `--import` loader 做 TS/JSX 转换。

**RX-4: Avoid Dependencies**
依赖锁死在别人的路线图上。选依赖要谨慎，完全 wrap，并预期最终替换为自有 package。目标是零依赖。

**RX-5: Demand Composition**
每个抽象单一职责、可替换。每个 package 必须独立可用、独立文档化。新功能优先尝试新 package。

**RX-6: Distribute Cohesively**
尽管 packages 独立，Remix 以单一 `remix` package 分发。import 用 `remix/xxx` 而非 `@remix-run/xxx`。

**RX-7: RoutePattern over URLPattern**
自建 RoutePattern 而非用 Web 标准 URLPattern。原因：href builder、pathname-only matching、non-exhaustive search、更直觉的 optionals、uniform param access、无 RegExp 语法。(decisions/001)

**RX-8: Monorepo 结构 — 40 packages 独立但 cohesive**
pnpm workspace，每个 package 有独立 exports、tests、docs。`remix` package 是 re-export umbrella。

## 核心 Packages (RX-9 ~ RX-18)

**RX-9: fetch-router — 核心路由引擎**
基于 Fetch API 的路由器，用 RoutePattern 匹配。是整个框架的请求分发核心。

**RX-10: component — UI 层 (88 files，最大 package)**
包含 JSX runtime（jsx-runtime, jsx-dev-runtime）和 server rendering。React 组件层。

**RX-11: route-pattern — URL 匹配 (39 files)**
自建的 URL pattern matcher，替代 URLPattern。支持 named params、optional groups、href building。

**RX-12: data-table — typed relational query toolkit**
类 ORM 查询层，有 MySQL/Postgres/SQLite adapter、migrations、operators、sql-helpers。

**RX-13: middleware 生态**
8 个独立 middleware packages（auth, compression, cop, cors, csrf, form-data, logger, method-override, session, static）。每个独立可用，组合使用。

**RX-14: auth + auth-middleware**
Auth 拆分为浏览器端(auth: login/OAuth/OIDC) 和服务器端(auth-middleware: pluggable authentication)。

**RX-15: multipart-parser**
独立 multipart 解析器，有 Node adapter。处理 file upload 的底层。

**RX-16: data-schema — 轻量 schema validation**
"Tiny, standards-aligned"。有 checks、coerce、form-data、lazy 子模块。替代 Zod 等。

**RX-17: cookie + session 分离**
Cookie 是底层 toolkit，Session 建立在 Cookie 之上。Session storage 有 memcache/redis adapter。

**RX-18: response utilities**
response package 拆分为 compress/file/html/redirect 四个独立子模块。

## 代码约定 (RX-19 ~ RX-24)

**RX-19: let for locals, const for module scope, never var**

**RX-20: import type 分离 + .ts 扩展名**
`import type { X }` 和 `export type { X }` 必须分开。import 路径带 .ts 扩展名。

**RX-21: src/lib 是纯实现，不做 re-export**
Public API 在 `src/*.ts` 顶层文件。`src/lib/` 是内部实现，禁止 barrel re-export。

**RX-22: 禁止跨 package re-export**
不 re-export 其他 package 的 API/类型，直接从 owning package import。

**RX-23: 测试从源码运行，不需 build step**
`node --test` 直接跑 .test.ts，不经过编译。禁止在 describe() 里用循环生成测试。

**RX-24: Generics 用描述性小写名**
如 `source`, `pattern`, `method`，不用 T/U/V。

## 代码层 — fetch-router 内部 (RX-25 ~ RX-30)

**RX-25: 两阶段 dispatch — dispatchRouter → dispatchMatches**
router.ts: dispatchRouter() 先跑全局 middleware，再调 dispatchMatches() 线性遍历所有 route match，按注册顺序匹配直到找到 method-compatible handler。

**RX-26: Onion middleware 模型 + auto-delegation**
middleware.ts: runMiddleware() 用 index tracking 防止重复 next()。middleware 返回 undefined 且未调 next() 时自动继续（auto-delegation）。

**RX-27: 三层 middleware merge**
Router-level → Controller-level → Route-level。mergeMiddleware() 合并三层。

**RX-28: Type-level middleware context transform**
Middleware 通过 `~contextTransform` 元数据声明类型变换。ApplyMiddlewareTuple 递归应用，每层 middleware 静态缩窄 context 类型。

**RX-29: RequestContext<params, entries> — 类型安全的 context**
ContextKey<T> 做类型安全的 key-value 存储。Route params + 扩展 entries。

**RX-30: raceRequestAbort() — handler 必须 respect abort signal**
request-abort.ts: 所有 handler 执行都 race abort signal，确保请求取消时 handler 不会继续。

## 代码层 — component 内部 (RX-31 ~ RX-36)

**RX-31: 自建 JSX runtime — RemixElement branded with $rmx**
jsx.ts: jsx() 创建 { type, props, key, $rmx: true } 虚拟元素。不依赖 React。

**RX-32: Component factory pattern — (handle, setup) → RenderFn**
component.ts: Component<Context, Setup, Props> 工厂模式。setup 只执行一次（非 hooks）。

**RX-33: Handle 接口 — 组件生命周期核心**
handle.id（稳定标识）+ handle.update()（触发重渲染返回 Promise<AbortSignal>）+ handle.signal（清理信号）。

**RX-34: Frame 组件 — 嵌套渲染单元**
Frame 有 src、fallback、reload 事件（reloadStart/reloadComplete）。支持 resolveFrame 异步内容解析。

**RX-35: renderToStream() + renderToString() 双模式 SSR**
stream.ts: 流式渲染用 RenderContext 管理 style cache、hydration data、frame metadata、SVG mode。

**RX-36: Mixin 系统 — createMixin() 扩展 props**
mixin.ts: mix prop 接收 MixinDescriptor[]，实现 css/ref/on/link 等可组合扩展。

## 代码层 — data-table 内部 (RX-37 ~ RX-40)

**RX-37: Fluent builder + hook lifecycle**
table.ts: validate → beforeWrite → afterWrite → beforeDelete → afterDelete → afterRead 六个 hook 点。

**RX-38: sql() tagged template — 跨方言参数化**
sql.ts: sql\`...\` 用 ? 占位符标准化，SqlStatement = { text, values }。adapter 的 compileSql() 转方言特定 SQL（Postgres 用 $1/$2）。

**RX-39: Adapter 能力标记**
DatabaseAdapter 声明 feature flags: returning, savepoints, upsert, transactionalDdl, migrationLock。不同数据库能力不同。

**RX-40: DataManipulationOperation 联合类型**
select | insert | insertMany | update | upsert | delete | count | exists | raw — 所有操作的统一 AST。

## 代码层 — route-pattern 内部 (RX-41 ~ RX-42)

**RX-41: TrieMatcher — 四层 trie 匹配**
trie-matcher.ts: protocol → hostname → port → pathname 四层 trie。pathname 段分 static/variable/wildcard 节点。有 ArrayMatcher 退化线性匹配。

**RX-42: Stack-based href building**
href.ts: 栈式构建处理 optional groups，缺必需 param 抛 HrefError。hrefSearch() 合并 constraint search params。

## 代码层 — multipart-parser 内部 (RX-43 ~ RX-44)

**RX-43: 5-state 状态机解析**
multipart.ts: START → AFTER_BOUNDARY → HEADER → BODY → DONE。同时支持 sync (parseMultipart) 和 async (parseMultipartStream) via generator。

**RX-44: Boyer-Moore 风格边界检测 + 跨 chunk 处理**
buffer-search.ts: createSearch() 用 skip table 加速。createPartialTailSearch() 检测 chunk 尾部的 boundary 前缀。#analyzeCarryBoundary() 处理跨 chunk 边界。资源限制: maxHeaderSize 8KB, maxFileSize 2MB, maxParts 1000。

## 业务逻辑 — Auth 安全模型 (RX-45 ~ RX-50)

**RX-45: OAuth PKCE 强制 — 48-byte code verifier + SHA-256 challenge**
所有 OAuth flow 强制 PKCE。32-byte random state token 防 CSRF/replay。Transaction 单次使用，成功或失败后都清除。

**RX-46: Auth 四种 scheme — session / bearer / API key / credentials**
auth-middleware 支持四种认证方式。auth() 按顺序尝试，首个成功即停止。每种 scheme 返回 success/failure/null(skip)。

**RX-47: Browser→Server auth handoff — startExternalAuth → finishExternalAuth → completeAuth**
浏览器端发起 OAuth redirect，callback 回来后服务端验证 state、交换 code。completeAuth() 最后一步：regenerate session ID 防 fixation。

**RX-48: AuthFailure 结构化错误 — missing_credentials vs invalid_credentials**
BadAuth 区分"没尝试认证"和"认证失败"。requireAuth() 返回 401 + WWW-Authenticate header。

**RX-49: 不内置 token refresh — 留给应用层**
OAuthTokens 提供 refreshToken 和 expiresAt，但不自动刷新。框架提供 primitive，策略是应用责任。

**RX-50: Session ID regeneration 防 fixation**
completeAuth() 调 regenerateId(true)，旧 session 在 save() 时从 storage 删除。#deleteId 追踪旧 ID。

## 业务逻辑 — Session & Cookie 安全 (RX-51 ~ RX-55)

**RX-51: Session dual-map — persistent values + flash data 分离**
Session 用 #valueMap（持久）和 #flashMap/#nextMap（一次性）两个 map。Flash 数据下一次请求可读，之后自动清除。

**RX-52: Cookie 签名强制 + HMAC secret rotation**
Session middleware 强制 cookie 签名。签名用 HMAC，支持 secret 数组（最新在前），实现 secret 轮换。

**RX-53: Cookie 安全默认值 — SameSite Lax, partitioned 时强制 Secure**
SameSite 默认 Lax（非 Strict），允许 top-level navigation。partitioned=true 时自动强制 Secure=true（Privacy Sandbox）。

**RX-54: SessionStorage 最小接口 — 只有 read() + save()**
Adapter 只需实现 read(cookie) 和 save(session)。Redis/Memcache adapter 处理 TTL、key prefix、JSON 序列化。

**RX-55: Dirty tracking — flash data 自动触发 save**
Session 存在 flash data 就标记 dirty，即使没有其他 mutation 也强制 save。避免 flash data 丢失。

## 业务逻辑 — 安全中间件 (RX-56 ~ RX-59)

**RX-56: CSRF — double-submit token + origin-first 验证**
先检查 Origin/Referer header，再做 32-byte session-backed token 的 constant-time 比较。GET/HEAD/OPTIONS 跳过。

**RX-57: COP — 无 token 跨域保护，靠 Sec-Fetch-Site header**
利用浏览器 Sec-Fetch-Site header（攻击者无法伪造）判断同源。Fallback 比对 Origin host。不需要共享 secret。

**RX-58: CORS 默认宽松但支持严格模式**
默认 `*` reflect origin。支持 static/regex/async resolver 三种 origin 验证方式。自动处理 preflight OPTIONS。

**RX-59: 安全方法分类一致 — GET/HEAD/OPTIONS 是 safe**
CSRF、COP、CORS 三个中间件对 safe method 的定义一致：GET、HEAD、OPTIONS 不需验证。

## 业务逻辑 — 存储 & 验证 (RX-60 ~ RX-63)

**RX-60: FileStorage — Web File 对象的 key-value 抽象**
get/set/put/remove/has/list。返回标准 Web File 对象。S3 adapter 用 x-amz-meta-* header 存文件元数据。

**RX-61: data-schema — Standard Schema v1 兼容，sync-first**
纯同步验证，Standard Schema 兼容（非 Zod 那种 proprietary）。chainable .pipe(check1, check2)。

**RX-62: FormData 专用 schema — field/fields/file/files 四种 entry type**
从 FormData/URLSearchParams 按 field name 自动提取。Type guard 区分文本和文件。支持 abortEarly。

**RX-63: headers package — 每个 HTTP header 一个类型安全的 value object**
CacheControl、SetCookie、ContentType、Accept、Range 等。消除手写 header string 的 bug。20 files 对应 HTTP header 的复杂度。

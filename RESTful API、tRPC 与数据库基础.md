# RESTful API、tRPC 与数据库基础

这份文档聚焦一条主线：前后端项目里，协议、类型和数据分别负责挡住哪类错误。

当前仓库的 Prompt Harness Lite 只是练习材料。文档先讲判断模型，再回到 Demo 看这些判断如何落到代码里。

```text
REST 让资源访问具备稳定的外部秩序。
tRPC 把接口类型从人工同步改成服务端 router 推导。
数据库用关系、约束和事务拒绝脏事实写入。
```

微前端内容见 [MICROFRONTEND.md](./MICROFRONTEND.md)。

## 第一部分：接口、类型、数据各自承担的风险

### 1. 网络边界会吞掉函数调用里的安全感

函数调用发生在同一个运行时里。调用方和被调用方共享类型、异常、内存和调用栈。HTTP 调用跨过网络后，这些条件都消失了。

一次请求会经历这些步骤：

```text
前端对象
  ↓ JSON 序列化
HTTP request：method / url / headers / body
  ↓ 网络传输
后端解析 request
  ↓ 路由匹配
运行时校验
  ↓ 业务逻辑
数据库读写或外部服务调用
  ↓ DTO 转换
HTTP response：status / headers / body
  ↓ JSON 反序列化
前端状态
```

这条链路把问题拆成四层。

协议层要回答 method、URL、status、headers 如何表达一次请求。契约层要回答输入输出结构如何稳定。业务层要回答请求是在访问资源，还是触发命令。数据层要回答哪些事实要被保存，哪些脏状态必须拒绝。

把这四层混在一起，代码通常会出现两个问题：入口层塞满业务规则，数据库只剩“能写进去”的存储作用。后续增加入口、修改字段、补异常场景时，规则会在不同文件里分叉。

### 2. 资源暴露出去后，HTTP 语义负责维持秩序

REST 的重点在资源访问的外部秩序。资源用 URI 标识，操作借 HTTP 方法表达，处理结果由状态码和响应体承载。

资源和资源表示需要区分。

```text
resource        系统里可被标识、引用、操作的对象
representation 资源在某一时刻返回给客户端的数据形态
```

`GET /orders/123` 请求的是订单资源。返回的 JSON 可能包含订单主信息、明细、支付状态、物流状态。这份 JSON 是资源表示。数据库内部可以由多张表支撑这个表示，调用方只依赖订单资源这个外部契约。

HTTP 方法给资源操作提供统一语义。

```text
GET     读取资源表示
POST    创建资源，或提交需要服务端处理的请求
PUT     用完整表示替换资源
PATCH   局部更新资源
DELETE  删除资源
```

这里最容易漏掉的是安全性和幂等性。

`GET` 读取数据，刷新页面不能创建订单、扣库存、写运行结果。`PUT` 和 `DELETE` 多次执行后，最终资源状态应保持一致。`POST` 处理创建或提交类请求，重复提交可能产生重复副作用，订单、支付、评测任务都需要幂等键、唯一约束或请求去重兜底。

状态码把处理结果放回协议层。

```text
200  成功并返回数据
201  创建成功
204  成功但没有响应体
400  请求参数不合法
401  未认证
403  已认证但无权限
404  资源不存在
409  当前状态冲突
422  请求能解析，但业务校验未通过
500  服务端异常
```

所有情况都包成 `200` 后，网关、监控、日志和调用方都失去协议层判断，只能继续解析业务字段。

资源型操作适合 REST：创建模板、查询用例、读取运行记录。发布文章、结算账单、发起评测这类操作会产生副作用，路径仍可使用 HTTP API，设计重点要转向幂等、状态变化和失败恢复。

### 3. 类型靠人同步时，变更会延迟到运行时暴露

前后端分开维护接口类型时，变更风险通常藏在字段名和返回结构里。

后端返回：

```ts
{
  id: "a1",
  title: "REST 入门",
  authorName: "Lan"
}
```

前端手写：

```ts
interface ArticleDetail {
  id: string;
  title: string;
  authorName: string;
}
```

后端把 `authorName` 改成 `author` 后，前端类型文件不会自动失效。文档、接口平台、联调测试任一环节漏掉，页面会在运行时拿到 `undefined`。

tRPC 通过服务端 router 提供类型来源。

```ts
export const appRouter = t.router({
  article: t.router({
    detail: t.procedure
      .input(z.object({ id: z.string() }))
      .query(async ({ input }) => {
        return articleService.getDetail(input.id);
      }),
  }),
});

export type AppRouter = typeof appRouter;
```

客户端引用 `AppRouter`：

```ts
const client = createTRPCProxyClient<AppRouter>({
  links: [httpBatchLink({ url: "/trpc" })],
});

const article = await client.article.detail.query({ id: "a1" });
```

前端拿到的是服务端 router 的 TypeScript 类型。`article.detail` 是否存在、输入需要什么字段、返回值是什么形态，都由 `AppRouter` 推导。

运行时仍然走远程调用：

```text
client.article.detail.query(input)
  ↓
Proxy 记录路径 article.detail
  ↓
httpBatchLink 序列化请求
  ↓
服务端 adapter 匹配 procedure
  ↓
Zod 校验 input
  ↓
resolver 执行业务逻辑
  ↓
结果序列化返回
```

TypeScript 类型在编译后会被擦除。请求进入服务端时只是 JSON，服务端仍要用 Zod 这类 schema 做运行时校验。类型提示解决开发期契约同步，schema 保护运行时边界。

`tRPC` 适合内部 TypeScript 项目、monorepo、前后端能共享类型的场景。第三方系统、移动端、非 TypeScript 客户端调用时，REST、OpenAPI 或 GraphQL 更容易形成跨语言契约。

### 4. 脏事实进入数据库后，修复成本会转移到所有调用方

数据库的关键作用在写入点。应用代码可能遗漏校验，也可能遇到并发；数据一旦写脏，读取、统计、排查都会继续承受后果。

表保存同类事实，主键给事实稳定身份。

```text
users(id, email, name)
orders(id, user_id, status, total_amount)
order_items(id, order_id, sku_id, quantity, price)
```

外键拒绝不存在的引用。

```text
orders.user_id -> users.id
order_items.order_id -> orders.id
```

缺少外键时，订单可以引用不存在的用户，订单明细也可以引用不存在的订单。读取接口需要额外处理这些异常数据，排查时很难判断错误来自写入还是读取。

唯一约束挡住重复事实。

```text
users.email 唯一
products.sku 唯一
user_favorites(user_id, article_id) 唯一
```

两个并发请求可能都查到“记录不存在”，随后先后插入。业务代码的检查无法覆盖这个窗口，唯一约束能在写入点拒绝第二条脏数据。

索引降低查询成本，但会增加写入成本。常见 B+Tree 索引让数据库跳过全表扫描，适合高频筛选、关联、排序、唯一约束字段。每次写入都要维护索引结构，索引数量需要跟查询路径匹配。

事务处理一组事实的共同成立。

```text
写订单
写订单明细
扣库存
写库存流水
创建支付单
```

这组动作只成功一部分时，系统会留下半成功状态。事务通过原子性防止半写入，通过一致性维护约束，通过隔离性控制并发可见状态，通过持久性保证提交结果。

删除策略也在表达业务判断。

```text
Restrict  被引用时禁止删除
Cascade   删除父记录时级联删除子记录
SetNull   删除父记录时把外键置空
```

历史记录通常需要 `Restrict` 保留解释依据；完全从属于主记录的明细可以 `Cascade`。删除策略选错后，历史追溯和数据清理都会变复杂。

## 第二部分：工程设计里的边界取舍

### 5. 发起动作前先判断它会留下什么状态

接口设计先判断操作类型，再决定入口形式。

资源有稳定身份，调用方主要在创建、读取、修改、删除它。命令会触发一段流程，可能写多张表、调用外部系统、产生副作用。

判断时看四个问题：

```text
对象是否长期存在
调用方是否需要稳定 ID
重复提交是否产生重复结果
失败时是否留下半成功状态
```

资源管理交给 REST 时，协议语义清楚。命令使用 REST 或 tRPC 都可以，设计重点落在副作用、幂等和一致性。接口名字只解决入口识别，状态模型才决定系统能否恢复。

### 6. 入口层越多，业务规则越要收敛

REST router 和 tRPC procedure 都是入口。入口层处理协议差异、输入解析、错误映射。业务流程留在 service 层，多个入口才能复用同一套规则。

```text
REST router / tRPC router
  ↓
input schema
  ↓
application service
  ↓
provider / database
  ↓
DTO
```

如果 REST 和 tRPC 各写一套业务逻辑，短期改动少，后续会出现规则漂移：一个入口补了状态校验，另一个入口漏掉；一个入口改了事务边界，另一个入口仍按旧流程写。

service 层收敛业务流程后，入口只负责把不同协议映射到同一组动作。新增入口时，风险集中在协议适配，而非业务规则重写。

### 7. DTO 给接口留出演进空间

数据库模型服务于存储关系，接口模型服务于客户端使用。两者紧耦合后，数据库字段调整会直接变成前端破坏性变更。

DTO 负责把内部结构转换成外部契约：字段命名、枚举含义、数组结构、隐藏字段、聚合结果都在这一层收口。

数据库里可以为了 SQLite 简化把关键词保存成 JSON 字符串，接口仍可以返回字符串数组。后续拆表或增加关键词权重时，DTO 可以维持旧响应结构，给客户端迁移留时间。

## 第三部分：带着这些判断读 Demo

### 8. 这个 Demo 练的是接口和数据边界

Prompt Harness Lite 借用了 AI 客服 Prompt 评测场景。主链路很短：准备 Prompt 模板和固定测试用例，选择模板发起 run，生成回复，评分，保存汇总和明细。

这条链路包含三类对象：

```text
资源：Prompt 模板、测试用例、运行记录
命令：发起一次 run
事实：run 汇总和 run_items 明细
```

真实大模型、异步队列、权限系统都会增加干扰。教学版本保留 mock provider 和 mock scorer，链路能运行，边界也能被看清。

### 9. 四张表分别挡住四类混乱

数据模型在 [server/prisma/schema.prisma](./server/prisma/schema.prisma)。

```text
prompt_templates  被评测对象
test_cases        固定测试输入
runs              一次评测的汇总事实
run_items         每个用例在某次评测中的明细事实
```

`runs` 和 `run_items` 拆开后，汇总事实和明细事实有了各自位置。平均分、通过数量属于 run；输出文本、单题分数、是否通过属于 run_item。合在一张表里会让聚合和明细互相污染。

`test_cases` 被 `run_items` 引用，保障同一批用例可以跨多次 run 复用。Prompt 对比依赖固定测试集，复制用例会削弱比较基础。

`@@unique([runId, testCaseId])` 拒绝同一次 run 中重复写入同一用例。这个约束挡住的是重复明细导致的平均分失真。

删除策略也有边界。`RunItem` 随 `Run` 级联删除，因为明细缺少独立解释依据。`Run` 引用 `PromptTemplate` 使用限制删除，因为历史评测需要保留当时模板信息。

### 10. REST 入口只保留资源访问

REST 入口在 [server/src/rest/index.ts](./server/src/rest/index.ts)。

Prompt 模板接口在 [server/src/rest/promptTemplateRouter.ts](./server/src/rest/promptTemplateRouter.ts)：

```text
GET    /api/prompt-templates
POST   /api/prompt-templates
GET    /api/prompt-templates/:id
PATCH  /api/prompt-templates/:id
DELETE /api/prompt-templates/:id
```

测试用例接口在 [server/src/rest/testCaseRouter.ts](./server/src/rest/testCaseRouter.ts)，结构相同。

run 查询在 [server/src/rest/runRouter.ts](./server/src/rest/runRouter.ts)：

```text
GET /api/runs
GET /api/runs/:id
GET /api/runs/:id/items
```

这些入口只读取或管理已经存在的资源。发起 run 会校验模板、校验用例、生成回复、评分、写汇总和明细，副作用超过单条资源创建。Demo 将它放到 tRPC procedure，避免资源入口承担流程命令。

### 11. startRun 的类型来自 router，校验发生在运行时

tRPC router 在 [server/src/trpc/router.ts](./server/src/trpc/router.ts)。

```text
harness.startRun       mutation
harness.getRunSummary  query
```

`startRun` 的输入 schema 在 [server/src/contracts/schemas.ts](./server/src/contracts/schemas.ts)：

```ts
export const harnessStartRunSchema = z.object({
  promptTemplateId: z.string().trim().min(1),
  testCaseIds: z.array(z.string().trim().min(1)).min(1),
});
```

前端 client 在 [apps/run-center/src/lib/trpc.ts](./apps/run-center/src/lib/trpc.ts)：

```ts
import type { AppRouter } from "../../../../server/src/trpc/router";
```

`AppRouter` 给前端调用提供类型，Zod schema 在服务端请求入口拒绝非法输入。两层各自解决一个问题：开发期契约同步，运行时边界保护。

`startRun` 调用 [server/src/services/harnessService.ts](./server/src/services/harnessService.ts)。procedure 只承接入口，评测流程留在 service。

### 12. run 链路的风险在半成功状态

发起一次 run 会连续产生多个事实：run 汇总、run_items 明细、每条明细的输出和分数。任一步漏写都会让页面结果无法解释。

当前链路是：

```text
apps/run-center/src/App.tsx
  ↓
apps/run-center/src/lib/trpc.ts
  ↓
harness.startRun
  ↓
server/src/trpc/router.ts
  ↓
server/src/services/harnessService.ts
  ↓
server/src/providers/mockHarness.ts
  ↓
Prisma 创建 runs 和 run_items
  ↓
toRunSummaryDto
  ↓
前端展示 summary
```

service 内部先校验模板和用例，再按输入顺序恢复测试用例，随后生成回复、评分、计算汇总，最后一次创建 run 和 items。

```ts
const run = await prisma.run.create({
  data: {
    promptTemplateId: promptTemplate.id,
    status: RunStatus.completed,
    provider: "mock",
    totalCases: evaluatedItems.length,
    passedCases,
    averageScore,
    items: {
      create: evaluatedItems,
    },
  },
});
```

嵌套写入让汇总和明细在同一次数据库动作中形成。真实模型接入后，生成过程可能变成异步任务；届时 `status`、错误原因、重试记录和部分失败恢复会成为新的数据模型问题。

### 13. 练习题

- Prompt 模板和测试用例具备哪些资源特征？
- `startRun` 重复提交时，应该复用已有结果、创建新 run，还是要求幂等 key？
- `runs` 和 `run_items` 合并后，平均分和单题明细会出现哪些查询问题？
- `@@unique([runId, testCaseId])` 移除后，哪些统计会失真？
- `expectedKeywords` 增加权重后，JSON 字符串和独立表分别会带来什么取舍？
- `getRunSummary` 放 REST 或 tRPC，分别影响哪些调用方？
- 真实大模型接入后，哪些动作需要从同步请求拆成异步状态流转？

运行命令：

```bash
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm install
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm db:setup
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm dev
```

验证命令：

```bash
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm test
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm build
```

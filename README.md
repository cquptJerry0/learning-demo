# RESTful API、tRPC 与数据库基础

副标题：用一个 Prompt Harness Lite 案例把概念落地

这份 README 不是仓库介绍，而是一份教学文档。

文档目标很简单：

1. 先讲清楚 `RESTful API`、`tRPC`、`数据库基础` 这几个东西本身是什么
2. 再说明它们为什么会一起出现在一个实际项目里
3. 最后用当前这个仓库作为具体案例，把抽象概念落到代码和页面上

如果你是第一次接触这些概念，建议按顺序读，不要跳着看。

## 1. 学这份文档之前，先知道我们在解决什么问题

这个仓库做的是一个很小的 `Prompt Harness Lite`。

它服务的不是最终用户，而是开发者自己。

假设你在做一个 AI 客服回复助手。每次你改 Prompt，都会有一个问题：

- 新 Prompt 到底比旧 Prompt 更好，还是更差

如果只靠“看几眼回复，凭感觉判断”，很容易出问题：

- 这次看起来还行
- 下次换个问题又不行
- 每个人判断标准也不一样

所以一个更稳的做法是：

1. 准备一批固定测试用例
2. 选一个 Prompt 版本
3. 跑一轮实验
4. 保存输出结果
5. 给结果打分
6. 以后改 Prompt 时，再拿同一批测试用例重跑

这个过程，就是一个很简化的 Harness。

本项目选这个案例，是因为它刚好能把下面 3 件事串起来：

- 用 RESTful API 管理资源
- 用 tRPC 表达业务动作
- 用数据库保存结构化结果

## 2. RESTful API 是什么

### 2.1 先说最短定义

RESTful API 是一种接口设计风格。

它的核心思路是：

- 把系统里的东西当成“资源”
- 用 URL 表示资源
- 用 HTTP 方法表示对资源做什么操作

如果只记一句话，可以记这个：

- REST 先想“资源是什么”，再想“怎么操作它”

### 2.2 什么叫资源

资源通常是系统里可以被识别、保存、查询、修改、删除的对象。

例如在常见系统里：

- 用户
- 订单
- 商品
- 文章

这些都可以是资源。

在本项目里，最自然的资源是：

- Prompt 模板
- 测试用例
- 运行记录
- 运行明细

所以接口路径可以设计成：

- `/api/prompt-templates`
- `/api/test-cases`
- `/api/runs`

你会注意到，这些路径里通常不用动词。

因为在 REST 里：

- 路径表达“它是什么”
- 方法表达“你要干什么”

### 2.3 HTTP 方法分别在表达什么

最常见的 4 个方法是：

1. `GET`
读取资源

2. `POST`
创建资源

3. `PATCH`
修改资源的一部分

4. `DELETE`
删除资源

举个通用例子：

- `GET /articles`
  读取文章列表

- `POST /articles`
  新建文章

- `PATCH /articles/:id`
  修改某篇文章

- `DELETE /articles/:id`
  删除某篇文章

放到本项目里也是一样：

- `GET /api/prompt-templates`
- `POST /api/prompt-templates`
- `PATCH /api/prompt-templates/:id`
- `DELETE /api/prompt-templates/:id`

### 2.4 状态码为什么要认真对待

接口不仅要返回数据，还要说明这次请求结果是什么。

常见状态码可以先这样理解：

- `200`
  成功拿到数据

- `201`
  新建成功

- `204`
  删除成功，但不返回正文

- `400`
  参数不对

- `404`
  资源不存在

- `409`
  冲突，例如数据仍被引用，不能删

很多初学者写接口时，喜欢所有情况都返回 `200`。短期看似省事，长期会让调用方很难分辨：

- 是真成功了
- 还是接口只是假装成功

### 2.5 RESTful API 适合什么问题

当你的需求更像“管理一类资源”时，REST 往往很自然。

比如：

- 新建一个 Prompt 模板
- 查询全部测试用例
- 查看某次运行详情

这类操作的共同点是：

- 它们围绕某种长期存在的对象展开
- 它们更像增删改查

所以可以先得到一个很实用的判断标准：

- 如果你在管理对象，先考虑 REST

## 3. tRPC 是什么

### 3.1 先说最短定义

tRPC 是一种让前后端按“类型安全函数调用”方式协作的方案。

最常见的使用前提是：

- 前端用 TypeScript
- 后端也用 TypeScript

后端定义一个 procedure，前端就可以像调用函数一样去调用它，而且输入输出类型会跟着走。

### 3.2 它和 REST 不是一回事

这两个词经常被放在一起比较，但它们不在一个维度上。

可以先粗略地这么理解：

- REST 讨论的是“接口应该按什么风格建模”
- tRPC 讨论的是“前后端如何进行类型安全调用”

所以：

- REST 更像一种资源导向的设计方式
- tRPC 更像一种类型安全的调用机制

它们不是天然互斥的。

### 3.3 tRPC 的好处是什么

对初学者来说，最直观的好处有 3 个：

1. 少写一层手动同步的类型
2. 前端调用体验更像函数调用
3. 前后端字段对不上时，更容易在开发期暴露问题

### 3.4 tRPC 适合什么问题

当一个操作不太像“资源 CRUD”，而更像“业务动作”时，tRPC 往往更顺手。

例如：

- 发起一次实验
- 生成一份汇总结果
- 执行某个流程型动作

这些操作的共同点是：

- 它不是单纯“新建一条表记录”
- 它内部通常要做很多步

所以也可以得到一个实用判断标准：

- 如果你在表达一个过程或动作，可以考虑 tRPC

### 3.5 用一个抽象例子先理解

如果有一个博客系统：

- `POST /articles` 很适合 REST
  因为它是在新建文章资源

但如果你要做：

- “发布文章并给关注者发送通知”

这个动作内部可能包括：

1. 更新文章状态
2. 记录发布时间
3. 生成消息
4. 推送通知

这时它就不像普通 CRUD 了，更像一个业务动作。

这种场景就很适合类似：

- `article.publish`

这样的 tRPC procedure。

## 4. 数据库基础是什么

### 4.1 为什么要学数据库基础

很多人一开始写后端，会把数据库理解成“放数据的地方”。这不算错，但不够。

数据库更重要的作用是：

- 用结构保存数据
- 用关系表达业务
- 用约束防止脏数据

如果只会“建个表能存东西”，但不会设计关系和约束，项目一复杂就容易乱。

### 4.2 表是什么

一张表通常表示一种实体。

例如：

- 用户表
- 商品表
- 订单表

在本项目里，我们只保留 4 张核心表：

1. `prompt_templates`
2. `test_cases`
3. `runs`
4. `run_items`

这个数量是有意控制过的：

- 太少，讲不清关系
- 太多，教学成本太高

### 4.3 主键是什么

主键就是用来唯一标识一条记录的字段。

例如：

- `prompt_templates.id`
- `test_cases.id`
- `runs.id`
- `run_items.id`

主键的意义是：

- 你能稳定找到某一条记录
- 系统能稳定引用某一条记录

### 4.4 外键是什么

外键是在表达“这条记录依赖另一张表里的某条记录”。

本项目里最关键的外键有：

- `runs.prompt_template_id -> prompt_templates.id`
- `run_items.run_id -> runs.id`
- `run_items.test_case_id -> test_cases.id`

它们表达的是：

- 一次 run 属于某个 Prompt 模板
- 一条 run_item 属于某次 run
- 一条 run_item 对应某个测试用例

### 4.5 一对多是什么

一对多是最常见的表关系之一。

本项目里有 3 个典型的一对多关系：

1. 一个 Prompt 模板，对应多次 Run
2. 一次 Run，对应多条 Run Item
3. 一个 Test Case，可以出现在多条 Run Item 中

可以先画成这样：

```text
prompt_templates 1 ─── N runs
runs             1 ─── N run_items
test_cases       1 ─── N run_items
```

### 4.6 唯一约束是什么

唯一约束是在告诉数据库：

- 某种组合不能重复出现

本项目里给 `run_items` 加了联合唯一约束：

- `unique(run_id, test_case_id)`

它表示：

- 同一次 run 中，同一条测试用例只能出现一次

这类约束的价值是，哪怕业务代码某天写错了，数据库也会帮你拦住一部分错误。

### 4.7 索引是什么

索引主要用于提升查询效率。

在本项目里，优先给这些字段建索引：

- `runs.prompt_template_id`
- `run_items.run_id`
- `run_items.test_case_id`
- `prompt_templates.scenario`
- `test_cases.scenario`

原因很简单：

- 这些字段常用于关联查询和筛选

### 4.8 事务是什么

事务可以简单理解成：

- 一组操作要么一起成功，要么一起失败

本项目里的“发起一次 run”就不是单条写操作，而是一组写操作：

1. 创建一条 `runs`
2. 创建多条 `run_items`

如果只成功了一半，数据就不一致了。

所以这类流程最好按一个整体来处理。

## 5. 现在把这 3 个概念放回同一个项目里

到这里，先别急着看代码，先回答一个问题：

- 为什么一个项目里会同时出现 REST、tRPC 和数据库

答案其实很朴素：

1. 资源要被管理，所以需要接口
2. 某些动作不是简单 CRUD，所以需要更适合表达流程的接口形式
3. 实验结果要长期保存，所以需要数据库

把它放到本项目里，就是：

- 用 REST 管理 Prompt 模板和测试用例
- 用 tRPC 表达“发起实验”和“取实验汇总”
- 用 qiankun 把“资源管理”和“实验执行”拆成两个前端边界
- 用数据库保存实验结果

## 6. 案例篇：这个 Prompt Harness Lite 在做什么

### 6.1 业务背景

这个案例固定成一个电商客服 AI 回复助手。

输入是用户问题，例如：

- “退款多久到账”
- “地址填错了怎么改”
- “快递一直没更新怎么办”

输出是一段客服回复。

但这个项目的重点不是“给用户即时回复”，而是“帮助开发者评估 Prompt”。

也就是说，这个项目真正要回答的是：

- 这版 Prompt 面对固定测试集时，表现到底怎么样

### 6.2 为什么这个案例适合教学

因为它既不像纯理论题，也不像随便写个 Todo。

它既有真实业务味道，又足够小：

- 有资源
- 有动作
- 有关系
- 有结果保存

所以正适合讲：

- REST 怎么落地
- tRPC 怎么落地
- 数据库关系怎么落地

## 7. 案例篇：本项目的数据模型

### 7.1 `prompt_templates`

它表示 Prompt 模板，也就是实验对象。

核心字段：

- `id`
- `name`
- `content`
- `scenario`
- `created_at`
- `updated_at`

这里最重要的 3 个字段是：

- `name`
  用来区分版本

- `content`
  真正的 Prompt 内容

- `scenario`
  场景分类

### 7.2 `test_cases`

它表示固定测试题。

核心字段：

- `id`
- `title`
- `user_input`
- `expected_keywords`
- `scenario`
- `created_at`
- `updated_at`

这里的重点是：

- `user_input`
  表示用户会怎么问

- `expected_keywords`
  表示我们希望输出里至少命中哪些关键信息

### 7.3 `runs`

它表示一次完整实验。

核心字段：

- `id`
- `prompt_template_id`
- `status`
- `provider`
- `total_cases`
- `passed_cases`
- `average_score`
- `created_at`

这张表里保存了实验级别的汇总信息。

### 7.4 `run_items`

它表示某道测试题在某次实验里的结果。

核心字段：

- `id`
- `run_id`
- `test_case_id`
- `output_text`
- `score`
- `passed`
- `created_at`

如果说 `runs` 是“整张试卷的总分”，那 `run_items` 就像“每道题的得分明细”。

## 8. 案例篇：本项目里 REST 是怎么用的

### 8.1 为什么 Prompt 模板要走 REST

因为 Prompt 模板就是一种典型资源。

你会对它做这些事情：

- 新建
- 查询
- 修改
- 删除

所以它非常适合用 REST 表达：

- `GET /api/prompt-templates`
- `POST /api/prompt-templates`
- `GET /api/prompt-templates/:id`
- `PATCH /api/prompt-templates/:id`
- `DELETE /api/prompt-templates/:id`

### 8.2 为什么测试用例也走 REST

理由一样。

测试用例本质上也是资源。

你也会对它做：

- 新建
- 查询
- 修改
- 删除

所以它也适合：

- `GET /api/test-cases`
- `POST /api/test-cases`
- `GET /api/test-cases/:id`
- `PATCH /api/test-cases/:id`
- `DELETE /api/test-cases/:id`

### 8.3 为什么 runs 查询也可以走 REST

因为“查看运行记录”和“查看运行明细”依然是在读取资源。

所以：

- `GET /api/runs`
- `GET /api/runs/:id`
- `GET /api/runs/:id/items`

这几个接口也很自然。

## 9. 案例篇：本项目里 tRPC 是怎么用的

### 9.1 为什么 `startRun` 不走普通 REST

因为“发起一次 run”不是单纯新建一条记录。

它内部至少包含这些步骤：

1. 读取 Prompt 模板
2. 读取测试用例
3. 调用 mock provider 生成输出
4. 调用 mock scorer 打分
5. 写入 `runs`
6. 写入多条 `run_items`
7. 返回汇总结果

这明显更像一个业务动作。

所以这里用 tRPC procedure：

- `harness.startRun`

会更合适。

### 9.2 为什么 `getRunSummary` 也放在 tRPC

因为它不是单纯读取某张表原样返回，而是一个汇总视图。

前端需要的是：

- 这次 run 的 Prompt 名称
- 总用例数
- 通过数
- 平均分
- 通过率

它比简单“查表”更接近一个面向页面的聚合查询。

所以本项目把它放在：

- `harness.getRunSummary`

### 9.3 这套分工想表达什么

本项目不是为了“同时用两套技术显得厉害”，而是为了说明：

- 管资源时，REST 往往自然
- 表动作时，tRPC 往往自然

这个判断能力，比记接口语法更重要。

### 9.4 为什么这里又加了一层 qiankun

严格来说，要讲 REST、tRPC 和数据库，不一定非得上微前端。

这里加 `qiankun`，不是为了把项目做复杂，而是为了把前端边界讲得更直观。

现在前端被拆成了 3 层：

- `web`
  作为 shell，只负责导航、容器和注册微应用

- `apps/prompt-center`
  只负责 Prompt 模板和测试用例管理，主要走 REST

- `apps/run-center`
  只负责发起 run、查看 run summary、查看 run items，主要走 tRPC，加上一部分 REST 查询

这样拆的好处是：

- 同一个后端能力，可以被不同前端边界消费
- “资源管理”和“实验执行”不会在一个页面里全搅在一起
- 初学者能更清楚看见“按业务边界拆分”到底是什么意思

但要注意，这里只是前端拆分，不是微服务拆分。

后端仍然是一套 `server`，数据库也还是同一个 SQLite。

## 10. 案例篇：为什么要有 Mock Provider 和 Mock Scorer

### 10.1 为什么不直接接真实大模型

因为这是一份教学项目。

教学项目的第一优先级不是“功能最炫”，而是：

- 行为稳定
- 结果能复现
- 成本低
- 好调试

如果一开始就接真实模型，会立刻引入：

- 网络问题
- 账单问题
- 输出不稳定
- 测试不容易写

所以本项目选择：

- 先用 mock provider 模拟输出
- 再用 mock scorer 模拟评分

### 10.2 Mock Provider 在案例里做什么

它会根据：

- Prompt 内容
- 用户问题

生成一段可预测的客服回复。

例如：

- 问退款，就偏向生成退款说明
- 问地址，就偏向生成地址修改说明
- Prompt 更强调安抚语气，输出会更柔和
- Prompt 更强调简洁，输出会更短

### 10.3 Mock Scorer 在案例里做什么

它会根据一些简单规则打分，例如：

- 有没有礼貌开场
- 有没有命中关键词
- 回复是不是太长

它不是最真实的评分体系，但足够承担教学作用。

## 11. 案例篇：代码结构应该怎么读

### 11.1 目录结构

```text
.
├── README.md
├── AGENTS.md
├── apps
│   ├── prompt-center
│   │   ├── src
│   │   │   ├── App.tsx
│   │   │   ├── microApp.tsx
│   │   │   ├── lib
│   │   │   └── styles.css
│   │   └── package.json
│   └── run-center
│       ├── src
│       │   ├── App.tsx
│       │   ├── microApp.tsx
│       │   ├── lib
│       │   └── styles.css
│       └── package.json
├── package.json
├── pnpm-workspace.yaml
├── server
│   ├── prisma
│   │   ├── schema.prisma
│   │   ├── bootstrap.ts
│   │   └── seed.ts
│   ├── src
│   │   ├── db
│   │   ├── contracts
│   │   ├── providers
│   │   ├── services
│   │   ├── rest
│   │   ├── trpc
│   │   ├── shared
│   │   ├── app.ts
│   │   └── index.ts
│   └── package.json
└── web
    ├── src
    │   ├── App.tsx
    │   ├── microApps.ts
    │   ├── styles.css
    │   └── main.tsx
    └── package.json
```

### 11.2 推荐阅读顺序

建议按这个顺序看：

1. [schema.prisma](./server/prisma/schema.prisma)
先看表结构和关系

2. [schemas.ts](./server/src/contracts/schemas.ts)
看输入校验和接口边界

3. [harnessService.ts](./server/src/services/harnessService.ts)
看核心业务流程

4. [rest](./server/src/rest)
看 REST 是怎么接进来的

5. [router.ts](./server/src/trpc/router.ts)
看 tRPC 是怎么接进来的

6. [microApps.ts](./web/src/microApps.ts)
看 shell 是怎么注册 qiankun 微应用的

7. [App.tsx](./apps/prompt-center/src/App.tsx)
看资源管理页面是怎么通过 REST 读写 Prompt 和测试用例的

8. [App.tsx](./apps/run-center/src/App.tsx)
看实验执行页面是怎么通过 tRPC 发起 run、再通过 REST 读取 run 明细的

## 12. 实操篇：把这个项目跑起来

### 12.1 环境要求

- Node.js 25
- 建议通过 `nvm` 切换版本
- 建议使用 `corepack pnpm`

### 12.2 安装依赖

```bash
source ~/.nvm/nvm.sh
nvm use 25
corepack pnpm install
```

### 12.3 初始化数据库

```bash
corepack pnpm db:setup
```

这一步会做 3 件事：

1. `prisma generate`
2. 初始化 SQLite 表结构
3. 写入 seed 数据

补充说明：

- Prisma 7 的配置放在 `prisma.config.ts`
- 表结构教学仍以 `schema.prisma` 为主
- SQLite 初始化脚本是 `server/prisma/bootstrap.ts`

### 12.4 启动项目

```bash
corepack pnpm dev
```

默认地址：

- Shell: `http://localhost:5173`
- Server: `http://localhost:3001`
- REST 健康检查: `http://localhost:3001/api/health`
- tRPC 入口: `http://localhost:3001/trpc`
- Prompt Center 资源入口: `http://localhost:7101/prompt-center.js`
- Run Center 资源入口: `http://localhost:7102/run-center.js`

补充说明：

- `7101` 和 `7102` 主要是给 qiankun 加载子应用资源用的
- 你平时直接打开的是 shell，也就是 `5173`

### 12.5 验证命令

```bash
corepack pnpm test
corepack pnpm build
```

## 13. 实操篇：建议你自己走一遍的学习路径

### 13.1 第一步：先看 seed 数据

启动项目后，先不要改代码。

先观察页面里已有的：

- Prompt 模板
- Test Case
- Runs

想一想它们分别对应数据库里的哪张表。

### 13.2 第二步：自己新建一个 Prompt 模板

例如：

- 名称：更强安抚版 Prompt
- 内容：先表达理解和抱歉，再给出下一步建议

然后思考：

- 这个动作为什么适合 REST

### 13.3 第三步：自己新建一个测试用例

例如：

- 用户问题：商品少件怎么办
- 关键词：少件、订单、客服

然后思考：

- 为什么 `expected_keywords` 很适合作为结构化字段保存

### 13.4 第四步：发起一轮 run

选一个 Prompt，勾选几个测试用例，点击“开始运行”。

观察这些变化：

1. Runs 数量有没有增加
2. Run 汇总有没有刷新
3. Run 明细有没有生成
4. 不同 Prompt 跑出来的风格有没有差异

### 13.5 第五步：切换 Prompt 再跑一轮

例如：

- 用基础版 Prompt 跑一次
- 再用安抚型 Prompt 跑一次

然后比较：

- 输出语气
- 分数变化
- 通过率变化

做到这一步，你就不只是“把页面点通了”，而是真的理解了 Harness 在干什么。

## 14. 练习题

### 14.1 基础练习

1. 给 Prompt 模板列表加分页
2. 给测试用例加按 `scenario` 筛选
3. 给 runs 列表加分页

### 14.2 进阶练习

1. 支持比较两次 run 的结果差异
2. 给 `run_items` 增加失败原因说明
3. 把评分拆成多个维度

### 14.3 工程练习

1. 给 `harnessService` 增加更多测试
2. 把前端页面拆成更清晰的组件
3. 接入真实 OpenAI-compatible provider，但保留 mock provider

## 15. 最后总结

如果这份文档只留下几个核心结论，我希望是下面这些：

1. RESTful API 先想资源，不要先想函数名
2. tRPC 更适合表达业务动作，不必和 REST 对立起来
3. 数据库设计不只是建表，更重要的是关系和约束
4. AI 应用里，Prompt 迭代最好有可重复的 Harness
5. 一个教学案例不需要做很大，但要把主链路做完整

## 16. 当前仓库已经具备什么

当前仓库已经包含：

1. 这份教学文档
2. [AGENTS.md](./AGENTS.md)
3. Prisma schema
4. SQLite 初始化脚本
5. RESTful API
6. tRPC 的核心 procedure
7. Mock provider 和 mock scorer
8. qiankun shell 和两个微前端
9. 测试、构建和一次 Midscene.js 视觉 smoke 验收

所以它现在可以被当成一个完整的学习样例来使用。

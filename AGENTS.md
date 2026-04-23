# AGENTS.md

本仓库是教学 Demo，不是生产级系统。

## 1. 目标

这个仓库的目标是用一个尽量小、但有真实意义的 AI Harness 项目，教学下面 3 个主题：

- RESTful API
- tRPC
- 数据库基础

业务主题固定为：

- AI 客服回复 Prompt Harness Lite

## 2. 开工前先做什么

任何实现前，先读 [README.md](/Users/bytedance/Projects/learning/lanshan/README.md)。

如果 README 里的数据模型、接口边界、目录结构发生变化，先更新 README，再改代码。

## 3. 范围控制

默认坚持 Lite 版，不要主动把项目做复杂。

明确不做：

- 登录注册
- 权限系统
- 真实大模型接入
- 异步任务队列
- 多模型比较
- 复杂评分系统
- 微服务拆分

## 4. 技术约束

默认技术栈：

- Node.js 25
- pnpm
- TypeScript
- Express
- tRPC
- Prisma
- SQLite
- React
- Vite
- qiankun

如果运行命令涉及 Node 版本，优先使用：

```bash
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && <command>
```

## 5. 实现原则

- 优先保证可读性，不要炫技
- REST 和 tRPC 必须共用同一层 service 逻辑
- 微前端拆分优先按业务边界，不按组件颗粒度乱拆
- 先做主链路，再做扩展功能
- 先用 mock provider，再考虑真实 provider
- 注释只写必要说明，不写废话

## 6. 数据设计原则

- 核心表先保持 4 张：`prompt_templates`、`test_cases`、`runs`、`run_items`
- 不要轻易增加表数量
- 外键、唯一约束、索引要和 README 中的设计保持一致

## 7. 测试与验证

当代码已经落地后，优先验证这些主链路：

- 创建 Prompt 模板
- 创建测试用例
- 发起一次 run
- 正确生成 run_items
- 正确返回 run summary

如果命令已经可用，改动后优先运行对应的测试、构建和类型检查。

## 8. 输出风格

- 教学仓库优先写清楚“为什么”
- 避免过度抽象
- 命名尽量直白
- 任何超出 Lite 版范围的设计，都要先确认是否真的必要

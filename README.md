# AI 客服回复 Prompt Harness Lite

这是一个教学 Demo，用一个尽量小、但有真实意义的 AI Harness 项目串起下面几个主题：

- RESTful API
- tRPC
- 数据库基础
- 微前端

业务主题固定为：AI 客服回复 Prompt Harness Lite。

## 阅读入口

- [RESTful API、tRPC 与数据库基础](./RESTful%20API、tRPC%20与数据库基础.md)
- [微前端](./微前端.md)

## 项目主链路

1. 创建 Prompt 模板
2. 创建测试用例
3. 选择模板和用例发起一次 run
4. 生成 run_items 明细
5. 返回并展示 run summary

## 技术栈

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

## 运行命令

```bash
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm install
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm db:setup
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm dev
```

## 验证命令

```bash
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm test
source ~/.nvm/nvm.sh && nvm use 25 >/dev/null && pnpm build
```

import { RunStatus } from "@prisma/client";

import { createPrismaClient } from "../src/db/client.js";

const prisma = createPrismaClient(process.env.DATABASE_URL);

async function main() {
  await prisma.runItem.deleteMany();
  await prisma.run.deleteMany();
  await prisma.testCase.deleteMany();
  await prisma.promptTemplate.deleteMany();

  const promptTemplates = await prisma.$transaction([
    prisma.promptTemplate.create({
      data: {
        name: "基础客服回复 Prompt",
        content:
          "你是一名电商客服助手。请使用礼貌、清晰、可信的语气回复用户问题，并给出下一步建议。",
        scenario: "customer_support",
      },
    }),
    prisma.promptTemplate.create({
      data: {
        name: "安抚型 Prompt",
        content:
          "你是一名擅长安抚情绪的电商客服助手。先表达理解和抱歉，再提供明确、可执行的建议。",
        scenario: "customer_support",
      },
    }),
    prisma.promptTemplate.create({
      data: {
        name: "简洁型 Prompt",
        content:
          "你是一名高效率电商客服助手。回复要简洁、直接、不绕弯，但仍需保持礼貌。",
        scenario: "customer_support",
      },
    }),
  ]);

  const testCases = await prisma.$transaction([
    prisma.testCase.create({
      data: {
        title: "退款到账咨询",
        userInput: "你好，我昨天申请退款了，大概多久到账？",
        expectedKeywords: JSON.stringify(["退款", "到账", "原路返回"]),
        scenario: "customer_support",
      },
    }),
    prisma.testCase.create({
      data: {
        title: "地址修改咨询",
        userInput: "我的收货地址填错了，现在还能改吗？",
        expectedKeywords: JSON.stringify(["地址", "修改", "订单"]),
        scenario: "customer_support",
      },
    }),
    prisma.testCase.create({
      data: {
        title: "物流停滞咨询",
        userInput: "快递两天没更新了，我现在应该怎么办？",
        expectedKeywords: JSON.stringify(["物流", "快递", "查询"]),
        scenario: "customer_support",
      },
    }),
  ]);

  await prisma.run.create({
    data: {
      promptTemplateId: promptTemplates[0].id,
      status: RunStatus.completed,
      provider: "mock",
      totalCases: testCases.length,
      passedCases: 3,
      averageScore: 86.7,
      items: {
        create: testCases.map((testCase, index) => ({
          testCaseId: testCase.id,
          outputText: [
            "您好，退款一般会在审核通过后按原路返回，大多数支付方式会在 1 到 3 个工作日内到账，您可以留意支付账户通知。",
            "您好，如果订单还没有进入发货流程，通常可以在订单页尝试修改地址；如果已经锁单，建议尽快联系人工客服协助处理。",
            "您好，建议先在物流页面查看最新轨迹；如果超过 48 小时仍未更新，可以联系快递公司或平台客服继续查询。",
          ][index]!,
          score: [88, 84, 88][index]!,
          passed: true,
        })),
      },
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });

import { describe, expect, it } from "vitest";

import { generateMockReply, scoreMockReply } from "../providers/mockHarness.js";

describe("mockHarness", () => {
  it("会根据安抚型 prompt 生成更柔和的回复", () => {
    const reply = generateMockReply(
      {
        name: "安抚型 Prompt",
        content: "请先表达理解和抱歉，再给出建议。",
      },
      {
        userInput: "我的快递一直没更新",
        expectedKeywords: ["物流", "查询"],
      },
    );

    expect(reply).toContain("很抱歉");
    expect(reply).toContain("物流");
  });

  it("会对命中关键词的回复给出较高分", () => {
    const result = scoreMockReply(
      "您好，退款会按原路返回，到账时间一般在 1 到 3 个工作日内。",
      ["退款", "原路返回", "到账"],
    );

    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.passed).toBe(true);
  });
});

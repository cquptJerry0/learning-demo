interface MockPromptTemplate {
  name: string;
  content: string;
}

interface MockTestCase {
  userInput: string;
  expectedKeywords: string[];
}

interface ScoreResult {
  score: number;
  passed: boolean;
}

function buildReplyBody(userInput: string) {
  if (userInput.includes("退款")) {
    return "退款一般会在审核通过后按原路返回，您可以关注支付账户的到账通知。";
  }

  if (userInput.includes("地址")) {
    return "如果订单还没进入发货流程，通常可以在订单页尝试修改地址；若已锁单，建议尽快联系人工客服协助处理。";
  }

  if (userInput.includes("快递") || userInput.includes("物流")) {
    return "建议您先在物流页面查看轨迹，若超过 48 小时仍未更新，可以联系快递公司或平台客服继续查询。";
  }

  return "我已经记录您的问题，建议先在订单详情页查看最新状态，如仍异常可继续联系平台客服。";
}

export function generateMockReply(
  promptTemplate: MockPromptTemplate,
  testCase: MockTestCase,
) {
  const promptText = `${promptTemplate.name} ${promptTemplate.content}`;
  const wantsEmpathy = /安抚|抱歉|理解|同理/.test(promptText);
  const wantsBrief = /简洁|直接|高效率/.test(promptText);
  const greeting = wantsEmpathy
    ? "您好，很抱歉让您久等了。"
    : "您好，";
  const baseBody = buildReplyBody(testCase.userInput);
  const keywordTail =
    testCase.expectedKeywords.length === 0
      ? ""
      : `本次回复会重点覆盖：${testCase.expectedKeywords.join("、")}。`;

  if (wantsBrief) {
    return `${greeting}${baseBody}`;
  }

  return `${greeting}${baseBody}${keywordTail}如果您愿意，我也可以继续帮您确认下一步。`;
}

export function scoreMockReply(
  outputText: string,
  expectedKeywords: string[],
): ScoreResult {
  const lowered = outputText.toLowerCase();
  const greetingScore = /您好|你好|抱歉|理解您/.test(outputText) ? 25 : 10;
  const matchedKeywordCount = expectedKeywords.filter((keyword) =>
    lowered.includes(keyword.toLowerCase()),
  ).length;
  const keywordScore =
    expectedKeywords.length === 0
      ? 45
      : Math.round((matchedKeywordCount / expectedKeywords.length) * 45);
  const lengthScore =
    outputText.length <= 120 ? 20 : outputText.length <= 180 ? 10 : 0;
  const totalScore = Math.min(100, greetingScore + keywordScore + lengthScore);

  return {
    score: totalScore,
    passed: totalScore >= 70,
  };
}

// AI 连通性测试：调用内置 AI（DeepSeek v4 pro），验证模型可用。
function handler(req) {
  const res = atomhouse.ai.agent({
    messages: [{ role: 'user', content: '请只回复：药安心 AI 已就绪' }],
    max_steps: 1,
    readonly: true,
    thinking: 'off',
    max_tokens: 64,
  });
  return res;
}

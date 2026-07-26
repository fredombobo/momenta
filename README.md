# Momenta凝刻

用语言冻结一个瞬间，AI 生成专属的「记忆投射物」与诗意解读。

**Slogan**：每个瞬间都值得被冻结

## 功能

- 描述瞬间（最多 500 字）
- 选择情绪（最多 3 个，按 id 契约传给后端）
- DeepSeek 分析品类与解读 + SiliconFlow / Qwen-Image 生图
- 记忆卡片预览、html2canvas 导出、分享

## 本地开发

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

### 环境变量

在项目根目录创建 `.env.local`（勿提交仓库）：

```env
DEEPSEEK_API_KEY=你的密钥
SILICONFLOW_API_KEY=你的密钥
```

缺少任一 Key 时自动进入 **Mock 模式**（随机示例图 + 示例解读）。

## API 契约

`POST /api/generate`

```json
{
  "text": "那个傍晚的风……",
  "emotions": ["calm", "nostalgic"]
}
```

- `emotions` 为情绪 **id**（也兼容中文 label，服务端会 normalize）
- 成功返回：`imageUrl`、`category`、`interpretation`、`emotionColor`、`timestamp`、`prompt`
- 失败返回：`{ "error": "...", "code": "..." }`（如 `EMPTY_TEXT` / `RATE_LIMIT` / `LLM_FAIL`）
- 简易限流：同 IP 约 8 次/分钟

## 相关端

| 端 | 路径 |
|----|------|
| Web（本仓库） | `E:\Qoder\momenta` |
| 微信小程序 | `E:\Qoder\momenta-miniprogram` |
| 鸿蒙 | `E:\Qoder\momenta-harmony` |

## 脚本

```bash
npm run dev    # 开发
npm run build  # 构建
npm run start  # 生产启动
npm run lint   # ESLint
```

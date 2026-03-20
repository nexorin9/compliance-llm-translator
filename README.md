# Compliance LLM Translator

医院等级评审标准/飞行检查清单翻译工具 — 将监管条款转换为通俗语言版本，帮助一线员工理解合规要求及其违规后果。

## 功能特性

- 支持 PDF、TXT、Markdown 格式的合规文件
- 智能分块和条款提取
- LLM 翻译为通俗语言
- 输出 Markdown/HTML 格式报告
- 彩色控制台输出

## 技术栈

- TypeScript + Node.js
- Commander.js (CLI)
- OpenAI API (LLM)
- pdf-parse (PDF 解析)

## 安装

```bash
npm install
```

## 配置

创建 `.env` 文件：

```
OPENAI_API_KEY=your-api-key-here
```

## 使用方法

```bash
# 读取 Markdown 文件并输出到控制台
npm run start -- --input data/sample-compliance.md

# 输出到文件
npm run start -- --input data/sample-compliance.md --output result.md

# 指定模型
npm run start -- --input data/sample-compliance.md --model gpt-4o

# 指定 API Key
npm run start -- --input data/sample-compliance.md --api-key your-key
```

## 构建

```bash
npm run build
```

## 项目结构

```
compliance-llm-translator/
├── src/
│   ├── cli.ts         # CLI 入口
│   ├── file-reader.ts # 文件读取
│   ├── text-parser.ts # 文本解析
│   ├── llm-client.ts  # LLM API
│   ├── translator.ts  # 翻译逻辑
│   ├── formatter.ts    # 输出格式化
│   └── index.ts       # 主入口
├── data/
│   └── sample-compliance.md  # 示例文件
├── .gitignore
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 许可证

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

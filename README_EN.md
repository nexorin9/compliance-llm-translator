# Compliance LLM Translator

Hospital grade evaluation standards / flight inspection checklist translation tool — converts regulatory clauses into plain language versions to help frontline staff understand compliance requirements and their violation consequences.

## Features

- Supports PDF, TXT, and Markdown format compliance documents
- Intelligent chunking and clause extraction
- LLM translation into plain language
- Output Markdown/HTML format reports
- Colorful console output

## Tech Stack

- TypeScript + Node.js
- Commander.js (CLI)
- OpenAI API (LLM)
- pdf-parse (PDF parsing)

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file:

```
OPENAI_API_KEY=your-api-key-here
```

## Usage

```bash
# Read Markdown file and output to console
npm run start -- --input data/sample-compliance.md

# Output to file
npm run start -- --input data/sample-compliance.md --output result.md

# Specify model
npm run start -- --input data/sample-compliance.md --model gpt-4o

# Specify API Key
npm run start -- --input data/sample-compliance.md --api-key your-key
```

## Build

```bash
npm run build
```

## Project Structure

```
compliance-llm-translator/
├── src/
│   ├── cli.ts         # CLI entry point
│   ├── file-reader.ts # File reading
│   ├── text-parser.ts # Text parsing
│   ├── llm-client.ts  # LLM API
│   ├── translator.ts  # Translation logic
│   ├── formatter.ts    # Output formatting
│   └── index.ts       # Main entry point
├── data/
│   └── sample-compliance.md  # Sample file
├── .gitignore
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

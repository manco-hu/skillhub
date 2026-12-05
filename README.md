# Skillhub

通过职业访谈，把工作经验整理成 Agent 可用的 `SKILL.md`文件。

## 本地运行

需要 Git 和 Node.js 22+，无需安装依赖。

```sh
git clone https://github.com/manco-hu/skillhub.git
cd skillhub
node scripts/dev.mjs
```

打开 [http://127.0.0.1:4180](http://127.0.0.1:4180)，使用时保持终端开启。按 `Ctrl+C` 停止。

## 试用与导出

1. 点「试用示例模式」免费体验，或选择 DeepSeek / OpenAI 并输入自己的 API Key。真实模式会将访谈内容发送给所选模型服务并产生 API 用量。
2. 选择或填写职业，回答逐轮追问，最多 10 问。也可以提前结束并生成 Skill。
3. 下载 `SKILL.md` 或 ZIP。解压 ZIP 后，将整个技能文件夹放进你的 Agent 指定的技能目录。

## Attentions

1.当前只能在用户本地端使用，未真正上线。

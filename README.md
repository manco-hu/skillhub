# Humanskill v0.23.0 · 员工岗位经验工作台

![Humanskill 源码发布标识：HSA-023-GUIDED](assets/brand/source-watermark.svg)

把员工很难写成 SOP 的判断过程记录下来，和真实材料核对，再沉淀成可复用的岗位 Agent。日常办公、编程和分步交付仍从同一个对话工作台进入。

**发布标识：`HSA-023-GUIDED`** · 项目仓库：`spwkyousuke/humanskill` · [版本说明](docs/GUIDED_INTERVIEW_0.23_ZH.md) · [来源与版权声明](NOTICE.md)

## 这个版本改了什么

| 功能 | 能做什么 | 边界 |
| --- | --- | --- |
| 逐轮岗位访谈 | 一轮一问，按回答中的线索优先追问取舍、反例、交接或验收；适用售后、项目协调、带教等没有唯一答案的工作 | 题库上限 7 个主题。离线用本机规则调整顺序；可让已配置模型选下一个主题，不让模型代写员工回答 |
| 免 Key 示例 | 用虚构电商案例体验对话和下载 | 示例没有入库按钮，不调用模型，也不用于评估真实岗位能力 |
| 保存案例 | 保存员工授权后的原回答，可附独立的脱敏工单或产物摘录 | 新记录是**待蒸馏**，不是已验证事实；人工核对后才能作为学习材料 |
| 导出技能草稿 | 整理适用条件、步骤、边界和验收，下载带水印的 `SKILL.md` 或技能 ZIP | 默认不抄入真实访谈，可主动提取短句后改写；不授予权限、替代评审或自动发布 |
| 原工作台 | 保留预设/员工 Agent 推荐、顺序协作、附件、编程和深度交付；订单对账仍是预设 Agent | 对账只标出金额、币种、漏单和重复等差异，不会自动改账；代码运行与 C++ 编译需要适用的隔离环境 |

## 第一次使用：先用虚构案例试一遍

1. 打开 **员工蒸馏 → 工作采集 → 逐轮岗位访谈**，点 **免 Key 体验虚构示例**。
2. 每轮自己回答或点 **用虚构示例回答**。也可以先看下方技能草稿并人工核对下载。
3. 真正采集员工经验时，先在「员工与同意」建档授权，再选择该员工开始真实访谈。可选用当前模型辅助追问；默认不把访谈发送给云端。
4. 将记录保存为待蒸馏案例，进入「蒸馏评审」核对真实产物。非规则岗位建议补两件以上不同情境的案例及真实反例；能力通过审核、启用并确认许可后，再用 **社区 Agent 名片** 预览和转发。

**隐私提示**：如果明确勾选本轮云模型辅助，岗位名和已回答内容会发送给当前云服务；员工云授权和逐轮确认缺一不可。真实访谈的预览和导出没有完整脱敏能力，请先去掉客户或员工标识与内部秘密。未入库的访谈不会作为历史记录保存。

## 从源码本地运行

需要 Python 3.11+。以下使用 Windows PowerShell；后台和前台分别保持在两个终端里运行。先进入**源码根目录**：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

另开一个终端，在同一目录启动前端：

```powershell
.\.venv\Scripts\python.exe -m streamlit run streamlit_entry.py --server.address 127.0.0.1 --server.port 8501
```

打开本机端口 `127.0.0.1:8501`。默认配置用于个人本机试用，不要直接暴露到互联网。若自设后端 `API_KEY`，请在前端连接设置中填入同样的值。Linux/macOS 可将命令中的虚拟环境解释器改为 `.venv/bin/python`。真实模型或容器执行按需配置，不是访谈试用前提。

## 整体结构与验证

- `app/`：FastAPI、员工授权、蒸馏、学习、执行与社区 API；SQLite / PostgreSQL。
- `frontend/`：Streamlit 员工蒸馏、逐轮访谈、对话工作台及社区。
- `examples/`：示例输入；`scripts/verify_023.py`：访谈、授权及导出自动化测试。
- 运行访谈、对话工作台和旧版跨案例回归：`python -m unittest scripts.verify_023 scripts.verify_022 scripts.verify_019`。
- 校验源码交付文件：`python scripts/source_provenance.py --check`。校验和用于核对文件版本，不是数字签名，也不能阻止复制。

更多：[v0.22 对话工作台](docs/CONVERSATION_0.22_ZH.md) · [岗位方法和社区名片](docs/CARD_METHODS_0.19_ZH.md) · [附件和对账](docs/ATTACHMENTS_0.20_ZH.md) · [旧版完整 README（历史参考）](README.v0.22.md)。

---

Humanskill · v0.23.0 · HSA-023-GUIDED · github.com/spwkyousuke/humanskill

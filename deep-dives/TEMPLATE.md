<!--
Deep Dive Template for Embodied AI × World Models Atlas
=======================================================
Adding a new Deep Dive takes 3 steps:
  1. Copy this file to `deep-dives/<CATEGORY>/<ModelSlug>_Deep_Dive.md`
     where <CATEGORY> is one of: SURVEY | VLA | WM | WAM
  2. Put optional cropped figures in `deep-dives/figures/<slug>/`
     and optional offline SVG/HTML diagrams in `deep-dives/<CATEGORY>/<slug>-diagrams/`
  3. Run `node scripts/build.mjs && node scripts/check-links.mjs`
     Your deep dive is automatically discovered into:
       - data/deep-dives-registry.json
       - deep-dives.html & deep-dives.zh.html (interactive catalog)
       - reader.html & reader.zh.html (in-browser Markdown + figure reader)
-->

# <Model / Survey Name> 深度解析（中文标题副标题）

> **论文标题**：*Full Paper Title*  
> **作者与机构**：Authors (Affiliations)  
> **发布时间**：YYYY-MM-DD ｜ **arXiv**：[`arXiv:YYMM.NNNNNv1`](https://arxiv.org/abs/YYMM.NNNNN) ｜ **代码仓库**：[`owner/repo`](https://github.com/owner/repo)（或 闭源）  
> **所属方向**：`VLA` / `WM` / `WAM` / `SURVEY`

---

## 1. 一页核心结论

- **一句话主旨**：...
- **核心贡献**：...
- **适用边界与局限**：...

---

## 2. 问题背景与核心动机

> 区分【论文事实】与【背景补充 / 工程启示】，标明章节、图号与物理 PDF 页码。

---

## 3. 模型架构与核心机制

![架构原图](../figures/<slug>/fig01_overview.png)

*原图来源：Author et al., arXiv:YYMM.NNNNNv1, Fig. 1, PDF 第 P 页。*

---

## 4. 关键公式与训练 / 推理流程

---

## 5. 实验结果、消融与局限边界

| Benchmark | Metric | Baseline | This Method | 备注与评测口径 |
|---|---|---:|---:|---|
| ... | ... | ... | ... | ... |

---

## 6. 同类横向对比与工程选型启示

---

## 7. 原文图表索引与参考文献

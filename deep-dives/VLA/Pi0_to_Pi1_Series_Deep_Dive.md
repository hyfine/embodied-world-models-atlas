# π₀ ~ π₁ 系列全景深度解析（Physical Intelligence VLA 六代演进全史）

> **交互式双语 HTML 深度报告（强烈推荐在线直读，支持「中文 / English」一键切换与 27 张原图点击放大）**：  
> 👉 [**打开 π₀ ~ π₁ 双语交互 HTML 讲解报告 →**](./Pi0_to_Pi1_Series_Deep_Dive.html)（[English View](./Pi0_to_Pi1_Series_Deep_Dive.html?lang=en)）
>
> **覆盖核心文献**：Physical Intelligence 2024.10 — 2026.12 全部 **10 篇**一手论文与技术报告（$\pi_0$ `2410.24164` · $\pi_0$-FAST `2501.09747` · $\pi_{0.5}$ `2504.16054` · Knowledge Insulation `2505.23705` · RTC `2506.07339` / `2512.05964` · $\pi^*_{0.6}$ RECAP `2511.14759` · MEM `2603.03596` · $\pi_{0.7}$ `2604.15483` · **$\pi_1$ `pi1.pdf`**）  
> **独立专题联动**：$\pi_1$ 全量 12 图独立深度精读详见 [**`Pi1_ActionNative_Deep_Dive.md`**](./Pi1_ActionNative_Deep_Dive.md)  
> **发布时间**：2026-12-25 ｜ **核心 arXiv**：[`2410.24164`](https://arxiv.org/abs/2410.24164) · [`2511.14759`](https://arxiv.org/abs/2511.14759) · [`2604.15483`](https://arxiv.org/abs/2604.15483) · [`pi1.pdf`](https://www.pi.website/download/pi1.pdf) ｜ **所属方向**：`VLA`

---

## 1. Overview 演进路线与核心结论

- **一句话主旨**：在 2024 年 10 月至 2026 年 12 月的 26 个月内，Physical Intelligence 通过 **$\pi_0 \to \pi_0\text{-FAST} \to \pi_{0.5}\text{ (+ KI)} \to \pi_{0.6}\text{ / }\pi^*_{0.6}\text{ (RECAP + RTC + MEM)} \to \pi_{0.7} \to \pi_1$** 六代跃迁，依次攻克了**高频连续灵巧控制、离散语义快训、真实陌生家庭开放泛化、真机强化学习自我进化与双尺度长程记忆、世界模型子目标加持下的开箱组合泛化**，并最终在 **$\pi_1$** 彻底告别“微调现成 VLM”，以**动作原生多模态预训练（Action-Native Pre-Training）+ 非对称训练期视频世界模型 + 并行 Value 专家 + 任务/运动双层异步具身推理**将 50% 物理任务视界拉升 10.6× 至 **6 分 53 秒**。

![π1 三专家 MoT 核心架构全景](../figures/pi1/fig03_pi1_architecture.png)
*原图来源：Physical Intelligence, $\pi_1$ ([`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=4)), Fig. 3, PDF 第 4 页（纯语言 Qwen3-8B 初始化骨干 + 从零训 NaViT ViT-g/16 + Joint Action & Video Generation Expert + 并行 V/Q Value Expert）。*

---

## 2. 六代版本全景速览

| 版本 | 发布与论文 | 要解决的核心痛点 | 整体架构与规模 | 训练数据与方法亮点 | 推理流程与标志表现 | 核心不足 |
|---|---|---|---|---|---|---|
| **$\pi_0$** | 2024-10 · [`2410.24164`](https://arxiv.org/abs/2410.24164) | 256-bin 自回归慢且多模态连续精度差 | PaliGemma 3B + 311M MoT Flow Expert | 1万小时（7构型/68任务）+ OXE；OT-CFM + Beta(1.5,1) | Prefix 1次 KV Cache + 10步欧拉，50Hz 叠衣/收桌 | Flow 预训慢；随机 Expert 梯度侵蚀 VLM；陌生家庭泛化弱 |
| **$\pi_0$-FAST** | 2025-01 · [`2501.09747`](https://arxiv.org/abs/2501.09747) | 高频动作自回归坍塌 & Flow 训得慢 | 纯 PaliGemma 3B 单专家 | 1M 轨迹拟合通用 FAST+（DCT+量化+BPE），**训练提速 5×** | 串行解码 + IDCT；DROID 跨校园零样本，但耗时 ~750ms | 自回归延迟高，不适合 50Hz 反应式闭环 |
| **$\pi_{0.5}$ + KI** | 2025-04/05 · [`2504.16054`](https://arxiv.org/abs/2504.16054) · [`2505.23705`](https://arxiv.org/abs/2505.23705) | 全新陌生家庭长程泛化 & VLM 知识遗忘 | PaliGemma 3B + 311M `adaRMSNorm` MoT + 文本离散状态 | 6路异构数据；280k FAST 预训 → 80k **KI 停梯度**后训 | 同模型先吐子任务 CoT，再 10 步 Flow 输出 50Hz 动作 | 纯 BC 上限；单帧无记忆；高延迟切换顿挫 |
| **$\pi_{0.6}$ / $\pi^*_{0.6}$ (RECAP + RTC + MEM)** | 2025-06→2026-03 · [`2511.14759`](https://arxiv.org/abs/2511.14759) · [`2506.07339`](https://arxiv.org/abs/2506.07339) · [`2603.03596`](https://arxiv.org/abs/2603.03596) | 突破纯模仿上限、消除停顿、15分钟记忆 | **Gemma 3 4B** (`448²`) + **860M** Flow Expert + 670M Value VLM + MEM ViT | **RECAP** 分布价值 + 优势条件 RL + DAgger 纠偏；**MEM** 双尺度记忆 | **吞吐 >2×、失败率 ~0.5×**；**RTC** 消除顿挫；MEM 32%→72% | 高难任务需逐项做专属 RL 微调；难吞未筛次优数据 |
| **$\pi_{0.7}$** | 2026-04 · [`2604.15483`](https://arxiv.org/abs/2604.15483) | 免微调开箱组合泛化与可控物理智能体 | **5B VLA** + **14B BAGEL 世界模型** + Train-Time RTC | 吞入次优/失败轨迹 + RL 轨迹 + 人类视频；元数据 + 子目标图 + 模态 Dropout | 14陌生厨房 **~87%**；UR5e 零样本叠衣追平 Top 2% 人类；实时口头教学 | 闭源；14B 外挂 WM 需 4×H100 (1.25s)；50% 视界仅 39s |
| **$\pi_1$** | **2026-12** · [`pi1.pdf`](https://www.pi.website/download/pi1.pdf) | 告别现成 VLM 天花板、消除外挂 WM 延迟、突破分钟级长程自主 | **纯文本 Qwen3-8B** + **从零训 NaViT ViT-g/16** + **Joint Action/Video Expert** + **并行 V/Q Value Expert** | **Action-Native** 从第1天动作接地视觉(图文+动作ℓ1/对比+3D深度/法线/分割) + 非对称训练期视频 CFM + 连续分位数 $q\in[0,1]$ | 任务级(1–2s)+运动级(~250ms)+DFlash (**77ms**)；**50% 视界 6分53秒 (10.6× π₀.₇)** · 30.6次/h · 2新真机零样本 **95%** | 完全闭源(Pi API Beta)；20–30分钟超难任务仍需任务族微调；无原生力触觉 |

---

## 3. 完整双语分章精讲与 27 张原论文插图

完整教科书级分章解析（涵盖 $\pi_0 \sim \pi_1$ 六代，每代严格按 **7 个技术子节**展开，支持**中英一键切换**与全屏点击放大）请直接阅读交互式 HTML 报告：

- 🌐 [**Pi0_to_Pi1_Series_Deep_Dive.html（中文默认 / 可切换 EN）**](./Pi0_to_Pi1_Series_Deep_Dive.html)
- 📘 [**$\pi_1$ 独立全量精读：Pi1_ActionNative_Deep_Dive.md**](./Pi1_ActionNative_Deep_Dive.md)

### 新增 $\pi_1$ 核心原图速览（第 20–27 张；前 19 张 $\pi_0 \sim \pi_{0.7}$ 原图均已保留在 HTML 报告内）

20. **$\pi_1$ 物理任务视界与吞吐量跨代跃迁**：![π1 视界总览](../figures/pi1/fig01_horizon_overview.png)
21. **$\pi_1$ 三专家 MoT 整体架构**：![π1 架构](../figures/pi1/fig03_pi1_architecture.png)
22. **$\pi_1$ 任务级 + 运动级双层异步具身推理**：![π1 双层推理](../figures/pi1/fig04_multilevel_reasoning.png)
23. **$\pi_1$ 600+ 小时 / 10,000+ 回合四大定量曲线**：![π1 曲线](../figures/pi1/fig07_horizon_throughput_curves.png)
24. **$\pi_1$ 六大 10–30 分钟高难真实任务对比**：![π1 六大任务](../figures/pi1/fig11_six_long_horizon_tasks.png)
25. **$\pi_1$ 8 仿真 + 2 真机未见构型零样本迁移**：![π1 跨本体](../figures/pi1/fig13_cross_embodiment_zeroshot.png)
26. **$\pi_1$ 五大核心组件控制变量消融**：![π1 消融](../figures/pi1/fig17_ablations.png)
27. **$\pi_1$ 自研 ViT-g/16 冻结表征探针实测**：![π1 ViT 探针](../figures/pi1/fig16_vit_probes.png)

---

## 4. 一手论文书架归档（全部 10 篇 PDF）

- `papers/EAI-2/241031_π0_...pdf` — [`arXiv:2410.24164v4`](https://arxiv.org/pdf/2410.24164v4)
- `papers/EAI-2/250116_π0-FAST_...pdf` — [`arXiv:2501.09747v1`](https://arxiv.org/pdf/2501.09747v1)
- `papers/EAI-2/250422_π0.5_...pdf` — [`arXiv:2504.16054v1`](https://arxiv.org/pdf/2504.16054v1)
- `papers/Pi_Series/250529_KnowledgeInsulation_Knowledge_Insulating_VLA_Models.pdf` — [`arXiv:2505.23705`](https://arxiv.org/pdf/2505.23705)
- `papers/Pi_Series/250609_RTC_Real_Time_Execution_of_Action_Chunking_Flow_Policies.pdf` — [`arXiv:2506.07339`](https://arxiv.org/pdf/2506.07339)
- `papers/Pi_Series/251118_Pi0.6_Star_RECAP_A_VLA_That_Learns_From_Experience.pdf` — [`arXiv:2511.14759`](https://arxiv.org/pdf/2511.14759)
- `papers/Pi_Series/251205_RTC_TrainingTime_Action_Conditioning_for_Efficient_RTC.pdf` — [`arXiv:2512.05964`](https://arxiv.org/pdf/2512.05964)
- `papers/Pi_Series/260304_MEM_Multi_Scale_Embodied_Memory_for_VLA.pdf` — [`arXiv:2603.03596`](https://arxiv.org/pdf/2603.03596)
- `papers/Pi_Series/260416_Pi0.7_A_Steerable_Generalist_Robotic_Foundation_Model.pdf` — [`arXiv:2604.15483`](https://arxiv.org/pdf/2604.15483)
- `papers/Pi_Series/261216_Pi1_Action_Native_Pre_Training_for_Long_Horizon_Reasoning_and_Dexterous_Control.pdf` — [`pi1.pdf`](https://www.pi.website/download/pi1.pdf) + [`Official Blog`](https://www.pi.website/blog/pi1)

# π₀ ~ π₀.₇ 系列全景深度解析（Physical Intelligence VLA 演进全史）

> **交互式双语 HTML 深度报告（强烈推荐在线直读，支持「中文 / English」一键切换与原图点击放大）**：  
> 👉 [**打开 π₀ ~ π₀.₇ 双语交互 HTML 讲解报告 →**](./Pi0_to_Pi07_Series_Deep_Dive.html)（[English View](./Pi0_to_Pi07_Series_Deep_Dive.html?lang=en)）
>
> **覆盖核心文献**：Physical Intelligence 2024.10 — 2026.04 全部 9 篇一手论文（$\pi_0$ `2410.24164` · $\pi_0$-FAST `2501.09747` · $\pi_{0.5}$ `2504.16054` · Knowledge Insulation `2505.23705` · RTC `2506.07339` / `2512.05964` · $\pi^*_{0.6}$ RECAP `2511.14759` · MEM `2603.03596` · $\pi_{0.7}$ `2604.15483`）  
> **发布时间**：2026-12-23 ｜ **核心 arXiv**：[`2410.24164`](https://arxiv.org/abs/2410.24164) · [`2511.14759`](https://arxiv.org/abs/2511.14759) · [`2604.15483`](https://arxiv.org/abs/2604.15483) ｜ **所属方向**：`VLA`

---

## 1. Overview 演进路线与核心结论

- **一句话主旨**：在 2024 年 10 月至 2026 年 4 月的 18 个月内，Physical Intelligence 通过 **$\pi_0 \to \pi_0\text{-FAST} \to \pi_{0.5}\text{ (+ KI)} \to \pi_{0.6}\text{ / }\pi^*_{0.6}\text{ (RECAP + RTC + MEM)} \to \pi_{0.7}$** 五代跃迁，依次攻克了**高频连续灵巧控制、离散语义快训、真实陌生家庭开放泛化、真机强化学习自我进化与双尺度长程记忆、以及世界模型子目标加持下的开箱即用组合泛化**五大核心瓶颈。

![π0.7 5B 通用可控基座架构全景](../figures/pi_series/fig11_pi07_architecture.png)
*原图来源：Physical Intelligence, $\pi_{0.7}$ ([`arXiv:2604.15483v2`](https://arxiv.org/pdf/2604.15483v2#page=4)), Fig. 2, PDF 第 4 页（5B VLA = 4B Gemma 3 VLM + MEM 视频历史编码器 + 860M `adaRMSNorm` Flow 专家 + 14B BAGEL 世界模型子目标图）。*

---

## 2. 五代版本九维全景速览

| 版本 | 发布与论文 | 要解决的核心痛点 | 整体架构与规模 | 训练数据与方法亮点 | 推理流程与标志表现 | 核心不足 |
|---|---|---|---|---|---|---|
| **$\pi_0$** | 2024-10 · [`2410.24164`](https://arxiv.org/abs/2410.24164) | 256-bin 自回归慢且多模态连续精度差 | PaliGemma 3B + 311M MoT Flow Expert | 1万小时（7构型/68任务）+ OXE；OT-CFM + Beta(1.5,1) 偏高噪采样 | Prefix 1次 KV Cache + 10步欧拉积分，50Hz 叠衣/收桌 | Flow 预训收敛慢；随机 Expert 梯度侵蚀 VLM 语义；陌生家庭泛化弱 |
| **$\pi_0$-FAST** | 2025-01 · [`2501.09747`](https://arxiv.org/abs/2501.09747) | 高频动作自回归退化为“复制上一帧”捷径 & Flow 训得慢 | 纯 PaliGemma 3B 单专家（无 Expert） | 1M 轨迹拟合通用 FAST+（DCT+量化+BPE），纯交叉熵，**训练提速 5×** | 串行解码 + BPE/IDCT；首个 DROID 跨校园零样本，但耗时 ~750ms | 自回归延迟过高，无法直接用于 50Hz 实时反应式控制 |
| **$\pi_{0.5}$ + KI** | 2025-04/05 · [`2504.16054`](https://arxiv.org/abs/2504.16054) · [`2505.23705`](https://arxiv.org/abs/2505.23705) | 全新陌生真实家庭 10–15 分钟长程泛化 & VLM 知识遗忘 | PaliGemma 3B + 311M `adaRMSNorm` MoT + 文本离散状态 | 6路异构数据（MM/ME/CE/HL/WD/VI）；280k FAST预训 → 80k **Knowledge Insulation** 停梯度联合后训 | 同模型先吐高层子任务 CoT，再 10 步 Flow 生成 50Hz 底层动作 | 纯 BC 模仿上限；无历史视觉记忆；高延迟下动作块切换顿挫 |
| **$\pi_{0.6}$ / $\pi^*_{0.6}$ (RECAP + RTC + MEM)** | 2025-06→2026-03 · [`2511.14759`](https://arxiv.org/abs/2511.14759) · [`2506.07339`](https://arxiv.org/abs/2506.07339) · [`2603.03596`](https://arxiv.org/abs/2603.03596) | 突破纯模仿上限、消除推理停顿、赋予 15 分钟长程记忆 | **Gemma 3 4B** (`448²`, ≤4相机) + **860M** Flow Expert + 分布价值 VLM + MEM ViT | **RECAP**：分布价值函数 + 优势条件提取 + 真机自主 rollout 与人类在线纠偏；**MEM** 双尺度记忆 | **吞吐翻倍（>2×）、失败率减半（~2×）**；**RTC** 消除顿挫；MEM 将厨房进度 32%→72% | 高难任务仍需逐项做专属 RL 微调（Specialist），难以吞并海量未筛次优数据 |
| **$\pi_{0.7}$** | 2026-04 · [`2604.15483`](https://arxiv.org/abs/2604.15483) | 实现免微调、开箱即用的组合泛化与可控通用物理智能体 | **5B VLA**（Gemma3 4B + MEM ViT + 860M Expert + Training-Time RTC）+ **14B BAGEL 世界模型** | 全面吞入**次优/失败轨迹**、$\pi^*_{0.6}$ RL 轨迹、人类第一视角视频与网页数据；元数据 + 子目标图 + 模态 Dropout | 14个陌生厨房场景 **~87%**（vs $\pi_{0.6}$ 54% / $\pi_{0.5}$ 28%）；免微调媲美咖啡 RL 专家；UR5e 零样本叠衣 + 实时语言教学 | 权重闭源；14B 世界模型系统开销大；RGB 子目标缺乏力觉/触觉反馈 |

---

## 3. 各版本分章精讲与全部 19 张原论文插图

完整教科书级分章解析（每代独立展开 **7 个技术子节**：核心痛点 / 数据配方与标注 / 整体架构与张量机制 / 训练过程与目标公式 / 推理部署与延迟拆解 / 核心实验与消融 / 局限与失效模式，支持**中英一键切换**与全屏点击放大）请直接阅读交互式 HTML 报告：

- 🌐 [**Pi0_to_Pi07_Series_Deep_Dive.html（中文默认 / 可切换 EN）**](./Pi0_to_Pi07_Series_Deep_Dive.html)

### 核心原论文图集预览（共 19 张）

1. **$\pi_0$ MoT 流匹配架构**：![π0 架构](../figures/pi_series/fig01_pi0_architecture.png)
2. **$\pi_0$ 开箱即用真机基座实测**：![π0 实测](../figures/pi_series/fig14_pi0_outofbox_results.png)
3. **$\pi_0$-FAST 频域动作分词管线**：![FAST 管线](../figures/pi_series/fig02_fast_pipeline.png)
4. **$\pi_0$-FAST vs Naive / FSQ 跨基准对比**：![FAST 对比](../figures/pi_series/fig15_fast_tokenizers_bench.png)
5. **$\pi_{0.5}$ 两阶段混合训练与分层 CoT**：![π0.5 两阶段训练](../figures/pi_series/fig03_pi05_two_stage.png)
6. **$\pi_{0.5}$ 六路异构数据共训体系**：![π0.5 异构数据](../figures/pi_series/fig04_pi05_heterogeneous_data.png)
7. **$\pi_{0.5}$ 陌生真实家庭对比实测**：![π0.5 家庭对比](../figures/pi_series/fig16_pi05_model_comparison.png)
8. **Knowledge Insulation 停梯度知识绝缘**：![Knowledge Insulation](../figures/pi_series/fig05_knowledge_insulation.png)
9. **RTC 异步实时动作块衔接**：![RTC](../figures/pi_series/fig06_rtc_async_chunking.png)
10. **$\pi^*_{0.6}$ RECAP 真实经验强化学习闭环**：![RECAP 闭环](../figures/pi_series/fig07_pi06_recap_loop.png)
11. **$\pi^*_{0.6}$ 多任务分布价值函数实时纠错可视化**：![RECAP 价值函数](../figures/pi_series/fig08_pi06_value_function.png)
12. **$\pi^*_{0.6}$ 吞吐量翻倍实测对比**：![RECAP 吞吐量](../figures/pi_series/fig09_pi06_throughput_success.png)
13. **MEM 双尺度记忆（短期视频编码器 + 长期语言摘要）**：![MEM 双尺度记忆](../figures/pi_series/fig10_mem_dual_memory.png)
14. **MEM 上下文内失败自适应（夹筷子 +11% / 开冰箱 +62%）**：![MEM 自适应](../figures/pi_series/fig17_mem_incontext_adapt.png)
15. **$\pi_{0.7}$ 5B VLA + 14B BAGEL 世界模型架构**：![π0.7 架构](../figures/pi_series/fig11_pi07_architecture.png)
16. **$\pi_{0.7}$ 多模态细粒度 Prompt（子任务 + 元数据 + 子目标图）**：![π0.7 多模态 Prompt](../figures/pi_series/fig12_pi07_multimodal_prompt.png)
17. **$\pi_{0.7}$ 开箱即用灵巧度追平/超越 $\pi^*_{0.6}$ RL 专家**：![π0.7 开箱即用](../figures/pi_series/fig18_pi07_outofbox_dexterity.png)
18. **$\pi_{0.7}$ 在 14 个陌生真实环境中的指令跟随跃升**：![π0.7 陌生环境对比](../figures/pi_series/fig13_pi07_novel_envs.png)
19. **$\pi_{0.7}$ 次优数据正向 Scaling 与任务多样性消融**：![π0.7 Scaling](../figures/pi_series/fig19_pi07_scaling_suboptimal.png)

---

## 4. 一手论文书架归档（`papers/EAI-2/` & `papers/Pi_Series/`）

- `papers/EAI-2/241031_π0_...pdf` — [`arXiv:2410.24164v4`](https://arxiv.org/pdf/2410.24164v4)
- `papers/EAI-2/250116_π0-FAST_...pdf` — [`arXiv:2501.09747v1`](https://arxiv.org/pdf/2501.09747v1)
- `papers/EAI-2/250422_π0.5_...pdf` — [`arXiv:2504.16054v1`](https://arxiv.org/pdf/2504.16054v1)
- `papers/Pi_Series/250529_KnowledgeInsulation_Knowledge_Insulating_VLA_Models.pdf` — [`arXiv:2505.23705`](https://arxiv.org/pdf/2505.23705)
- `papers/Pi_Series/250609_RTC_Real_Time_Execution_of_Action_Chunking_Flow_Policies.pdf` — [`arXiv:2506.07339`](https://arxiv.org/pdf/2506.07339)
- `papers/Pi_Series/251118_Pi0.6_Star_RECAP_A_VLA_That_Learns_From_Experience.pdf` — [`arXiv:2511.14759`](https://arxiv.org/pdf/2511.14759)
- `papers/Pi_Series/251205_RTC_TrainingTime_Action_Conditioning_for_Efficient_RTC.pdf` — [`arXiv:2512.05964`](https://arxiv.org/pdf/2512.05964)
- `papers/Pi_Series/260304_MEM_Multi_Scale_Embodied_Memory_for_VLA.pdf` — [`arXiv:2603.03596`](https://arxiv.org/pdf/2603.03596)
- `papers/Pi_Series/260416_Pi0.7_A_Steerable_Generalist_Robotic_Foundation_Model.pdf` — [`arXiv:2604.15483`](https://arxiv.org/pdf/2604.15483)

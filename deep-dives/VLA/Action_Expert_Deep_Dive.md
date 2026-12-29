# Action Expert（动作专家）完全工程与架构精讲：作用、七大族类、逐层模块剖析、输入输出、数据格式、Loss 与多阶段训练配方

> **专题定位**：面向具身智能 VLA / WAM 算法与系统工程师的 **Action Expert（动作专家）教科书级专项解剖手册**。如果说本目录的 [`Embodied_Action_Expert_Architectures_Deep_Dive.md`](./Embodied_Action_Expert_Architectures_Deep_Dive.md) 侧重“六代宏观架构演化史”，那么本文聚焦 **Action Expert 模块本体**：彻底讲透 **它为什么不可替代（含 2026 机制可解释性铁证）、全行业到底有多少个版本与 7 大族类、从输入到输出的逐层逐模块内部结构、四大注意力掩码矩阵、精确输入/输出张量流、四种工业级训练数据格式、全族类 Loss 数学公式与可运行 PyTorch 代码，以及避免破坏 VLM 泛化性的多阶段训练配方**。
> **覆盖核心一手文献（全部 PDF 已归档至 `papers/`）**：$\pi_0$ (`2410.24164`) · $\pi_{0.5}$ (`2504.16054`) · Knowledge Insulation (`2505.23705`) · $\pi_1$ (`pi1.pdf`) · **Isaac GR00T N1 / N1.5 / N1.6 / N1.7** (`2503.14734`) · **SmolVLA** (`2506.01844`) · **OpenVLA-OFT** (`2502.19645`) · **CogACT** (`2411.19650`) · **FLOWER** (`2509.04996`) · **X-VLA** (`2510.10274`) · **VLA-Adapter** (`2509.09372`) · **APT** (`2606.12366`) · **Mechanistic VLA Study** (`2603.19233`) · **Figure Helix** · **Motus / Fast-WAM / FLEX-π / PSF / Drift-WAM**。
> **发布时间**：2026-12-25 ｜ **核心 arXiv**：[`2410.24164`](https://arxiv.org/abs/2410.24164) · [`2503.14734`](https://arxiv.org/abs/2503.14734) · [`2506.01844`](https://arxiv.org/abs/2506.01844) · [`2509.04996`](https://arxiv.org/abs/2509.04996) · [`2510.10274`](https://arxiv.org/abs/2510.10274) · [`2603.19233`](https://arxiv.org/abs/2603.19233) · [`2606.12366`](https://arxiv.org/abs/2606.12366) ｜ **所属方向**：`VLA`

---

## 0. 一页核心速览（Executive Summary）

- **Action Expert 是什么？** 它是挂载在视觉-语言大模型（VLM，System 2 语义大脑）旁侧或末端的**专用高频连续运动生成子网络（System 1 小脑）**，规模通常在 **80M – 1.2B**（约为 VLM 的 1/30 至 1/3），专门负责把 VLM 输出的多模态语义/空间上下文，映射为 **20 – 200 Hz 的连续机器人动作块 $\mathbf{A}_{t:t+H} \in \mathbb{R}^{H \times D}$**。
- **为什么 2024–2026 几乎全部前沿 VLA 都离不开它？** 2026 年 3 月的机制可解释性研究 **Mechanistic VLA Study (`arXiv:2603.19233`)** 对 5 大主流 VLA（$\pi_{0.5}$、OpenVLA-OFT、X-VLA、SmolVLA、GR00T N1.5）进行了跨任务激活注入实验，证实：**VLM 视觉通路负责“按场景与指令选择动作程序”，而真正存储并执行坐标系绑定运动原语（coordinate-bound motor programs）的正是 Action Expert**——在 $\pi_{0.5}$ 中仅替换 Action Expert 激活，就能在 **99.6%** 的回合里让机器人在全新场景完整复现源任务的物理轨迹！
- **全行业共有 7 大核心族类**：① **MoT 逐层共享注意力专家**（$\pi_0/\pi_{0.5}/\pi_1$/LingBot-VLA）；② **奇偶交错 SA/CA 轻量专家**（SmolVLA）；③ **解耦式独立 DiT + 跨模态交叉专家**（GR00T N1~N1.7 / CogACT / FLOWER / X-VLA / RDT-1B）；④ **轻量多层桥接/门控专家**（VLA-Adapter / APT）；⑤ **非扩散并行连续回归 MLP 头**（OpenVLA-OFT）；⑥ **异频快慢双系统与异步实时专家**（Figure Helix / RTC）；⑦ **混合 AR+扩散 / 世界模型联合与稀疏单步专家**（HybridVLA / Motus / Fast-WAM / FLEX-π / PSF / Drift-WAM）。

---

## 1. Action Expert 的核心作用：为什么不能只用 VLM 直接输出动作？

早期 VLA（如 RT-2、原版 OpenVLA）把连续关节/末端动作离散化为 256 个文本 bin，塞进 LLM 词表末尾自回归输出。但在真实高频灵巧操控中，纯 VLM 直接输出动作必然撞上**五道硬性物理与优化墙**：

| 痛点维度                    | 纯 VLM 离散自回归（无 Action Expert）                                                                            | 独立 Action Expert（专用运动小脑）                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **1. 连续多模态精度** | 256-bin 均匀量化损失精细接触力/亚毫米位姿；高频下相邻帧高度相关，自回归退化为“复制上一帧”捷径（FAST 论文实证） | 通过 **Flow Matching / Diffusion** 直接在连续空间 $\mathbb{R}^{H \times D}$ 建模任意多模态分布（左绕/右绕不发生均值坍塌）          |
| **2. 控制频率与延迟** | 生成 $H=50, D=7$ 的动作块需 350 步串行 LLM 解码，7B 模型耗时 **750ms – 3s（< 2 Hz）**，根本无法实时纠偏 | **VLM Prefix KV Cache 只算 1 次**，轻量 Expert（100M–860M）仅需 4–10 步并行去噪或 1 步前向，实现 **30–200 Hz（15–90 ms）** |
| **3. VLM 语义保护**   | 强行用机器人连续动作梯度全量微调 VLM，会导致预训练互联网视觉语言知识与开放指令理解严重退化                       | 通过 **独立权重 + `stop_gradient`（Knowledge Insulation）** 或 **两阶段 VA 先验预训练（APT）**，彻底隔离噪声梯度侵蚀         |
| **4. 跨本体异构适配** | 单一语言词表难以兼容 6-DoF 单臂、14-DoF 双臂、35-DoF 人形全身与 132-DoF 灵巧手                                   | 专门配置 **Embodiment-Specific MLP 路由（GR00T）**、**Soft Prompt（X-VLA）** 或 **Action-Space Global-AdaLN（FLOWER）**  |
| **5. 物理动力学内化** | 纯文本下一词预测缺乏对三维接触几何与连续时间演化的归纳偏置                                                       | 可在训练期以**非对称掩码联合预测未来视频潜帧（$\pi_1$ / Fast-WAM）**，推理零开销享用世界模型动力学先验                             |

### 机制可解释性铁证：Action Expert 在内部究竟干了什么？（`arXiv:2603.19233`）

![Mechanistic VLA Study 五大 VLA 动作专家跨任务激活覆写率对比](../figures/action_expert_deepdive/fig06_mechanistic_override_rates.png)
*原图来源：*Not All Features Are Created Equal: A Mechanistic Study of Vision-Language-Action Models*, [`arXiv:2603.19233`](https://arxiv.org/pdf/2603.19233#page=8), Fig. 2, PDF 第 8 页。*

> **原图解读（MechanisticVLA Fig. 2）**：2026 年 3 月这项覆盖 $\pi_{0.5}$（3B MoT Flow）、X-VLA（1B Soft-Prompted Flow）、OpenVLA-OFT（7B 连续 L1）、GR00T N1.5（3B DiT）与 SmolVLA（450M 交错 SA/CA）的系统解剖揭示了三个震撼工程结论：
>
> 1. **Action Expert 是真正的“运动程序执行器”**：在 $\pi_{0.5}$ 的 Action Expert 注入源任务激活，即便把机器人放到完全不同的目标场景与指令下，它依然在 **99.6%** 的回合中执行源任务的轨迹；在 SmolVLA 中，Action Expert 通路的轨迹覆写率是 VLM 通路的 **3.07×**（右图）；
> 2. **不同族类的容错冗余度截然不同**：单层置零（Single-Layer Zeroing）测试中，**X-VLA 与 GR00T-DiT 任意归零 1 层都会直接崩盘至 0% 成功率**（说明深层串行 DiT 逐层高度耦合），而 **SmolVLA 交错专家归零任意 1 层仍能保住 19.2%–76.5% 成功率**；
> 3. **真机定向干预验证（UR10e, Fig. 3）**：在真实 UR10e 机械臂上仅篡改 Expert 顶层 L16/L17 激活，就能在“叠积木”指令下让机械臂径直抓向玩偶——证明**语义意图选择与底层坐标运动执行已在架构层面自然分工**。

---

## 2. Action Expert 完整谱系：共有多少版本与七大核心族类？

![Action Expert 七大核心族类全景图](../figures/action_expert_deepdive/fig00_action_expert_7_families.svg)
*自绘架构图：具身智能 Action Expert 七大族类的 VLM 耦合拓扑、代表模型、核心特点与训练 Loss 全景对比。*

如果把 2024–2026 年所有主流 VLA 中的 Action Expert 按 **“与 VLM 的信息交互方式 + 动作生成范式 + 推理调度结构”** 归类，整个行业清晰收敛为 **7 大核心族类、近 20 个代表版本**：

### 2.1 七大族类 & 18 个代表版本全参数总对照表

| 族类                               | 代表模型 & 版本演进                                         | VLM 主干                                       | Expert 参数 / 层数 / 宽                                                     | 与 VLM 交互方式                                                          | 生成范式与步数                            | 动作块 $H \times D$                                 | 代表性能 / 延迟亮点                                            |
| ---------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------- |
| **A. MoT 逐层共享注意力族**  | **$\pi_0$** (`2410.24164`)                        | PaliGemma 3B                                   | **311M** · 18L · $d=1024$                                         | 逐层 Joint MQA Self-Attn (Prefix KV)                                     | OT-CFM · 10 步 Euler                     | $50 \times 32$                                      | 50 Hz · ~73 ms (RTX 4090)                                     |
| **A. MoT 逐层共享注意力族**  | **$\pi_{0.5}$ + KI** (`2504.16054`)               | PaliGemma 3B                                   | **311M** · 18L · $d=1024$ (`adaRMS`)                            | 逐层 Joint Attn + **KI `stop_grad`**                             | OT-CFM · 5–10 步                        | $50 \times 32$                                      | 陌生真实家庭 10–15 分钟清理 · 76 ms                          |
| **A. MoT 逐层共享注意力族**  | **$\pi_{0.6} / \pi^*_{0.6} / \pi_{0.7}$**           | Gemma 3 4B                                     | **860M** · `adaRMSNorm`                                            | 逐层 Joint Attn + MEM + Train-RTC                                        | OT-CFM + RECAP RL                         | $50 \times 32$                                      | 14 陌生厨房 ~87% · ≤127 ms                                   |
| **A. MoT 逐层共享注意力族**  | **$\pi_1$** (`pi1.pdf`, 2026.12)                  | **Qwen3-8B** (纯文本起) + 自研 ViT       | **Joint Action+Video Expert + 并行 Value Expert**                     | 三专家 MoT + 非对称掩码 + mRoPE                                          | Joint CFM (推理跳过视频)                  | 变长 $T \times d$                                   | **50% 物理视界 6 分 53 秒** · VLM 77 ms                 |
| **A. MoT 逐层共享注意力族**  | **LingBot-VLA** (`2601.18692`)                      | Qwen2.5-VL-3B                                  | **~1B** MoT Expert                                                    | 逐层共享注意力 + 深度几何对齐                                            | OT-CFM                                    | $50 \times D$                                       | 20,000h 9构型真机预训，开源实用基座                            |
| **B. 奇偶交错 SA/CA 轻量族** | **SmolVLA** (`2506.01844`)                          | SmolVLM2-500M (**前 16 层**)             | **~100M** · 16L · 0.75×宽                                          | **偶层 Causal SA + 奇层 VLM CA**                                   | OT-CFM · 10 步                           | $50 \times 32$                                      | 单消费卡可训 · LIBERO 87.3% · 开源异步栈                     |
| **C. 解耦式独立 DiT 交叉族** | **GR00T N1 → N1.5 → N1.6 → N1.7**                  | N1 Eagle-2 → N1.7 **Cosmos-Reason2-2B** | N1/1.7 **16L** (`AlternateVLDiT`, $d=1536$) · N1.6 **32L** | VLM 中间层 (`L=12/16`) → 交替 SA/CA + **32路本体路由 MLP**      | OT-CFM · **4 步 Euler** + 内置 RTC | N1 $16\times 32$ → N1.7 **$40\times 132$** | 40 Hz (TRT) · 20k h 人类视频 + 全身人形                       |
| **C. 解耦式独立 DiT 交叉族** | **CogACT** (`2411.19650`)                           | Prismatic 7B                                   | **DiT-S / B (300M) / L (1B)**                                         | VLM 末尾输出 1 个 **Cognition Token** → DiT 条件                  | DDPM/DDIM · 10 步                        | $16 \times 7$                                       | 首次系统验证 Action DiT Scaling Law                            |
| **C. 解耦式独立 DiT 交叉族** | **FLOWER** (`2509.04996`)                           | **Florence-2-L (截半 50%)**              | **18L** Flow DiT · $d=1024$ (全模型 **947M**)                | 中间层融合 CA + **Action-Space Global-AdaLN + LoRA**               | Rectified Flow                            | 跨本体                                                | **仅 1.85 GB 显存 / 200 H100h** · CALVIN **4.53** |
| **C. 解耦式独立 DiT 交叉族** | **X-VLA** (`2510.10274`)                            | Florence-2-Large                               | **24L** Transformer · $d=1024$ (全模型 **0.9B**)             | **按数据集 ID 查表 Soft Prompt** 拼接进序列                        | OT-CFM (`Rotate6D` EEF)                 | 30 锚点 / 4s                                          | **仅微调 1% (9M) 追平 3B $\pi_0$** · LIBERO 93%       |
| **C. 解耦式独立 DiT 交叉族** | **RDT-1B** (`2410.07864`)                           | 冻结 SigLIP + T5-XXL                           | **1.2B** DiT (28L, $d=2048$)                                        | 交替图文 Cross-Attention + 128D 统一物理动作空间                         | DDPM **$x_0$-pred** · 5 步 DPM++ | $64 \times 128$                                     | 双臂通用扩散基座（无大语言解码器）                             |
| **D. 轻量多层桥接/门控族**   | **VLA-Adapter** (`2509.09372`)                      | Qwen2.5-0.5B                                   | **97M** Bridge Policy                                                 | 全层 VLM Raw + ActionQuery 双路 **Bridge Attention (`tanh(g)`)** | 连续回归 / 扩散                           | $8 \times 7$                                        | **零机器人预训单卡 8h 达 LIBERO 97.3%**                  |
| **D. 轻量多层桥接/门控族**   | **APT** (`2606.12366`)                              | Qwen3-VL                                       | **20L** Diffusion Expert ($d=768$)                                  | **逐层门控融合（Layer-wise Gated Fusion）** + 块因果 SA            | Diffusion + **2阶段贝叶斯 VA→VLA** | $32 \times 10$                                      | 彻底解决随机初始化捷径，OOD 指令泛化飙升                       |
| **E. 并行连续回归 MLP 族**   | **OpenVLA-OFT / OFT+** (`2502.19645`)               | Prismatic 7B (Llama2)                          | **~15M** (2-Block `MLPResNet`)                                      | **双向注意力 Llama2** + 末尾 $K\times D$ 零占位槽                | **1 步并行 L1 回归** (+ ViT FiLM)   | $8\times 7$ / $25\times 14$                       | **提速 25–50× (109 Hz)** · LIBERO **97.1%**     |
| **F. 异频快慢双系统族**      | **Figure Helix** (2025.02)                            | 7B VLM (System 2 @ **7–9 Hz**)          | **80M** Visuomotor Transformer (System 1 @ **200 Hz**)          | S2 异步输出单个潜语义向量 → S1（**自带高速视觉编码器**）          | 连续高频伺服                              | **35-DoF 全身+手**                              | 双人形机器人协作整理杂货，200Hz 灵巧手指                       |
| **G. 混合/WAM/稀疏单步族**   | **HybridVLA** (`2503.10631`)                        | Prismatic 7B                                   | 共享骨干协同头                                                              | 同骨干内串联 Diffusion + AR 协同投票                                     | 4 步 DDIM + AR                            | 连续块                                                | 融合语义推理与连续精度                                         |
| **G. 混合/WAM/稀疏单步族**   | **Motus / Fast-WAM / FLEX-π**                        | Qwen-VL / PaliGemma                            | 3-Expert MoT (VLM + Video + Action)                                         | 非对称掩码 / 多流可调计算预算路由                                        | Joint Video-Action Flow                   | 连续块                                                | 训练享视频世界模型监督，推理 **0 视频开销**              |
| **G. 混合/WAM/稀疏单步族**   | **PSF (`2612.30683`) / Drift-WAM (`2612.29867`)** | WAM / VLM                                      | DAAR 稀疏路由 Action DiT / 单步漂移头                                       | 深度衰减稀疏裁剪冗余背景视觉 Token                                       | **1–3 步直出**                     | 连续块                                                | **< 45.5 ms/chunk**，抗背景干扰 OOD 更强                 |

### 2.2 四个最具代表性的最新族类原图精读（π₀ · SmolVLA · FLOWER · X-VLA）

#### （1）Family A 标杆：$\pi_0$ MoT 逐层共享注意力专家

![π0 MoT Action Expert 架构](../figures/pi_series/fig01_pi0_architecture.png)
*原图来源：Black et al., $\pi_0$, [`arXiv:2410.24164v4`](https://arxiv.org/pdf/2410.24164v4#page=4), Fig. 3, PDF 第 4 页。*

> **核心特征**：VLM 骨干（PaliGemma 3B, 2048d）与 Action Expert（Gemma 300M, 1024d）**层数同为 18 层、注意力头维同为 256**，各自保有独立的 $W_Q, W_K, W_V, W_O$ 与 FFN 权重，仅在每一层的 **Joint Self-Attention** 中拼接两者的 $(Q, K, V)$ 共同做点积注意——相当于给机器人动作装上了 18 层直通 VLM 全视觉 Patch 的“光纤专线”。

#### （2）Family B 标杆：SmolVLA 截半 VLM + 奇偶交错 SA/CA 轻量专家

![SmolVLA 交错专家架构](../figures/smolvla/fig1_p1.png)
*原图来源：Shukor et al., SmolVLA, [`arXiv:2506.01844`](https://arxiv.org/pdf/2506.01844#page=1), Fig. 1, PDF 第 1 页。*

> **核心特征**：砍掉 SmolVLM2 后一半层（仅留前 16 层）、禁用图像分块压到 **64 visual tokens/帧**、把本体状态放进 VLM Prefix（+7% 成功率），再让 100M Action Expert 按 **偶数层 Causal Self-Attention（防未来动作泄漏）+ 奇数层 Cross-Attention（只读冻结 VLM KV Cache）** 交替执行，兼顾单卡训练成本与高容错性。

#### （3）Family C 极简效率突破：FLOWER 中间层融合 + Action-Space Global-AdaLN + LoRA

![FLOWER 中间层融合与 Flow Transformer 架构](../figures/action_expert_deepdive/fig01_flower_architecture.png)
*原图来源：Reuss et al., **FLOWER**, [`arXiv:2509.04996`](https://arxiv.org/pdf/2509.04996#page=4), Fig. 2, PDF 第 4 页。*

![FLOWER Standard AdaLN vs Global AdaLN + LoRA 内部块对比](../figures/action_expert_deepdive/fig02_flower_global_adaln.png)
*原图来源：Reuss et al., **FLOWER**, [`arXiv:2509.04996`](https://arxiv.org/pdf/2509.04996#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（FLOWER Fig. 2 & Fig. 3）**：FLOWER 给出两项极为实用的 Action Expert 结构改造：
>
> - **中间层模态融合（Intermediate Fusion）**：直接剪掉 Florence-2-L VLM 后 50% 语言层，把中层语义最丰富、空间结构尚未坍塌的视觉-语言隐状态经 `Linear + RMSNorm` 注入 18 层 Flow Transformer 的 Cross-Attention，在 LIBERO-Long 上比 Early Fusion 高 **+61 个百分点**、比 Late Fusion 高 **+21 个百分点**；
> - **Global-AdaLN-Zero + 逐层 LoRA**：标准 DiT 每层独立维护一个 6-way AdaLN 投影 MLP，竟白白吃掉高达 **30% 总参数量**！FLOWER 让 18 层共享同一个 **Global AdaLN**，每层仅挂极轻量的低秩 **LoRA 适配器** 拟合层级差异，全模型压到 **947M / 1.85 GB 显存**，仅用 **200 H100 小时**预训练即刷新 CALVIN ABC **4.53** SOTA！

#### （4）Family C 跨本体异构破局：X-VLA Soft-Prompted Action Transformer

![X-VLA 四种跨本体异构处理方案对比](../figures/action_expert_deepdive/fig03_xvla_heterogeneity_comparison.png)
*原图来源：Zheng et al., **X-VLA**, [`arXiv:2510.10274`](https://arxiv.org/pdf/2510.10274#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（X-VLA Fig. 2）**：面对多机器人混合预训练的硬件异构（自由度、频率、相机位姿全不同），过去有三种方案：(a) 独立动作头映射、(b) HPT 式本体专属 Encoder/Decoder、(c) 文本描述 `"This robot is..."`；X-VLA 提出极简的 **(d) Soft Prompt**——为每个数据源分配一组极小参数量的可学习嵌入向量，按 `Dataset ID` 查表拼入 **24 层标准 Self-Attention Action Transformer ($d=1024$)**，配合统一的 **EEF xyz + Rotate6D + 二值夹爪** 对齐动作空间，使新机器人适配时只需冻结主干微调 **1% 参数（9M）** 即可在 LIBERO 达到 **93%**，媲美全参 3B $\pi_0$！

---

## 3. Action Expert 内部逐层、逐模块精细解剖

### 3.0 旗舰级电路架构总图：以 π 系列（$\pi_0 / \pi_{0.5} \to \pi_1$）为例的逐层完整模型结构

![π 系列 Action Expert 逐层完整模型架构图（参考 DeepSeek-V4.1-Flash 三栏电路风格绘制）](../figures/action_expert_deepdive/pi_action_expert_architecture.png)
*自绘旗舰架构图（[打开高清矢量 SVG 原图 ↗](../figures/action_expert_deepdive/pi_action_expert_architecture.svg)）：精确核验自 Physical Intelligence 一手论文与 `openpi` 源码（`pi0.py` / `gemma.py`）。**中央自下而上**展示 18 层 MoT 双专家主干（左轨 PaliGemma 3B `d=2048` 仅算 1 次缓存 KV + 右轨 Gemma-300M Action Expert `d=1024` 复用 KV 循环去噪 10 步 → 物理关节控制指令）；**左侧 A–D** 逐一放大单层 `adaRMSNorm + Joint MQA + SwiGLU` 内部电路、时间步调制公式、统一 32D 槽位/状态路由与 VLM Prefix；**右侧 E–H** 完整剖析跨宽度 Joint MQA（为何 `2048d` 与 `1024d` 能共用 `8Q/1KV, head_dim=256`）、Block-Causal + Knowledge Insulation + $\pi_1$ 非对称视频掩码矩阵、训练（单步无循环）vs 推理（10 步去噪）对照，以及输出张量到 1000 Hz 电机力矩的 6 步落地管线与 $\pi_0 \to \pi_1$ 演进规格表。*

![Action Expert 逐层张量流与四大注意力掩码矩阵](../figures/action_expert_deepdive/fig00b_action_expert_layer_anatomy.svg)
*自绘工程蓝图：面向通用七大族类的 5 级逐层张量流与四大主流注意力掩码矩阵横向对照。*

一个现代工业级 **Transformer Action Expert**（以 $\pi_{0.5}$ / GR00T N1.7 / FLOWER / SmolVLA 为代表）由 **6 个严密衔接的层级模块**构成，下面逐层、逐张量维度拆解：

### Layer 1：输入编码与跨本体路由层（Input Stem & Embodiment Routing）

输入为加噪动作块 $\mathbf{A}_t^\tau \in \mathbb{R}^{B \times H \times D_{\max}}$（以及可选的连续本体状态 $\mathbf{q}_t \in \mathbb{R}^{B \times D_{\text{state}}}$、历史动作 $\mathbf{a}^{\text{hist}}$）：

1. **单本体 / 统一零填充映射（$\pi_0 / \pi_{0.5} / \text{SmolVLA}$）**：
   直接用线性层 `action_in_proj = nn.Linear(D_max, d_exp)`（如 $32 \to 1024$）将每步动作映射为 1 个 Token，输出 $\mathbf{H}_0 \in \mathbb{R}^{B \times H \times d_{\text{exp}}}$；
2. **向量化多本体专属路由（GR00T N1~N1.7 `CategorySpecificLinear`）**：
   维护 3D 参数张量 $\mathbf{W} \in \mathbb{R}^{E \times D_{\max} \times d_{\text{exp}}}$ 与 $\mathbf{b} \in \mathbb{R}^{E \times d_{\text{exp}}}$（$E=32$ 种机器人构型）。哪怕同一个训练 Batch 里混排着 Unitree G1、Franka 与人类潜动作视频，也只需按 `embodiment_id` 索引权重做一次批矩阵乘 `torch.bmm`，**零 Python 分支开销**：
   ```python
   class CategorySpecificLinear(nn.Module):
       def __init__(self, num_embodiments: int, in_dim: int, out_dim: int):
           super().__init__()
           self.W = nn.Parameter(torch.empty(num_embodiments, in_dim, out_dim))
           self.b = nn.Parameter(torch.zeros(num_embodiments, out_dim))
           nn.init.xavier_uniform_(self.W)

       def forward(self, x: torch.Tensor, emb_ids: torch.Tensor) -> torch.Tensor:
           # x: (B, H, in_dim), emb_ids: (B,) -> out: (B, H, out_dim)
           return torch.bmm(x, self.W[emb_ids]) + self.b[emb_ids].unsqueeze(1)
   ```
3. **连续状态 $\mathbf{q}_t$ 究竟该放 Prefix 还是 Suffix？（重要工程经验！）**
   - $\pi_0$ 放 Suffix（进 Expert），而 **$\pi_{0.5}$** 与 **SmolVLA** 通过消融发现：**把本体状态放进 VLM Prefix（$\pi_{0.5}$ 离散为 256-bin 文本，SmolVLA 线性投为 1 个 Prefix Token）反而显著提分（SmolVLA +7.0%）**，因为状态先在 VLM 内部与多视角图像完成空间-运动学对齐后再被 Expert 读取；
   - GR00T N1.7 在状态编码器上额外加入 **`state_dropout_prob = 0.2`**，强迫 Expert 不偷懒复制本体状态而是真正去看相机画面！

### Layer 2：时间步编码与条件调制层（Time Embedder & Conditioning）

动作专家在 $K$ 步去噪循环中**100% 共享同一套权重**，全靠时间步嵌入告知网络当前噪声水平 $\tau \in [0, 1]$：

1. **正弦频率编码 + 2 层 Swish/SiLU MLP**：
   $$
   \phi(\tau) = \big[\sin(\omega_1 \tau), \dots, \sin(\omega_{d/2}\tau),\; \cos(\omega_1 \tau), \dots, \cos(\omega_{d/2}\tau)\big], \qquad \mathbf{c}_\tau = W_2\,\operatorname{SiLU}(W_1 \phi(\tau)) \in \mathbb{R}^{B \times d_{\text{exp}}}
   $$
2. **四种调制注入机制对比**：
   - **拼接 MLP（$\pi_0$ 早期）**：`MLP(concat(action_emb, time_emb))`，仅在输入层融合，深层时间信号易衰减；
   - **`adaRMSNorm` / `adaLN-Zero`（$\pi_{0.5} \sim \pi_{0.7}$ / CogACT / RDT-1B 黄金标准）**：每层回归 $(\mathbf{s}, \mathbf{b}, \mathbf{g})$，零初始化残差门控 $\mathbf{g}$，训练第 0 步整个 Block 严格为恒等映射，彻底消灭深层 Loss Spike；
   - **`Global-AdaLN + LoRA`（FLOWER / $\pi_1$ 共享时间投影 + 逐层零偏置）**：全网络共享主调制矩阵，每层仅加极小 LoRA 或偏置，**直省 20%–30% 参数量**；
   - **`FiLM`（Diffusion Policy 1D U-Net / APT）**：直接输出逐通道 $(\gamma, \beta)$ 做仿射变换 $h \leftarrow (1+\gamma)\odot h + \beta$。

### Layer 3：位置编码层（Positional Encoding）

- **1D Sinusoidal / Learnable PE**（GR00T N1 / RDT-1B）：加在长度 $H$ 的动作块序列上，固定 chunk 长度；
- **1D RoPE**（$\pi_0 / \pi_{0.5} / \text{SmolVLA}$）：旋转位置编码，保证 VLM Prefix 与 Expert Suffix 在 Joint Attention 中共享统一相对位置坐标；
- **多视角共享原点 mRoPE（$\pi_1$ 2026 前沿）**：所有相机与动作块共享时间原点 + 可学习视角嵌入——**推理期哪怕拔掉一路腕部相机或动态改变动作块长度 $T$，其余 Token 的位置编码纹丝不动**，直接解锁 95% 未见真机零样本迁移！

### Layer 4：核心注意力与 VLM 融合拓扑层（$N$ 层堆叠主体，核心差异所在！）

这一层决定了一款 Action Expert 究竟属于哪个族类（详见上方自绘蓝图 `fig00b` 下半部分四个掩码矩阵）：

1. **Block-Wise Causal Joint Self-Attention（$\pi_0 \sim \pi_{0.7}$, LingBot-VLA）**：
   - 将 VLM 的 $(K_{\text{VL}}, V_{\text{VL}})$ 与 Expert 自己的 $(K_{\text{act}}, V_{\text{act}})$ 沿序列维拼接为 $[K_{\text{VL}} \| K_{\text{act}}]$；
   - **掩码规则**：VL Prefix 内部全双向（互看图+文），**严格不看动作**（因此推理期 VL 的 KV Cache 只需计算 **1 次**！）；动作 Suffix 可以看全部 VL Prefix（训练期挂 **`stop_gradient`** 实现 Knowledge Insulation），动作内部全双向协调。
2. **奇偶交错 Causal-SA + VLM-CA（SmolVLA）**：
   - 偶数层：只做动作块内部 **下三角因果自注意**（$a_{t+k}$ 不能偷看 $a_{t+k+1}$，SmolVLA Table 7 消融证明在社区小数据上因果 SA 胜过双向 SA）；
   - 奇数层：做轻量 **Cross-Attention**（Query 来自 Expert，Key/Value 直接取冻结 VLM `DynamicCache` 对应层）。
3. **独立 DiT 交替 SA + 中间层 VL Cross-Attention（GR00T N1~N1.7 / FLOWER）**：
   - 抽取 VLM 中间层（如 `select_layer = 12` 或前 50% 层）的隐状态 $\phi_t$，经 `LayerNorm / RMSNorm` 投影后喂给独立 DiT 每层的 Cross-Attention；
   - 标配 **`QK-Norm`**（对 Query 和 Key 在点积前先做 RMSNorm），彻底消除高深度 Flow DiT 训练期注意力 logit 爆炸。
4. **多层逐层门控融合（APT `2606.12366` / VLA-Adapter `2509.09372`）**：
   ![APT 逐层 VLM 特征门控融合 Action Expert 结构图](../figures/action_expert_deepdive/fig05_apt_gated_fusion_expert.png)
   *原图来源：Xu et al., **APT**, [`arXiv:2606.12366`](https://arxiv.org/pdf/2606.12366#page=4), Fig. 3, PDF 第 4 页。*
   > **原图解读（APT Fig. 3）**：APT 的 20 层 Action Expert 把输入构造为三段拼接 $\mathbf{a} = [\mathbf{a}^{\text{hist}},\, \mathbf{s}^{\text{prop}},\, \mathbf{a}^{\text{noisy}}]$（历史动作 + 当前本体 + 带噪动作），并在每一层设置一个可学习 **Gate 门控开关**，把 Qwen3-VL 对应层的视觉-语言特征平滑注入 Expert：Stage 1 预训练 VA 先验时屏蔽语言、走纯视觉通路；Stage 2 放开语言并经门控融合，既继承 VLM 语义又绝不冲毁预训练好的运动流形！
   >
5. **非对称视频-动作联合掩码（$\pi_1$ / Fast-WAM）**：
   - 序列排布为 `[VL Prefix | Action Chunk | Future Video Latents]`；
   - **关键非对称项**：`Future Video` **可以** attend `Action`（学物理正向动力学），但 `Action` **严禁** attend `Future Video` → **推理期直接丢弃 Video 分支，零延迟享用世界模型表征！**

### Layer 5：归一化、SwiGLU FFN 与残差门控层

现代 Action Expert（$\pi_{0.5}/\pi_1$/FLOWER/GR00T N1.7）已全面从早期的 `LayerNorm + GELU` 收敛至 LLM 同源的 **`adaRMSNorm + QK-Norm + SwiGLU FFN`**（扩展比 $2.67\times\text{–}4\times$）：

$$
\operatorname{SwiGLU}(\mathbf{h}) = W_{\text{down}}\Big(\operatorname{SiLU}(W_{\text{gate}} \mathbf{h}) \odot (W_{\text{up}} \mathbf{h})\Big), \qquad \mathbf{h} \leftarrow \mathbf{h} + \mathbf{g}_2 \odot \operatorname{SwiGLU}\big(\operatorname{adaRMSNorm}(\mathbf{h}, \mathbf{c}_\tau)\big)
$$

### Layer 6：动作输出解码头与后处理（Output Head）

- `Final adaRMSNorm → action_out_proj: Linear(d_exp, D_max)`（GR00T 中为 `CategorySpecificMLP`，输出头常采用 **Zero-Init**）；
- 输出形状严格为 **$(B, H, D_{\max})$**：在 Flow Matching 中是预测速度场 $\hat{\mathbf{v}}_\theta$，在 DDPM 中是 $\hat{\boldsymbol{\epsilon}}_\theta$ 或 $\hat{\mathbf{x}}_0$，在 OpenVLA-OFT 中直接是归一化动作块 $\hat{\mathbf{A}}$；
- 经 $K$ 步 ODE 积分后，截取当前机器人的真实有效维度 $D_{\text{valid}}$，并用训练期保存的 `norm_stats.json` 执行**反归一化**后下发底层关节/末端伺服控制器。

---

## 4. 精确输入与输出全流程（单次前向 · 训练期 · 实时闭环推理）

```mermaid
flowchart LR
    subgraph TR["训练期 Training (无去噪循环! 每样本单次前向)"]
        direction TB
        T_IN["输入：<br/>• 干净专家动作块 A_0 (B, H, D)<br/>• 有效维/边界掩码 M (B, H, D)<br/>• 观测条件 O_t (RGB + Lang + State)<br/>• 随机采 τ ~ Beta(1.5,1), ε ~ N(0,I)"] --> T_NOISE["一步线性插值加噪:<br/>A_τ = (1-τ)ε + τ A_0"]
        T_NOISE --> T_FWD["VLM Forward → KV (stop_grad)<br/>+ Action Expert 1次前向 → v_θ"]
        T_FWD --> T_LOSS["输出：标量 Masked MSE Loss<br/>||M ⊙ (v_θ - (A_0 - ε))||²<br/>→ 反向传播 + 更新 EMA 权重"]
    end

    subgraph INF["推理期 Real-Time Inference (Prefix只算1次 + K步循环)"]
        direction TB
        I_IN["输入：<br/>• 实时多视角 RGB + 指令 + 本体 q_t<br/>• 采样纯噪声 x_0 ~ N(0, I)<br/>• 可选：上轮 Chunk 尾部 (RTC 重绘)"] --> I_KV["① VLM Prefix 仅前向 1 次<br/>缓存各层 KV Cache (耗时占 ~65%)"]
        I_KV --> I_LOOP["② Action Expert 循环 K=4~10 步<br/>x_{τ+Δτ} = x_τ + Δτ · v_θ(x_τ, KV, τ)<br/>(单步极快 ~3-5ms, 复用 KV Cache)"]
        I_LOOP --> I_OUT["③ 输出物理动作块 A_{t:t+H}<br/>切片有效维 → 反归一化 → 异步队列/RTC 执行"]
    end
```

### 4.1 三阶段精确张量规格对照表

| 运行阶段 | 精确输入张量（Shapes） | 精确输出张量（Shapes） | 工程易踩坑点 |
|---|---|---|---|
| **Expert 单步前向** | `noisy_actions`: `(B, H, D)`<br>`timestep`: `(B,)` 连续 $\tau\in[0,1]$<br>`vlm_kv_cache`: `L × 2 × (B, n_kv, S_vl, d_head)`<br>`embodiment_id`: `(B,)`（多本体可选） | `pred_field`: **`(B, H, D)`**<br>（Flow 速度场 $v_\theta$ / 噪声 $\epsilon_\theta$ / 动作 $\hat{A}$） | ⚠️ **时间方向约定坑**：`openpi` 代码采用 **$t=1$ 为噪声、$t=0$ 为数据**（积分 $\Delta t = -0.1$）；**GR00T** 代码采用 **$\tau=0$ 为噪声、$\tau=1$ 为数据**（积分 $+\Delta\tau$），切勿混用符号！ |
| **训练单步** | 干净动作块 `A_0: (B, H, D)` + 掩码 `M: (B, H, D)` + 图文观测 + 在线采样 `tau, eps` | 标量 `loss`（外加可选 VLM 自回归 `loss_ar` 与视频流 `loss_vid`） | 训练期**绝不跑 $N$ 步去噪循环**；每步并行随机采样 1 个 $\tau$ 一步回归速度场。 |
| **真机闭环推理** | 实时多路 RGB `(B, V, 3, H_img, W_img)` + 指令 Token + 本体状态 `q_t: (B, D_s)` + 随机高斯起点 `(B, H, D)` | 物理单位连续动作块 **`(H, D_valid)`**（如 50 步 × 14 维双臂关节弧度/夹爪开度，覆盖未来 1.0 秒） | 通常仅执行前 $s < H$ 步（如 50 步中执行 25 步，**Receding Horizon Control**）或启用 **RTC 前缀重绘**消除新旧 Chunk 切换边界的加速度突变！ |

---

### 4.2 灵魂追问一：为什么推理时必须输入 `Noise`？`Noise` 到底是什么？

#### （1）`Noise` 到底是什么？（不要把它想得神秘！）
在代码里，`Noise` 其实就是一行极普通的代码：
```python
x_0 = torch.randn(B, H, D)   # 每个元素独立服从标准正态分布 N(0, 1)
```
**物理意义极其直观**：它就是一段 **完全乱七八糟、毫无章法的“随机乱动未来动作草稿”**，但它的形状 `(B, H, D)` 与你最终想要生成的清晰动作块 **100% 一模一样**！比如对一台双臂机器人（`H=50, D=14`），`x_0` 就是 700 个均值为 0、方差为 1 的随机数。

#### （2）为什么要故意输入随机 `Noise`，而不是直接拿图像+指令一步回归出动作？
核心原因只有一个——**机器人真实操作具有强烈的「多模态分布（Multimodality）」特性**！

想象机械臂正前方桌上有一个杯子，中间立着一个障碍物：
- 专家示范 A：**从左侧绕过障碍物**去抓杯子（合法轨迹 $A_{\text{left}}$）；
- 专家示范 B：**从右侧绕过障碍物**去抓杯子（合法轨迹 $A_{\text{right}}$）；
- 叠衣服时，先抓左袖再折右袖、或先抓右袖再折左袖，**全都是 100% 正确的专家轨迹**！

现在对比**没有 Noise** 与 **输入 Noise** 的天壤之别：
1. **无 Noise 的确定性网络 $f(o_t, \ell)$（如传统 MSE 回归）**：相同输入 $(o_t, \ell)$ 永远只能映射出**唯一一个确定输出**。当训练集里一半向左绕、一半向右绕时，MSE 损失会逼迫模型输出两者的平均值 $\frac{1}{2}(A_{\text{left}} + A_{\text{right}})$ —— **机械臂直直撞进障碍物正中间（均值坍塌，Mode Averaging Collapse）**！
2. **输入随机 `Noise` 的生成式 Action Expert（Flow Matching / Diffusion）**：`Noise` 扮演的是 **“潜空间随机种子 / 起点坐标”**。同样的画面与指令 $(o_t, \ell)$，配合不同的随机噪声起点 $\boldsymbol{\epsilon}^{(1)}$ 与 $\boldsymbol{\epsilon}^{(2)}$，沿着学到的流场/去噪场演化，**$\boldsymbol{\epsilon}^{(1)}$ 会干净利落地落到“左绕”这条清晰轨迹上，$\boldsymbol{\epsilon}^{(2)}$ 会干净利落地落到“右绕”这条清晰轨迹上，绝不会在两条合法路径之间取平均！**

> **补充辨析：所有 Action Expert 都输入 Noise 吗？**
> - **90% 的主流 Action Expert 都输入 Noise**：包括所有 **Flow Matching**（$\pi_0/\pi_{0.5}/\pi_1$、GR00T N1~N1.7、SmolVLA、FLOWER、X-VLA）和 **Diffusion**（CogACT、RDT-1B、Diffusion Policy、APT）；
> - **例外（Family E，如 OpenVLA-OFT）**：采用 1 步并行连续 L1 回归，**不输入随机 Noise**（在动作槽位填全 `0` 占位符），以牺牲强多模态表达为代价换取极简单步 109 Hz 速度。

---

### 4.3 灵魂追问二：为什么要循环迭代 $N$ 次？它是扩散模型吗？循环里的模型结构到底是什么？

#### （1）它是扩散模型吗？
**是的！** 当下主流的 Action Expert 分为两大同源技术派，本质上都属于 **广义迭代去噪生成模型（Diffusion / Flow 家族）**：
- **经典扩散模型（Diffusion：DDPM / DDIM）**：如 Diffusion Policy、CogACT、RDT-1B、APT——前向按非线性方差日程加噪，逆向迭代 $N=5\sim 16$ 步预测噪声 $\hat{\epsilon}_\theta$ 或干净样本 $\hat{x}_0$；
- **流匹配模型（Flow Matching：OT-CFM）**：如 $\pi_0 \sim \pi_1$、Isaac GR00T N1~N1.7、SmolVLA、FLOWER、X-VLA——它是扩散模型概率流 ODE（PF-ODE）的**直线化升级版**，把弯曲加噪路径拉直为直线插值，只需 **$N = 4 \sim 10$ 步** 欧拉积分就能把一团高斯噪声“搬运”成丝滑动作轨迹（数学推导详见 [`Diffusion_and_Flow_Matching_Deep_Dive.md`](./Diffusion_and_Flow_Matching_Deep_Dive.md)）。

#### （2）为什么要循环迭代 $N$ 次，而不是一步直接变出干净动作？
把一团毫无结构的标准高斯球 $\mathcal{N}(\mathbf{0}, \mathbf{I})$ 映射到高维（如 $50 \times 14 = 700$ 维）、极度非凸且包含毫米级物理接触约束的机器人轨迹流形上，**单次网络映射的非线性曲率太大、极难一步学准**。迭代 $N$ 步就像雕塑家刻像的**“由粗到精渐进雕刻”**：
- **第 1 ~ 2 步（高噪声，如 $\tau = 0.0 \to 0.2$）**：迅速锁定宏观模态与大方向（“往左绕还是往右绕”、“先抬手还是先张开夹爪”）；
- **第 3 ~ 7 步（中噪声，$\tau = 0.2 \to 0.7$）**：勾勒整段 1 秒动作轨迹的平滑速度曲线与双臂协同节奏；
- **第 8 ~ 10 步（低噪声，$\tau = 0.7 \to 1.0$）**：精修毫米级抓取位姿、手指闭合时机与接触姿态。
> 注：2025–2026 前沿的 **Consistency Policy / Shortcut / MeanFlow / Drift-WAM** 正在通过专门的轨迹蒸馏或漂移损失把 $N$ 进一步压到 **1–2 步**，但目前工业主流（$\pi_0\sim\pi_1$ 5–10 步、GR00T N1.7 4 步）仍以小步数迭代为精度与延迟的最优甜点。

#### （3）循环迭代 $N$ 次用的到底是什么模型结构？（每一步是同一个网络吗？）
**敲黑板：循环 $N$ 次绝对不是 10 个不同的网络，而是 100% 复用【同一套共享参数 $\theta$ 的单个 Action Expert Transformer（或 1D U-Net）】反复前向调用 $N$ 次！**

而且，**昂贵的 VLM 视觉-语言大模型绝不在循环里重复跑**——它在循环开始前只跑 **1 次**，把多视角图像和指令算成 `VLM KV Cache` 存进显存；循环 $N$ 次里只反复调用轻量的 Action Expert（如 100M / 300M / 550M），每步仅需 **3 ~ 5 毫秒**！

```mermaid
flowchart LR
    OBS["实时观测 O_t<br/>多视角 RGB + 语言指令 + 本体 q_t"] --> VLM["VLM 骨干 (3B~8B)<br/>★ 全程只前向算 1 次！★"]
    VLM --> KV["冻结缓存 VLM KV Cache<br/>(各层 K, V 常驻显存)"]

    N0["纯高斯噪声 x_0 ~ N(0,I)<br/>形状 (1, H, D)"] --> S1

    subgraph LOOP["循环迭代 N 次（例：GR00T N=4, π₀/SmolVLA N=10）—— 100% 共享同一套 Action Expert 权重 θ"]
        direction LR
        S1["第 1 步 (τ=0.0)<br/>同一 Action Expert θ<br/>读 (x_0, τ=0.0, KV)<br/>输出速度 v_0"] --> U1["x_1 = x_0 + Δτ·v_0<br/>(锁定宏观大方向)"]
        U1 --> S2["第 2 步 (τ=0.1)<br/>同一 Action Expert θ<br/>读 (x_1, τ=0.1, KV)<br/>输出速度 v_1"]
        S2 --> DOT["…… 重复至第 N 步 ……"]
        DOT --> SN["第 N 步 (τ=0.9)<br/>同一 Action Expert θ<br/>读 (x_{N-1}, τ=0.9, KV)<br/>输出精细速度 v_{N-1}"]
    end

    KV -.->|"只读复用 KV Cache (零重算)"| S1
    KV -.->|"只读复用 KV Cache"| S2
    KV -.->|"只读复用 KV Cache"| SN

    SN --> UN["x_N = x_{N-1} + Δτ·v_{N-1}<br/>★ 干净归一化动作块 (1, H, D) ★"]
```

- **同一个网络 $\theta$ 怎么知道自己此刻处于“第 1 步粗草图”还是“第 10 步精修”？**
  全靠每次循环传入递增的 **当前时间步标量 $\tau_k$**（如 $0.0, 0.1, \dots, 0.9$）：$\tau_k$ 经正弦编码 + MLP 变成调制向量 $\mathbf{c}_{\tau_k}$，通过 **`adaRMSNorm` / `adaLN-Zero` / `Global-AdaLN`** 实时改变 Expert 每一层归一化的缩放 `(scale, shift, gate)`，让同一套权重在不同噪声阶段自动切换工作模式！
- **循环内部单步的精确网络结构**（即第 3 章解剖的 6 层主体）：
  `x_k (B,H,D) → action_in_proj (B,H,d_exp) → [N_layer × (adaRMSNorm(c_τ) + Joint/Cross-Attn(读 VLM KV) + adaRMSNorm(c_τ) + SwiGLU FFN)] → action_out_proj → v_k (B,H,D)`。

---

### 4.4 灵魂追问三：输入、输出的各个维度是什么？`B`、`H`、`D` 分别代表什么？

下面把 Action Expert 全链路中出现的所有维度符号，用**三台真实机器人的具体数字**彻底钉死：

#### （1）核心三维 `(B, H, D)` 逐字精解

| 维度符号 | 英文全称 | 中文物理含义 | 训练期典型值 | 真机推理典型值 | 具体例子（直观理解） |
|---|---|---|---|---|---|
| **`B`** | **Batch Size** | **批大小**（一次并行算多少条独立样本/多少台机器人） | `32 ~ 256`（多卡并行吞吐） | **`1`**（控制 1 台真机） | 训练时一次并行算 64 段轨迹；真机部署时只控制眼前这 1 台机器人，所以 **`B = 1`** |
| **`H`** | **Action Horizon**（亦称 `chunk_size` / $T_p$） | **动作分块长度**（一次性预测未来连续多少个控制时间步） | `8 ~ 64` | 同训练期（如 `50` / `40` / `16`） | **$\pi_0$ / SmolVLA**：控制频率 50 Hz、`H = 50` ⇒ 一次预测 **未来 1.0 秒** 的完整动作轨迹；**GR00T N1.7**：`H = 40`；**RDT-1B**：`H = 64`；**OpenVLA-OFT (LIBERO)**：`H = 8` |
| **`D`** | **Action Dimension**（自由度 DoF / `D_max`） | **单步动作向量维度**（每个时刻需要同时控制多少个关节或位姿分量） | `7 ~ 132` | 模型内部固定槽位 `D_max`，输出切片为真实 `D_valid` | 见下方三类典型真实构型拆解 👇 |

#### （2）真实机器人 `D`（单步动作维）与模型内部统一槽位 `D_max` 精确对照

| 机器人形态 | 真实有效维度 `D_valid` | 每一维的精确物理含义 | 在 $\pi_0$ / GR00T 中的实际张量形状 `(B, H, D_max)` |
|---|---|---|---|
| **单臂 Franka / WidowX（末端位姿 EEF 控制）** | **`D_valid = 7`**（若用 `Rotate6D` 则为 `10`） | `[Δx, Δy, Δz, Δroll, Δpitch, Δyaw, gripper]`（3D 平移增量 + 3D 旋转增量 + 1 维夹爪开合） | $\pi_0$ 内部零填充至 `(1, 50, 32)`（仅前 7 列有效，后 25 列用 `action_mask=0` 屏蔽） |
| **双臂 ALOHA（关节空间 Joint 控制）** | **`D_valid = 14`** | `[左臂 6 个关节角(rad), 左爪开度, 右臂 6 个关节角(rad), 右爪开度]` | $\pi_0$/SmolVLA 为 `(1, 50, 32)`（前 14 列有效）；RDT-1B 为 `(1, 64, 128)` |
| **移动双臂 / 人形全身 + 灵巧手（如 Unitree G1 / GR-1）** | **`D_valid = 29 ~ 44+`** | `[左臂 7 + 左灵巧手 6~12 + 右臂 7 + 右灵巧手 6~12 + 腰/躯干 3 + 移动底盘/双腿]` | GR00T N1.7 统一槽位 `(1, 40, 132)`，由 `embodiment_id` 路由进专属编解码头 |

#### （3）完整前向中所有输入/中间/输出张量维度全景清单（以 $\pi_{0.5}$ 控制双臂 ALOHA 为例）

| 位置 | 张量名 | 精确维度符号 | $\pi_{0.5}$ 真机实测数值 (`B=1`) | 含义 |
|---|---|---|---|---|
| **VLM 输入 1** | 多视角图像 `images` | `(B, V, 3, H_img, W_img)` | `(1, 3, 3, 224, 224)` | 3 路相机（头顶 + 左腕 + 右腕），RGB 3 通道，224×224 |
| **VLM 输入 2** | 文本+离散状态 `tokens` | `(B, L_txt)` | `(1, ≤200)` | 任务指令 + 256-bin 离散化当前关节状态 |
| **VLM 缓存** | `vlm_kv_cache` | `L × 2 × (B, n_kv, S_vl, d_head)` | `18 × 2 × (1, 1, ~968, 256)` | 18 层 MQA 的 K/V（3×256 图像 Patch + 文本），**只算 1 次** |
| **Expert 输入 1** | 当前带噪动作 `x_k` | `(B, H, D_max)` | `(1, 50, 32)` | 第 $k$ 步正在被雕刻的动作块（初始 `x_0` 为标准高斯噪声） |
| **Expert 输入 2** | 当前流时间步 `tau_k` | `(B,)` | `(1,)` | 标量（如 `0.0, 0.1, ..., 0.9`），送入 `adaRMSNorm` |
| **Expert 内部** | 隐状态 `h_l` | `(B, H, d_exp)` | `(1, 50, 1024)` | 18 层 Gemma-300M Action Expert 内部特征 |
| **Expert 单步输出** | 预测速度场 `v_k` | `(B, H, D_max)` | `(1, 50, 32)` | 与 `x_k` 严格同形，用于欧拉更新 `x_{k+1} = x_k + Δτ · v_k` |
| **循环结束输出** | 干净归一化动作 `x_N` | `(B, H, D_max)` | `(1, 50, 32)` | 数值分布在 `[-1, 1]` 区间，尚未带物理单位！ |

---

### 4.5 灵魂追问四：输出张量 `(1, H, D)` 是怎么一步步变成真实机械臂“物理控制指令”的？

神经网络吐出的 `x_N` 只是显存里一堆 **`[-1, 1]` 之间的无量纲浮点数**，直接发给电机会瞬间报错甚至炸机！它必须经过 **6 步标准机器人后处理与底层控制管线** 才能驱动真实物理世界：

```mermaid
flowchart TB
    RAW["Action Expert 迭代结束输出 x_N<br/>形状 (1, 50, 32)，数值 ∈ [-1, 1]（无量纲）"] --> P1["① 去 Batch & 切片有效自由度 (Unpadding)<br/>x_N[0, :, :14] → 形状 (50, 14)"]
    P1 --> P2["② 分位数反归一化 (Un-normalization)<br/>读取训练期 norm_stats.json (q01, q99)<br/>a_phys = 0.5*(a_norm + 1)*(q99 - q01) + q01<br/>★ 恢复真实物理单位：弧度 rad / 米 m / 夹爪开度 ★"]
    P2 --> P3["③ 空间还原（若训练用相对空间或 Rotate6D）<br/>• Delta Joint → q_target[k] = q_curr + Δq[k]<br/>• Rotate6D → Gram-Schmidt 正交化 → 3×3 旋转矩阵 R<br/>• 夹爪维度 → 阈值化/死区滤波防抖动"]
    P3 --> P4["④ 动作块队列调度与边界平滑 (50 Hz 队列)<br/>• Receding Horizon: 仅执行前 s=15~25 步即重推理<br/>• Temporal Ensembling (指数加权重叠帧) 或 RTC 拼接<br/>• 异步 RobotClient 每 20ms 弹出 1 帧目标 a_des"]
    P4 --> P5["⑤ 运动学解算与硬件安全护栏 (Safety Guard)<br/>• 若输出末端 EEF (x,y,z,R)：经 IK (Pink/CuRobo) → 目标关节角 q_des<br/>• 关节软限位裁剪 + 最大速度/加速度/加加速度 (Jerk) 限幅 + 自碰撞检查"]
    P5 --> P6["⑥ 底层高频伺服控制 (500 ~ 1000 Hz → 电机电流/力矩)<br/>样条插值至 1000 Hz → PD + 重力补偿控制器：<br/>τ_motor = Kp·(q_des - q) + Kd·(q̇_des - q̇) + τ_gravity<br/>经 EtherCAT / CAN 总线驱动关节电机平滑转动！"]
```

#### 一个真实数字走查示例（以双臂 ALOHA 50 Hz 抓取杯子为例）
1. **循环结束输出**：`x_10` 形状 `(1, 50, 32)`，取第 `0` 步左臂第 1 关节与左爪的归一化输出：`a_norm[0, 0] = +0.20`、`a_norm[0, 6] = -0.85`；
2. **切片有效维**：丢掉 Batch 维与后 18 列填充零 → `(50, 14)`；
3. **反归一化**：查 `norm_stats.json` 知左臂 1 号关节增量范围 `[q01=-0.50 rad, q99=+0.50 rad]`，左爪绝对开度 `[0.0, 1.0]` ⇒ 反算出 `Δq_0 = +0.10 rad`（约 `+5.7°`）、`gripper = 0.075`（闭合抓取）；
4. **相对增量还原绝对目标**：当前时刻观测左臂 1 号关节角 `q_curr = 0.42 rad` ⇒ 目标关节角 `q_target[0] = 0.42 + 0.10 = 0.52 rad`；
5. **队列调度与安全限幅**：将前 25 步目标（覆盖未来 0.5 秒）经 **RTC 平滑**写入端侧 `ActionQueue`，检查单步角速度不超过 `2.0 rad/s` 且在机械限位内；
6. **底层伺服发力**：控制线程每 `20 ms`（50 Hz）取出下一目标点，经 1000 Hz 底层伺服插值与 PD+重力补偿计算出电机目标电流/力矩，通过 CAN/EtherCAT 下发给 14 个关节伺服电机——机械臂便丝滑地向杯子伸出并精准合拢夹爪！

---

## 5. 训练数据格式与工程预处理全链路

再优秀的 Action Expert 如果数据格式、归一化或时间对齐出错，真机成功率也会直接归零。当前具身智能行业存在 **4 大标准训练数据格式** 与 **5 步必备预处理流水线**：

### 5.1 行业四大工业级训练数据格式对比

| 数据格式标准                                          | 代表生态与模型                                                                                  | 磁盘存储结构                                                                                                                          | 核心字段 Schema（单步帧）                                                                                                                                                                      | 优缺点与适用场景                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **LeRobot v2 / v3 (Parquet + MP4)**             | Hugging Face `lerobot` · **SmolVLA** · **OpenPI** · **Isaac GR00T N1.7** | `data/chunk-*/episode_*.parquet`（低频数值表格）+ `videos/observation.images.*/*.mp4`（H.264/AV1 视频流）+ `meta/stats.json`    | `observation.images.{cam}` (MP4 帧)`observation.state` (`float32[D_s]`)`action` (`float32[D_a]`)`timestamp`, `episode_index`, `frame_index`, `task_index`, `action_is_pad` | **2025–2026 事实开源标准**：视频压缩比极高（省 10× 硬盘），支持 `torchcodec` 随机解码与 HF Hub 流式拉取 |
| **RLDS / TFDS (TFRecord)**                      | **Open X-Embodiment (OXE)** · **OpenVLA** · **Octo** · **$\pi_0$** | Google TensorFlow Datasets `episode` 嵌套 `steps` 序列（`.tfrecord` 分片）                                                      | `steps/observation/image` (JPEG bytes)`steps/observation/statesteps/action` (`float32[7]`)`steps/language_instruction` (`string`)                                                    | 覆盖 60+ 公开机器人数据集的早期大一统格式；缺点是强绑定 TF/RLDS 依赖且视频未按帧间压缩                            |
| **HDF5 / Zarr**                                 | **ACT / ALOHA** · **Diffusion Policy** · **UMI** · **RDT-1B**        | 单回合 `.hdf5` 或分块压缩 `.zarr` 多维数组存储                                                                                    | `/observations/images/cam_high`: `(T, 480, 640, 3)/observations/qpos`: `(T, 14)/action`: `(T, 14)`                                                                                     | 结构最简单直观、零框架负担，单机小规模（50–500 条示范）微调开发最快                                              |
| **多模态共训异构打包（Pi / GR00T 工业金字塔）** | **$\pi_{0.5} \sim \pi_1$** · **GR00T N1.7**                                      | 在机器人轨迹之外混排 Web VQA、检测框、高层 `<subtask>`、运动级 `<think>`、回合元数据（`Quality/Speed`）与人类第一视角潜动作视频 | 每条样本带 `modality_mask` / `embodiment_tag` / `advantage_quantile q`                                                                                                                   | 支撑通用基座大模型的核心燃料；需严格做数据集重采样权重配平                                                        |

### 5.2 送入 Action Expert 前的 5 步黄金预处理流水线

1. **动作空间标准化（最影响泛化的决策！）**：
   - **绝对关节角 vs 相对关节增量（Delta Joint）**：双臂灵巧操作（ALOHA / $\pi_0$）常用 **Relative Delta**（相对于当前帧 $\mathbf{a}_{t+k} - \mathbf{q}_t$，仅末端夹爪保留绝对值），大幅降低初始位姿偏移敏感度；
   - **跨本体统一末端位姿（EEF）**：**GR00T N1.7** 采用统一 Relative EEF，**X-VLA** 强制将所有机器人的旋转转为 **6D 连续旋转表示 `Rotate6D`**（彻底消灭欧拉角万向锁与四元数双覆盖跳变！），夹爪单独做二值分类；
   - **高维统一槽位 + 有效掩码**：所有异构机器人统一零填充到 $D_{\max}=32$（$\pi_0$/SmolVLA）、$128$（RDT-1B）或 $132$（GR00T N1.7），同时生成布尔掩码 `action_mask`（仅有效 DoF 为 1）与回合尾部越界掩码 `action_is_pad`。
2. **1%–99% 分位数鲁棒归一化（`norm_stats.json`）**：
   绝对不要直接用原始 `min/max`（传感器偶发尖峰毛刺会把正常动作压成一条直线！）。OpenVLA、$\pi_0$、GR00T 均采用 **q01 / q99 分位数归一化** 将每个自由度映射到 **`[-1, 1]`**：
   $$
   \tilde{a}_d = \operatorname{clip}\!\left(2 \cdot \frac{a_d - q_{0.01}^{(d)}}{q_{0.99}^{(d)} - q_{0.01}^{(d)} + 10^{-8}} - 1,\; -1,\; 1\right)
   $$
3. **时间对齐与动作分块切片（Action Chunk Slicing）**：
   在时刻 $t$，取观测 $o_t$（或历史窗口 $o_{t-T_o+1:t}$），向后切取连续 $H$ 步动作 $\mathbf{A}_{t:t+H} = [a_t, a_{t+1}, \dots, a_{t+H-1}]$；当 $t+k \ge T_{\text{ep}}$ 超出回合末尾时，用最后一步静止动作填充并置 `action_is_pad[k] = True`（或允许学习保持静止）。
4. **相机预处理与增强**：ColorJitter + 随机裁剪/仿射（⚠️ **严禁对带左右方位指令的机器人数据做随机水平翻转 `RandomHorizontalFlip`！** 否则“抓左边杯子”会直接教错方向！）。
5. **跨本体数据配比采样**：按数据集规模的 $\alpha$ 次幂（如 $N_i^{0.43}$，$\pi_0$ 原论文公式）平滑降采样超大数据集，避免单一机器人霸占梯度。

---

## 6. Action Expert 全族类 Loss 计算与可运行 PyTorch 核心代码

> **第一次读损失函数？** 先打开零基础双语交互实验室 [从噪声到动作 · Lab 08–15](./Diffusion_Flow_Lab.html#flow2d)（先看 2D 粒子流与 CFM 梯度等价，再到 [Lab 15 动作经验 → 动作专家闭环模拟器](./Diffusion_Flow_Lab.html#expert) 亲手扰动杯子！），配套完整推导见 [Diffusion 与 Flow Matching 数学精读](./Diffusion_and_Flow_Matching_Deep_Dive.md)。动作经验（action experience）是观测、指令、状态与动作的对齐记录；动作专家（Action Expert）是从这些记录学习的模块。先从同一回合切出 $H$ 帧动作，再给补齐的时间步和无效维度打掩码。一次专家前向改的是**整块**动作的猜测，不是让机器人走一帧。

不同族类的 Action Expert 拥有各自最匹配的训练 Loss，下面按 **6 大主流损失范式** 精确展开：

### 6.1 范式 1：掩码最优传输条件流匹配损失（Masked OT-CFM — $\pi_0 / \pi_{0.5} / \text{GR00T} / \text{SmolVLA} / \text{FLOWER}$ 行业第一主流）

给定真值动作块 $\mathbf{A}_0 \in \mathbb{R}^{B\times H\times D}$、有效维度与边界掩码 $\mathbf{M} \in \{0,1\}^{B\times H\times D}$、高斯噪声 $\boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$：

1. **偏向高噪声区的 Beta 时间步采样**（为什么不用均匀采样？因为高噪声区决定了“从噪声中辨认整体动作大方向”，对复杂视觉条件最难！）：
   $$
   u \sim \operatorname{Beta}(\alpha=1.5,\; \beta=1.0), \qquad \tau = (1 - u)\cdot 0.999 \quad (\text{GR00T 约定: } \tau=0\text{ 噪声}\to\tau=1\text{ 数据})
   $$
2. **直线插值与掩码速度场 MSE 损失**：
   $$
   \mathbf{A}^\tau = (1-\tau)\boldsymbol{\epsilon} + \tau \mathbf{A}_0, \qquad \mathcal{L}_{\text{CFM}}(\theta) = \frac{\sum_{b,h,d} M_{b,h,d}\,\big\|v_\theta(\mathbf{A}^\tau, \tau, \text{KV}_{\text{VLM}})_{b,h,d} - (\mathbf{A}_0 - \boldsymbol{\epsilon})_{b,h,d}\big\|_2^2}{\sum_{b,h,d} M_{b,h,d} + 10^{-6}}
   $$

### 6.2 范式 2：Knowledge Insulation 联合停梯度双损失（$\pi_{0.5} \sim \pi_1$ 旗舰防遗忘标准）

![Knowledge Insulation 停梯度知识绝缘架构](../figures/pi_series/fig05_knowledge_insulation.png)
*原图来源：Driess et al., **Knowledge Insulation**, [`arXiv:2505.23705`](https://arxiv.org/pdf/2505.23705#page=2), Fig. 1, PDF 第 2 页。*

为了**同时**获得“VLM 强语义泛化 + 5× 快训练收敛 + 50Hz 连续灵巧控制”，$\pi_{0.5}$ 与 Knowledge Insulation 用一套统一双损失训练 VLM 与 Action Expert：

$$
\mathcal{L}_{\text{KI}}(\theta_{\text{VLM}}, \theta_{\text{exp}}) = \underbrace{\mathcal{L}_{\text{CE}}\big(\text{VLM}(o_t, \ell),\; y_{\text{Web / CoT / FAST}}\big)}_{\text{仅更新 }\theta_{\text{VLM}}\text{（塑造极强视觉-语言-动作语义）}} + \alpha \cdot \underbrace{\mathcal{L}_{\text{CFM}}\Big(\text{Expert}\big(\mathbf{A}^\tau,\; \tau,\; \operatorname{sg}(\text{KV}_{\text{VLM}})\big),\; \mathbf{u}_\tau\Big)}_{\text{经 }\operatorname{stop\_grad}\text{ 隔离，仅更新 }\theta_{\text{exp}}\text{！}}
$$

其中 $\alpha = 10.0$（$\pi_{0.5}$ 实测值），$\operatorname{sg}(\cdot)$ 表示 `detach()` 截断梯度：VLM 靠离散 FAST Token + Web VQA + 子任务 CoT 快速学好表征，Action Expert 专注把这些表征译成 50Hz 丝滑连续流，**互不干扰、两全其美**！

### 6.3 范式 3：APT 两阶段贝叶斯先验-似然损失（`arXiv:2606.12366`, 2026 新突破）

![APT 两阶段 Action Expert 预训练总览](../figures/action_expert_deepdive/fig04_apt_two_stage_pretraining.png)
*原图来源：Xu et al., **APT: Action Expert Pretraining**, [`arXiv:2606.12366`](https://arxiv.org/pdf/2606.12366#page=3), Fig. 2, PDF 第 3 页。*

> **为什么随机初始化的 Action Expert 会毁掉 OOD 语言泛化？** APT 指出一条常被忽视的数据不平衡规律：一条长 $T$ 步的机器人轨迹包含 $T$ 帧不同画面与动作，却只共享 **1 条语言指令**！当随机初始化的 Action Expert 一上来就和 VLM 联合训练，它会疯狂走捷径——只看视觉猜动作、无视语言，并向 VLM 回传高噪声捷径梯度！
> **APT 贝叶斯分解解法**：将策略分解为 **视觉-动作先验 × 语言似然**：
>
> $$
> \pi(\mathbf{a}\mid \mathbf{v}, \ell) \propto \underbrace{\pi^p(\mathbf{a}\mid \mathbf{v})}_{\text{Stage 1: 冻结 VLM + 屏蔽语言 [MASK]，预训 VA 先验}} \cdot \underbrace{L(\ell \mid \mathbf{v}, \mathbf{a})}_{\text{Stage 2: 拷贝 Expert 权重，注入语言经门控联合对齐}}
> $$
>
> 论文实测（Fig. 4）证明这套两阶段法可即插即用于 $\pi$-style 与 GR00T-style 各类 Action Expert，在未见物体/组合指令（OOD）上带来大幅泛化提升！

### 6.4 范式 4 / 5 / 6：DDPM 损失、连续 L1 / 混合 BCE、以及 RL 优势条件损失

| 损失范式                                       | 代表模型                                                                 | 精确数学公式                                                                                                                                           | 适用场景与特点                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| **DDPM 噪声 / $x_0$ 回归**             | CogACT ($\epsilon$-pred) · RDT-1B ($x_0$-pred)                      | $\mathcal{L}_{\text{DDPM}} = \mathbb{E}_{t,\epsilon}\big\|\hat{x}_0(\sqrt{\bar{\alpha}_t}x_0+\sqrt{1-\bar{\alpha}_t}\epsilon, t, c) - x_0\big\|_2^2$ | RDT-1B 证实低维有界机器人动作直接预测干净 $x_0$ 比预测白噪声 $\epsilon$ 更平滑稳定 |
| **并行连续 L1 / 混合 BCE**               | OpenVLA-OFT · **X-VLA**                                           | OFT: $\frac{1}{KD}\sum\|\hat{a}-a\|_1$；X-VLA: $\mathcal{L}_{\text{MSE}}(\text{xyz, Rot6D}) + \mathcal{L}_{\text{BCE}}(\text{gripper})$            | OFT 1 步直出快 50×；X-VLA 把离散开合的夹爪改用 BCE 避免夹爪半开半合抖动               |
| **RL 后训练（RECAP / $\pi_1$ / FPO）** | $\pi^*_{0.6}$ · **$\pi_1$** · **FPO (`2510.09976`)** | $\pi_1$: 分布 TD 同训 $V/Q$ 得连续分位数 $q\in[0,1]$ 条件化 Flow；FPO: 用 CFM Loss 差值近似 PPO 似然比做裁剪策略梯度                             | 突破专家遥操作纯模仿天花板，将真机吞吐翻倍（>2×）、失败率减半                         |

### 6.5 完整可运行 PyTorch 核心实现：Action Expert（`adaRMSNorm` + KI `stop_grad` + Masked OT-CFM + KV-Cache 推理）

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class AdaRMSNorm(nn.Module):
    """π0.5 / π1 风格 Adaptive RMSNorm（带零初始化残差门控）"""
    def __init__(self, dim: int, cond_dim: int, eps: float = 1e-6):
        super().__init__()
        self.eps = eps
        self.mod = nn.Linear(cond_dim, 3 * dim)
        nn.init.zeros_(self.mod.weight)
        nn.init.zeros_(self.mod.bias)  # 第 0 步 gate=0 → 严格恒等映射，绝不炸 Loss

    def forward(self, x: torch.Tensor, cond: torch.Tensor):
        scale, shift, gate = self.mod(F.silu(cond)).chunk(3, dim=-1)
        rms = torch.rsqrt(x.pow(2).mean(dim=-1, keepdim=True) + self.eps)
        x_norm = x * rms * (1.0 + scale.unsqueeze(1)) + shift.unsqueeze(1)
        return x_norm, gate.unsqueeze(1)

def compute_ki_flow_loss(vlm, action_expert, obs, clean_actions, action_mask, fast_labels=None, alpha=10.0):
    """Knowledge Insulation 联合训练单步（GR00T 约定: tau=0 噪声 -> tau=1 真值动作）"""
    B, H, D = clean_actions.shape
    device = clean_actions.device

    # 1. VLM 前向：提取多模态 Prefix KV Cache，并计算离散 FAST / Web / CoT 交叉熵损失
    vlm_kv_cache, loss_vlm_ar = vlm.forward_prefix_and_ar(obs, fast_labels)

    # 2. Knowledge Insulation 核心：截断梯度，绝不让随机 Action Expert 噪声梯度破坏 VLM！
    insulated_kv = [(k.detach(), v.detach()) for (k, v) in vlm_kv_cache]

    # 3. 偏向高噪声区的截断 Beta(1.5, 1.0) 时间步采样 + 直线插值加噪
    u = torch.distributions.Beta(1.5, 1.0).sample((B,)).to(device)
    tau = (1.0 - u) * 0.999                                # 集中在 tau -> 0 (高噪声区)
    eps = torch.randn_like(clean_actions)
    noisy_actions = (1.0 - tau[:, None, None]) * eps + tau[:, None, None] * clean_actions
    target_vel = clean_actions - eps                       # 恒定直线速度场 A_0 - eps

    # 4. Action Expert 单次前向预测速度场 + 有效维度/边界掩码 MSE
    pred_vel = action_expert(noisy_actions, tau, insulated_kv)
    sq_err = (pred_vel - target_vel).pow(2) * action_mask
    loss_cfm = sq_err.sum() / (action_mask.sum() + 1e-6)

    return loss_vlm_ar + alpha * loss_cfm, {"loss_ar": loss_vlm_ar.item(), "loss_cfm": loss_cfm.item()}

@torch.no_grad()
def sample_action_chunk_euler(vlm, action_expert, obs, H=50, D=32, num_steps=10):
    """实机高频推理：VLM Prefix 只算 1 次，轻量 Expert 复用 KV Cache 跑 K 步欧拉积分"""
    vlm_kv_cache = vlm.encode_prefix_kv(obs)               # 只执行 1 次！
    x = torch.randn((1, H, D), device=vlm_kv_cache[0][0].device)
    dt = 1.0 / num_steps
    for i in range(num_steps):
        tau = torch.full((1,), i * dt, device=x.device)
        v_pred = action_expert(x, tau, vlm_kv_cache)       # 每步仅 ~3–5 ms
        x = x + dt * v_pred
    return x                                               # 反归一化后直接下发控制队列
```

---

## 7. Action Expert 端到端多阶段训练配方与避坑指南

结合 $\pi_0 \sim \pi_1$、GR00T N1.7、SmolVLA、FLOWER、X-VLA 与 APT 的一线工程实证，训练一个既听懂复杂指令又具备 50 Hz 灵巧手感的 Action Expert，行业已收敛至 **标准四阶段训练配方（4-Stage Playbook）**：

```mermaid
flowchart LR
    S0["Stage 0 · 底座初始化<br/>• 经典路线：选强 VLM 中间层 (L/2)<br/>• 前沿 π₁ 路线：纯文本 LLM + 从零动作接地 ViT<br/>• APT 路线：冻结 VLM 预训 VA 先验"] --> S1["Stage 1 · 跨本体大规模预训练<br/>• FAST/Web/CoT 离散 CE 训 VLM<br/>• KI stop_grad + Masked OT-CFM 训 Expert<br/>• 可选：非对称未来视频流匹配共训"]
    S1 --> S2["Stage 2 · 目标本体后训练 / SFT<br/>• 按目标机器人微调 (全参 / LoRA / 1% SoftPrompt)<br/>• 加入 State Dropout (0.2) + Training-Time RTC<br/>• 混合 10-20% 预训练数据防过拟合"]
    S2 --> S3["Stage 3 · 真机经验 / RL 精炼<br/>• RECAP / π₁ 并行 Value (V/Q) 连续分位数 q<br/>• 或 FPO / ConRFT 在线强化学习<br/>• EMA 权重导出 ONNX / TensorRT BF16"]
```

### 7.1 六条经论文消融验证的黄金超参与避坑红线

| 工程项                        | 工业推荐默认值                                                                                                                  | 背后的实证依据与踩坑教训                                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **优化器与权重衰减**    | `AdamW` ($\beta_1=0.9, \beta_2=0.95$, `wd=1e-2` 或 `0.0`) + Cosine LR + **BF16 混合精度**                         | DiT/Flow Expert 对数值范围敏感，优先 BF16 而非 FP16，防梯度下溢                                                                    |
| **差异化学习率**        | Action Expert: `$1\times 10^{-4} \sim 3\times 10^{-4}$`；解冻 VLM: `$1\times 10^{-5} \sim 2.5\times 10^{-5}$`（差 5–10×） | 若 VLM 与随机 Expert 用同高学习率且无 KI，数千步内语言泛化即崩盘                                                                   |
| **EMA（指数滑动平均）** | 必开！`decay = 0.999` ~ `0.9999`，推理一律加载 EMA 权重                                                                     | 扩散/流匹配原始权重步间震荡明显，EMA 直接带来机械臂轨迹平滑度质变                                                                  |
| **训练 Epoch 深度**     | 单任务微调需训到足够深（OpenVLA 实证需 **20–27 epochs / L1 < 0.01**；SmolVLA/GR00T 数万步）                              | 切勿套用 LLM 的 “1–2 Epoch” 经验！机器人动作回归在训练早期看似 Loss 平稳，真机却抓不准毫米级物体                                |
| **防本体状态偷懒**      | **State Dropout (`p=0.2`)**（GR00T N1.7）+ 多视角轻量色彩增强                                                           | 遥操作数据中 $a_t$ 与 $q_t$ 高度自相关，不加状态 Dropout 会导致策略闭着眼睛走开环死轨迹                                        |
| **推理部署加速**        | `torch.compile(max-autotune)` / **TensorRT Engine** + Prefix KV Cache + **RTC / Async Queue**                     | GR00T N1.7 经 TensorRT 在 RTX PRO 6000 达 **~40 Hz**、Jetson Thor 达 **~28 Hz**；SmolVLA 异步栈在消费级 GPU 零停顿闭环 |

---

## 8. 工程选型决策树：你的团队该选哪一族 Action Expert？

| 研发场景与硬件预算                                                               | 强烈推荐族类与代表基座                                                                                                   | 核心理由                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| **单消费级 GPU（RTX 4090 / 24GB）、低成本开源机械臂（SO-100 / ALOHA）**    | **Family B（SmolVLA 450M）** 或 **Family D（VLA-Adapter 97M）** 或 **Family C（FLOWER 947M, 1.85GB）** | 显存极低、单卡 8 小时内即可出真机成果，LeRobot 生态与异步客户端开箱即用          |
| **多构型/人形/灵巧手工业落地，需要快速切换不同 VLM 与 TensorRT 部署**      | **Family C（Isaac GR00T N1.7）** 或 **X-VLA (0.9B + 1% Soft Prompt)**                                        | VLM 与 DiT 彻底解耦、自带 32 路本体路由 / 132D 槽位 / 内置 RTC 与生产级 TRT 脚本 |
| **追求极限 50 Hz 细粒度双臂灵巧操作 + 强开放指令泛化（有 8×H100+ 算力）** | **Family A（$\pi_{0.5}$ OpenPI + Knowledge Insulation）** 或 **LingBot-VLA**                               | 逐层 Joint Self-Attention 保留最细腻多视角空间特征，KI 守住 VLM 语言泛化         |
| **单峰高吞吐工业节拍任务（追求 >100 Hz 极简 1 步直出）**                   | **Family E（OpenVLA-OFT 并行 L1）**                                                                                | 无需迭代去噪与调度调参，1 次前向输出整块动作，LIBERO 97.1%                       |
| **下一代长程自主研究前沿（视频世界模型 + 在线 RL + 单步极速）**            | **Family G（$\pi_1$ 范式 / Fast-WAM 非对称训练期视频 + PSF 稀疏路由 + Drift-WAM 单步）**                         | 兼得“训练期稠密物理动力学监督”与“推理期 <50ms 零视频开销”                    |

---

## 9. 全文方法名与缩略词全称精讲词典

| 缩略词 / 术语                     | 英文全称                                                        | 中文释义与本文核心定位                                                                                                                      |
| --------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Action Expert**           | Continuous Action Expert / Action Head                          | 挂载在 VLM 旁侧或末端的专用高频连续动作生成子网络（System 1 小脑），负责把低频语义译为 20–200 Hz 连续轨迹                                  |
| **MoT**                     | Mixture-of-Transformers                                         | 专家混合 Transformer：VLM 骨干与 Action/Video/Value 专家保留独立权重，每层在 Joint Self-Attention 中共享交互（$\pi_0\sim\pi_1$ 核心结构） |
| **DiT**                     | Diffusion Transformer                                           | 用纯 Transformer 取代卷积 U-Net 的扩散/流匹配主干（Peebles & Xie, `2212.09748`），GR00T / CogACT / FLOWER / RDT-1B 的底层母版             |
| **OT-CFM**                  | Optimal-Transport Conditional Flow Matching                     | 最优传输条件流匹配：用直线插值 $(1-\tau)\epsilon + \tau A_0$ 学习恒定速度场 $A_0 - \epsilon$，4–10 步欧拉积分即可高质量生成            |
| **adaLN-Zero / adaRMSNorm** | Adaptive LayerNorm-Zero / Adaptive RMSNorm                      | 由时间步条件回归 `(scale, shift, gate)` 并零初始化门控的自适应归一化层，保障深层 Action Expert 稳定收敛                                   |
| **Global-AdaLN**            | Action-Space Global Adaptive LayerNorm                          | FLOWER (`2509.04996`) 提出的跨层共享主调制矩阵 + 逐层轻量 LoRA 方案，直省 20%–30% DiT 参数量                                             |
| **QK-Norm**                 | Query-Key Normalization                                         | 在注意力点积前对 Query 与 Key 独立施加 RMSNorm，防止深层 Flow/Diffusion Transformer 注意力 logit 爆炸                                       |
| **KI**                      | Knowledge Insulation                                            | 知识绝缘（`2505.23705`）：在 VLM KV Cache → Action Expert 间插入 `stop_gradient`，防随机动作梯度洗掉 VLM 开放语言能力                  |
| **APT**                     | Action Expert Pretraining                                       | 两阶段贝叶斯动作专家预训练（`2606.12366`）：Stage 1 冻结 VLM + 屏蔽语言预训 VA 先验，Stage 2 逐层门控注入语言联合对齐                     |
| **Soft Prompt**             | Cross-Embodiment Learnable Soft Prompts                         | X-VLA (`2510.10274`) 为每个机器人数据源分配的轻量可学习前缀向量，吸收硬件异构，适配新机仅需微调 1% 参数                                   |
| **Rotate6D**                | 6D Continuous Rotation Representation                           | 用旋转矩阵前两列（6 个实数）经 Gram-Schmidt 正交化表示 3D 姿态，避免欧拉角奇点与四元数双覆盖不连续                                          |
| **RTC**                     | Real-Time Chunking                                              | 实时分块平滑（`2506.07339` / `2512.05964`）：通过前缀冻结与重绘消除异步推理下新旧动作块切换边界的加速度突变                             |
| **FiLM**                    | Feature-wise Linear Modulation                                  | 特征级线性调制：由条件向量输出逐通道缩放与平移 $(1+\gamma)\odot h + \beta$，用于 Diffusion Policy 1D U-Net 与 OpenVLA-OFT+ ViT            |
| **mRoPE**                   | Multi-View Rotary Position Embedding                            | $\pi_1$ 采用的共享时间原点多视角旋转位置编码，保证丢相机或动态变更动作块长度时其余 Token 位置编码不变                                     |
| **RHC**                     | Receding Horizon Control                                        | 滚动时域控制：每次预测未来 $H$ 步动作块，但只执行前 $s < H$ 步后立刻根据最新观测重规划                                                  |
| **EMA**                     | Exponential Moving Average                                      | 指数滑动平均权重，几乎所有扩散与流匹配动作专家推理阶段必用的轨迹平滑稳定技术                                                                |
| **RLDS / LeRobot / Zarr**   | Reinforcement Learning Datasets / HF LeRobot Parquet+MP4 / Zarr | 具身智能三大主流离线轨迹存储标准格式                                                                                                        |

---

## 10. 正文引用原论文与自绘插图清单（共 11 张）

|  # | 插图文件 | 来源与展示内容 |
| -: | --- | --- |
|  0 | `action_expert_deepdive/pi_action_expert_architecture.png` ([`.svg`](../figures/action_expert_deepdive/pi_action_expert_architecture.svg)) | **自绘三栏电路级总图**：以 $\pi_0/\pi_{0.5}\to\pi_1$ 为蓝本的 18 层 MoT Action Expert 完整逐层模型结构（A–H 八大放大子面板） |
|  1 | `action_expert_deepdive/fig00_action_expert_7_families.svg` | **自绘矢量总图**：Action Expert 七大核心族类拓扑、代表模型与 Loss 全景 |
|  2 | `action_expert_deepdive/fig00b_action_expert_layer_anatomy.svg`                                             | **自绘工程蓝图**：Action Expert 5 级逐层张量流 + 四大主流注意力掩码矩阵                                           |
|  3 | `action_expert_deepdive/fig06_mechanistic_override_rates.png`                                               | **原论文**：Mechanistic VLA (`2603.19233`) Fig. 2, p. 8 — 五大 VLA 动作专家激活覆写实证                        |
|  4 | `pi_series/fig01_pi0_architecture.png`                                                                      | **原论文**：$\pi_0$ (`2410.24164v4`) Fig. 3, p. 4 — Family A MoT 逐层共享注意力专家                          |
|  5 | `smolvla/fig1_p1.png`                                                                                       | **原论文**：SmolVLA (`2506.01844`) Fig. 1, p. 1 — Family B 截半 VLM + 奇偶交错 SA/CA 轻量专家                  |
|  6 | `action_expert_deepdive/fig01_flower_architecture.png`                                                      | **原论文**：FLOWER (`2509.04996`) Fig. 2, p. 4 — Family C 中间层模态融合 Flow Transformer                      |
|  7 | `action_expert_deepdive/fig02_flower_global_adaln.png`                                                      | **原论文**：FLOWER (`2509.04996`) Fig. 3, p. 4 — Standard AdaLN vs Global-AdaLN + LoRA 块内部对照              |
|  8 | `action_expert_deepdive/fig03_xvla_heterogeneity_comparison.png`                                            | **原论文**：X-VLA (`2510.10274`) Fig. 2, p. 4 — 四种跨本体异构处理方案对比（Soft Prompt）                      |
|  9 | `action_expert_deepdive/fig05_apt_gated_fusion_expert.png`                                                  | **原论文**：APT (`2606.12366`) Fig. 3, p. 4 — Family D 逐层 VLM 门控融合 Action Expert                         |
| 10 | `pi_series/fig05_knowledge_insulation.png` & `action_expert_deepdive/fig04_apt_two_stage_pretraining.png` | **原论文**：Knowledge Insulation (`2505.23705`) Fig. 1 & APT (`2606.12366`) Fig. 2 — 两大防 VLM 退化训练范式 |

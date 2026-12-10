# 闭源产业级 VLA 三大范式深度解析：RT-2、Gemini Robotics（1.0→2.5）与 Figure Helix（01→2.5）

> 本文基于本地闭源档案 `open_repos/VLA/closed_source/`（`RT-2/README.md`、`Gemini-Robotics/README.md`、`Helix/README.md`）以及 Google DeepMind 三篇核心论文（RT-2, Brohan et al. 2023; Gemini Robotics, 2025-03; Gemini Robotics 1.5, 2025-10）和公开技术报告撰写，系统剖析并横向对比定义行业技术路线的三大闭源标杆：**RT-2（Action-as-Text-Token 鼻祖）**、**Gemini Robotics 1.0→2.5（云边具身推理 ER + Thinking VLA + 跨本体 Motion Transfer）** 与 **Figure Helix 01/02/2.5（全板载 S2/S1/S0 三级神经控制 + 人类视频数据缩放）**，并明确界定闭源披露的架构与工程边界。

---

## 0. 核心信息卡片

| 维度 | **RT-2**（VLA 范式定义者） | **Gemini Robotics 系列（1.0 → 1.5 → 2.0 → 2.5）** | **Figure Helix 系列（Helix 01 → 02 → 2.5）** |
|---|---|---|---|
| **核心机构** | Google DeepMind | Google DeepMind | Figure AI |
| **时间线** | 2023-07（CoRL 2023） | 2025-03 (1.0) → 2025-10 (1.5) → 2026 (2.0 / 2.5) | 2025-02 (Helix) → 2026 (Helix 02 → 2.5, 2026-09) |
| **论文 / 技术档案** | arXiv:2307.15818（本地 `closed_source/RT-2/`） | arXiv:2503.20020 (1.0), arXiv:2510.03342 (1.5), 官方 2.0/2.5 博客（本地 `closed_source/Gemini-Robotics/`） | Figure 官方技术博客：Helix / Helix 02 / Helix 2.5（本地 `closed_source/Helix/`） |
| **开放状态** | 闭源（无权重与训练代码） | 闭源（部分 ER API 与合作伙伴访问；开源 ASIMOV 安全基准） | 完全闭源（仅公开架构图、参数量级、频率与真机评测指标） |
| **核心底座 / 规模** | PaLI-X (5B / **55B**)、PaLM-E (**12B**)、PaLI (3B) | 基于 **Gemini 2.0 / 2.5** 构建 **ER（大脑）+ VLA（动作）** 双模型家族（含云端蒸馏主干 + 端侧动作解码器 / On-Device 版） | 全板载多系统：**S2 7B VLM (7–9Hz) + S1 80M 视觉运动策略 (200Hz) + S0 10M 全身神经控制器 (1kHz)** |
| **核心范式定位** | **首次提出 VLA 概念**：将 7-DoF 机器人动作编码为文本 Token，与互联网 VQA 联合微调 | **具身智能体（Agentic Physical AI）**：高层 ER 工具调用/进度估计 + 内生 Thinking VLA + 零对齐跨本体 Motion Transfer | **工业级全板载人形端到端神经架构**：以三层频率分层取代十万行传统 C++ 控步代码，并用人类数据驱动家庭零样本泛化 |
| **核心里程碑指标** | 6,000+ 真机测试，未见物体/背景/环境泛化较 RT-1 提 **2×–3×**，涌现推理/符号/名人识别 **60%**（vs RT-1 17%） | 1.5 单权重零样本跨 ALOHA / Bi-Franka / Apollo 三平台迁移；2.0 全身控制；**2.5 在奔驰产线 Kitting 任务达 96% 成功率** | 02 用 10M 1kHz S0 替代十万行 C++ 全身控制；**2.5 用大规模人类行为数据从零预训练，30 户陌生家庭零样本成功率从 9% 跃升至 56%** |

---

## 1. 问题动机与范式定位

闭源产业实验室之所以持续领先并定义 VLA 的演进节奏，源于它们直面的是**真机开放世界泛化、多本体大规模复用与人形全身商业落地的真实瓶颈**。这三大系列恰好串联起 2023–2026 年 VLA 的三次范式跃迁：

1. **第一代范式定义（RT-2，2023）——证明互联网 VLM 知识可以直接迁移至底层物理控制**：
   在此之前，机器人策略与互联网大模型割裂：要么仅用冻结视觉表征（VC-1/R3M），要么仅把 LLM 当作高层文本规划器（SayCan/PaLM-E）。RT-2 首次证明只要把低维连续动作离散化为文本 Token 并与互联网多模态数据联合微调（Co-Fine-Tuning），55B VLM 的符号推理、多语言、数理与世界知识就能**直接涌现到端到端动作策略中**。但其 1–3Hz 云端串行推理与离散动作表达无法支撑高频双臂灵巧操作。
2. **第二代范式跃迁（Gemini Robotics 1.0 → 2.5，2025–2026）——从“盲动 VLA”进化到“先思考、跨本体、全身协同的物理智能体”**：
   Google DeepMind 将系统明确拆解为 **Embodied Reasoning（ER，System 2 具身推理大模型）** 与 **VLA（System 1 实时动作执行器）**：
   - **1.0**：以云端蒸馏 Gemini 主干 + 端侧动作解码器实现 50Hz 折纸狐狸、打包午餐盒等超高灵巧任务，同时建立 2D/3D 点选、轨迹预测与 ASIMOV 物理安全基线；
   - **1.5**：首次将**显式思维链（Thinking Traces）直接交错嵌入 VLA 内部**（先生成下一步规划与动作描述再吐动作块），并提出 **Motion Transfer（MT）** 让单一权重不经显式动作空间对齐就能在 ALOHA、双臂 Franka 和 Apptronik Apollo 人形间零样本迁移技能；
   - **2.0 → 2.5**：进一步向人形“从脚到指尖”全身智能演进，并在奔驰汽车制造产线 Kitting 分拣中交出 **96% 工业级成功率**。
3. **第三代垂直全板载人形范式（Figure Helix 01 → 02 → 2.5，2025–2026）——极低算力全机载部署与人类数据缩放**：
   与 Google 偏重云端大模型 + 通用多平台不同，Figure AI 针对商业人形机器人（Figure 02/03）“无云依赖、双 GPU 板载、全身 35+ 自由度（含灵巧五指手与双足步行）”的严苛物理约束，开创了 **S2（7–9Hz 7B VLM）+ S1（200Hz 80M 策略）+ S0（1kHz 10M 全身神经控制器）** 的三级实时神经层级，并在 Helix 2.5 中验证了**大规模人类行为视频预训练直接撬动 30 户陌生真实家庭零样本泛化（9% → 56%）**的商业数据飞轮。

---

## 2. 整体架构拆解

### 2.1 RT-2：Action-as-Text-Token 联合微调架构

![RT-2 架构总览](../figures/rt2/fig1_p2.png)
*原图来源：RT-2 Paper Fig. 1, PDF 第 2 页（将 7-DoF 动作离散化为文本 Token 字符串，与互联网 VQA 数据在 PaLI-X / PaLM-E 上联合微调并闭环反分词控制）*

![RT-2 涌现语义推理与泛化示例](../figures/rt2/fig2_p3.png)
*原图来源：RT-2 Paper Fig. 2, PDF 第 3 页（借助互联网预训练知识完成符号理解、物体关系推理、名人识别与 Chain-of-Thought 工具选择）*

- **无架构改动的极简统一接口**：RT-2 直接复用 PaLI-X（ViT + Encoder-Decoder 5B/55B）与 PaLM-E（ViT + Decoder-only 12B），将机器人 8 维动作（1 维终止标志 + 6-DoF 末端位移旋转增量 + 1 维夹爪开合度）均匀 256-bin 离散化后拼成空格分隔字符串 `"terminate Δx Δy Δz Δrx Δry Δrz grip"`（如 `"1 128 91 241 5 101 127"`）。
- **词表映射（Symbol Tuning）**：PaLI-X 词表原生为 $0\sim 1000$ 的每个整数分配了独立 Token，因此直接复用数字 Token；PaLM-E 无此特性，于是**覆写词表最不常用的 256 个 Token**（该技巧后被 OpenVLA 直接沿用）。
- **输出受限解码（Output Constraint）**：执行机器人控制 Prompt 时，在解码阶段屏蔽非动作词表，强制模型只从 256 个合法动作 Token 中采样，同时在 VQA 任务上保留完整自然语言词表。

### 2.2 Gemini Robotics 1.0 → 1.5 → 2.5：ER + Thinking VLA + Motion Transfer 架构

![Gemini Robotics 1.0 家族总览](../figures/gemini_robotics/fig1_p2.png)
*原图来源：Gemini Robotics Paper Fig. 1, PDF 第 2 页（基于 Gemini 2.0 演化出 Gemini Robotics-ER 空间具身推理大脑与 Gemini Robotics 端到端灵巧 VLA 及专精适应阶段）*

![Gemini Robotics 1.0 2D/3D 空间推理与点选能力](../figures/gemini_robotics/fig2_p4.png)
*原图来源：Gemini Robotics Paper Fig. 2, PDF 第 4 页（开放词汇 2D/3D 检测、2D 点选、多视角对应与轨迹/抓取预测）*

![Gemini Robotics 1.5 双模型智能体系统架构](../figures/gemini_robotics_15/fig1_p2.png)
*原图来源：Gemini Robotics 1.5 Paper Fig. 1, PDF 第 2 页（GR-ER 1.5 作为 Orchestrator 支持工具调用/代码执行/搜索/进度检测，GR 1.5 作为 Thinking VLA 生成思维链与多本体动作）*

![Gemini Robotics 1.5 单一权重跨三类机器人零样本控制](../figures/gemini_robotics_15/fig2_p5.png)
*原图来源：Gemini Robotics 1.5 Paper Fig. 2, PDF 第 5 页（同一 GR 1.5 权重直接开箱控制 ALOHA 2、双臂 Franka 与 Apptronik Apollo 人形机器人）*

Gemini Robotics 演进形成了完整的三层协同体系：
1. **云边分离实时推理（1.0，Fig. 14）**：为解决超大规模 VLM 端侧跑不动的问题，Gemini Robotics 1.0 将模型拆分为托管在云端的 **Distilled Gemini Robotics Backbone**（将原本数秒级的 VLM 延迟压缩至百毫秒级）与运行在机器人机载工控机上的 **Local Action Decoder**，接收多视角图像+本体状态+指令输出高频平滑动作块，同时推出可纯离线部署的 **Gemini Robotics On-Device (GRoD)** 轻量版。
2. **智能体编排器 + 内生 Thinking VLA（1.5，Fig. 1）**：
   - **Orchestrator（GR-ER 1.5）**：具备互联网搜索、代码执行、函数调用、2D/3D 点选、多视角成功检测（Multi-view Success Detection）与任务进度百分比估计能力，将开放长程任务（如“按当地垃圾分类规则收拾餐桌”）拆解为子步骤并监控切换。
   - **Thinking VLA（GR 1.5）**：在输出低层动作块之前，模型内部以自然语言交替生成多层级思维链（**Next Step 子步骤预测 + Motion Description 低层运动描述**，如 `"move right arm to the left"`、`"close the gripper"`），不仅大幅提升长程多步任务表现，还自带隐式纠错能力（如右手水瓶滑落至左手附近时，下一条思维链立刻切换为 `"pick up the water bottle with the left hand"`）。
   - **Motion Transfer（MT）**：通过统一架构与多本体联合训练配方，在**无需手工硬对齐各机器人动作空间**的情况下建立跨本体的统一物理交互表征，使单权重直接控制 ALOHA 2、Bi-arm Franka 与 Apollo 人形，甚至将仅在 ALOHA 上采集的技能零样本迁移至 Apollo 人形执行！
3. **2.0 → 2.5 全身工业跃迁**：将控制范围扩展至人形机器人全身协同（双腿+腰部+双臂+灵巧手），并在奔驰产线真实 Kitting 工业分拣场景中验证了 **96%** 的生产级可靠性。

### 2.3 Figure Helix（01 → 02 → 2.5）：全板载 S2 / S1 / S0 三级神经控制架构

Figure AI 针对商业人形机器人独立板载运行（无需云端通信）设计了频率逐级放大 20×→5× 的多系统端到端架构：
- **Helix 01（2025-02，双系统上半身全板载 VLA）**：
  - **System 2（7B 开源预训练 VLM，7–9 Hz）**：低频处理视觉场景与开放语言指令，输出连续潜向量表征（Latent Vector），**不直接输出文本子任务**而是端到端隐式传递给 System 1；
  - **System 1（80M 轻量视觉运动策略，200 Hz）**：高频接收图像与本体状态，以 S2 潜向量为条件实时输出包含头、躯干、双臂与 12-DoF 灵巧手指在内的 **35-DoF 连续高频动作**。全套模型在机器人双板载嵌入式 GPU 上端到端联合训练、实时推理。
- **Helix 02（2026，新增 System 0 实现纯神经全身控制）**：
  - 引入 **10M 参数、1,000 Hz（1 kHz）运行的纯学习型 System 0 全身基础控制器**，直接输出底层关节力矩/位置控制，**彻底替代传统人形机器人超过 100,000 行手写 C++ 运动学/MPC 平衡控制代码**，打通“手-眼-脚-全身平衡”无缝 loco-manipulation。
- **Helix 2.5（2026-09，人类行为数据从零预训练缩放）**：
  - 突破遥操作数据瓶颈，从零使用**大规模人类第一视角/全身行为数据**进行预训练，配合少量真机对齐，将人形机器人在 **30 户完全陌生真实家庭**中的零样本任务成功率从 **9% 一举跃升至 56%**，确立了“人类视频规模化预训练 + S2/S1/S0 全板载执行”的产业新范式。

### 2.4 三大闭源产业范式横向架构对比图（Mermaid）

```mermaid
flowchart TB
    subgraph RT2["范式一: RT-2 (Google DeepMind, 2023) - 云端单一自回归大 VLM"]
        R_IN["单帧RGB + 指令"] --> R_VLM["PaLI-X 55B / PaLM-E 12B<br/>(多TPU云端服务, 1-5 Hz)"]
        R_VLM -->|"受限词表串行解码 8 tokens"| R_ACT["256-bin 离散文本 -> 7D 单步动作"]
    end

    subgraph GR["范式二: Gemini Robotics 1.5 -> 2.5 (Google DeepMind) - 具身大脑 + Thinking VLA"]
        G_USER["长程指令 + 工具/搜索"] --> G_ER["System 2 Orchestrator: GR-ER 1.5<br/>(2D/3D点选, 进度估计, 成功检测, 工具调用)"]
        G_ER -->|"子任务指令"| G_VLA["Thinking VLA: GR 1.5 / 2.5<br/>内生思维链(Next Step + Motion Desc)<br/>+ Motion Transfer 跨本体表征"]
        G_VLA -->|"云端主干 + 端侧解码 / On-Device"| G_ACT["50Hz 连续灵巧/全身动作块<br/>(ALOHA / Franka / Apollo / 产线96%)"]
    end

    subgraph HX["范式三: Figure Helix 01 -> 02 -> 2.5 (Figure AI) - 全板载三级实时神经控制"]
        H_IN["双目/多摄视觉 + 语言 + 人类数据预训练"] --> H_S2["System 2: 7B VLM (7-9 Hz)<br/>输出连续语义潜向量 (板载GPU)"]
        H_S2 -->|"连续潜特征条件"| H_S1["System 1: 80M 视觉运动策略 (200 Hz)<br/>高频视觉+本体 -> 35-DoF 上肢/灵巧手+全身目标"]
        H_S1 -->|"全身运动指令"| H_S0["System 0 (Helix 02+): 10M 神经全身控制器 (1 kHz)<br/>替代10万行C++ MPC -> 实时双足平衡与全身力控"]
    end
```

---

## 3. 核心算法与数学形式化对比

由于三者均属闭源系统，论文与技术博客披露的数学形式化程度各不相同，现将已公开的核心建模机制与未公开的黑盒边界清晰区分如下：

### 3.1 RT-2：联合微调交叉熵 + 受限词表解码（完全公开形式化）
- **动作字符串编码**：对连续 7 维动作做均匀 256-bin 量化，加上二值终止符组成长度为 8 的离散序列 $\mathbf{y}_t = (y_t^{(1)}, \dots, y_t^{(8)})$。
- **Co-Fine-Tuning 混合目标**：在每个训练 Batch 中按配比（如 RT-2-PaLM-E 中机器人数据占 66%，互联网图文占 34%）同时优化互联网 VQA/Caption 与机器人动作的统一自回归交叉熵：
  $$\mathcal{L}_{\text{RT-2}}(\theta) = \lambda_{\text{web}} \mathcal{L}_{\text{CE}}^{\text{Web}}(\theta) + \lambda_{\text{rob}} \sum_{d=1}^{8} \left(-\log p_\theta\!\left(y_t^{(d)} \mid I_t, \ell, y_t^{(<d)}\right)\right)$$
- **受限采样**：推理动作时将 logits 掩蔽至合法 256 动作词表子集 $\mathcal{V}_{\text{act}} \subset \mathcal{V}$，$\hat{y}_t^{(d)} = \arg\max_{v \in \mathcal{V}_{\text{act}}} p_\theta(v \mid \cdot)$。

### 3.2 Gemini Robotics 1.5：交错思维链概率分解与跨本体对齐（概念公开，底层解码器细节闭源）
- **Thinking VLA 分层交错生成**：在时间步 $t$，面对多视角图像 $I_t$、本体状态 $q_t$ 与编排器指令 $\ell$，模型以自然语言生成中间思维轨迹 $\mathbf{z}_t^{\text{think}} = (\text{next\_step}_t, \text{motion\_desc}_t)$，再条件生成动作块 $\mathbf{A}_t$：
  $$p_\theta(\mathbf{z}_t^{\text{think}}, \mathbf{A}_t \mid I_t, q_t, \ell) = p_\theta(\mathbf{z}_t^{\text{think}} \mid I_t, q_t, \ell) \cdot p_\theta(\mathbf{A}_t \mid I_t, q_t, \ell, \mathbf{z}_t^{\text{think}})$$
- **Motion Transfer（MT）机制**：论文仅公开其目标为构建与特定本体运动学解耦的共享动作与交互表征，使跨平台（ALOHA / Bi-Franka / Apollo）无显式维度对齐即可正迁移，但未披露具体的动作头架构（连续流匹配/扩散或潜动作编码细节）及具体损失权重。

### 3.3 Figure Helix 01/02/2.5：三频异步分层端到端耦合（系统级公开，具体损失/架构黑盒）
- **频率解耦链路**：
  $$\mathbf{h}_{\text{S2}} = f_{\text{S2}}(I_{t_{\text{slow}}}, \ell) \;\;(\text{7–9 Hz}) \;\longrightarrow\; \mathbf{u}_{\text{S1}} = f_{\text{S1}}(I_{t_{\text{mid}}}, q_{t_{\text{mid}}}, \mathbf{h}_{\text{S2}}) \;\;(\text{200 Hz}) \;\longrightarrow\; \boldsymbol{\tau}_{\text{S0}} = f_{\text{S0}}(q_{t_{\text{fast}}}, \mathbf{u}_{\text{S1}}) \;\;(\text{1 kHz})$$
- **核心差异**：不同于 Gemini Robotics 1.5 / $\pi_{0.5}$ 以**离散自然语言文本**作为 System 2 → System 1 的桥梁，Helix 的 S2 与 S1 之间通过**连续隐向量端到端反传梯度联合训练**，消除文本瓶颈并支撑 200Hz 灵巧手微调；而 S0 通过大规模仿真强化学习/模仿蒸馏训练出 10M 参数 1kHz 全身控制器，作为 S1 的稳定物理执行底座。

---

## 4. 闭源档案盘点与架构/工程边界剖析

本地 `open_repos/VLA/closed_source/` 目录收录了三大闭源体系的元信息索引档案：
```text
open_repos/VLA/closed_source/
├── RT-2/README.md                  # CoRL 2023 论文索引、PaLI-X 55B / PaLM-E 12B 范式总结
├── Gemini-Robotics/README.md       # 1.0/1.5 论文 + 2.0/2.5 博客索引（含奔驰产线 96% 披露）
└── Helix/README.md                 # Helix / Helix 02 / Helix 2.5 博客演进档案（S2/S1/S0 与 30 户家庭指标）
```

### 4.1 闭源披露透明度与工程复现边界矩阵

| 关键工程要素 | RT-2 | Gemini Robotics 1.0 / 1.5 / 2.5 | Figure Helix 01 / 02 / 2.5 | 开源社区当前最佳可替代方案 |
|---|---|---|---|---|
| **模型架构细节** | **高**（完整公开 PaLI-X/PaLM-E 离散映射与 Co-FT） | **中低**（公开 ER 能力与云边/Thinking 框架，隐藏 VLA 动作头与 MT 具体数学公式） | **中**（公开 7B/80M/10M 参数与 7–9Hz/200Hz/1kHz 频率，隐藏网络具体层结构与人类数据重定向配方） | OpenVLA / OpenPI ($\pi_0, \pi_{0.5}$) / GR00T N1.7 / LingBot-VLA |
| **动作解码与频率** | 公开（1–3Hz @ 55B, ~5Hz @ 5B, 多 TPU 云服务） | 部分公开（1.0 端侧解码 50Hz，云端延迟百毫秒级；GRoD 纯端侧） | 公开频率（7–9Hz / 200Hz / 1kHz 全板载双嵌入式 GPU） | OpenVLA-OFT (78–110Hz) / GR00T N1.7 TRT (Jetson Thor 28Hz) |
| **数据规模与配方** | 较透明（RT-1 13 台机 17 月数据 + PaLI-X/PaLM-E Web 数据） | 闭源（数千任务 ALOHA/Franka/Apollo + Gemini 私有语料） | 闭源（Helix 01 约 500h 双人协同；Helix 2.5 大规模人类行为数据未披露精确小时数与采集管线） | OXE (970k) / LingBot 20k h 真机 / GR00T N1.7 (20k h EgoScale 人类视频) |
| **安全与评测开源** | 无公开权重与评测代码 | 开源 **ASIMOV** 物理安全基准与部分 ER API | 无公开基准与代码（均为自建真机/家庭演示） | LIBERO / RoboTwin 2.0 / SimplerEnv / GM-100 / RoboArena |

---

## 5. 实验结果与关键消融（真实论文与官方披露数据）

### 5.1 RT-2 泛化、涌现与 Co-Fine-Tuning 消融（Paper Tables 1, 5, 6）

- **Language-Table 仿真（Table 1）**：RT-2-PaLI-3B 达 **90 ± 10%**，显著超越 LAVA (77%)、RT-1 (74%)、BC-Zero (72%)。
- **涌现能力定量评测（Table 5，符号理解 / 推理 / 名人识别三大类零样本，全无对应机器人演示）**：

| 模型 | 符号理解均值 (%) | 数学/Logo/营养/多语言推理 (%) | 名人/CelebA 识别 (%) | **涌现能力总均值 (%)** |
|---|---:|---:|---:|---:|
| VC-1 | 11 | 10 | 13 | 11 |
| RT-1（无互联网 VLM 预训练） | 16 | 16 | 20 | 17 |
| RT-2-PaLM-E-12B | 36 | 43 | 43 | 40 (**2.4× RT-1**) |
| **RT-2-PaLI-X-55B** | **82** | **46** | **53** | **60 (3.5× RT-1)** |

- **参数规模与 Co-Fine-Tuning 消融（Table 6，未见物体/背景/环境 6 类平均成功率）**：
  - `5B from scratch`: **9%** → `5B fine-tuning`: **42%** → `5B co-fine-tuning`: **44%**；
  - `55B fine-tuning`: **52%** → **`55B co-fine-tuning`: 63%**（证明扩大 VLM 规模与保留 Web 数据联合微调对 OOD 泛化具有决定性作用）。

### 5.2 Gemini Robotics 1.0 & 1.5 量化评测（真机 A/B 盲测）

1. **Gemini Robotics-ER 1.0 开放词汇 2D 点选（Paper Table 3）**：
   - Paco-LVIS: **71.3%**（vs Gemini 2.0 Flash 46.1% / GPT-4o 16.2% / Molmo-72B 47.1%）；
   - Pixmo-Point: **49.5%**（vs Gemini 2.0 Flash 25.8% / GPT-4o 5.0%）；Where2Place: **45.0%**。
2. **Gemini Robotics 1.0 泛化与超高灵巧专精（Figs. 21 & 23）**：
   - **三轴 OOD 泛化进度分（Fig. 21）**：分布内 **0.88**；指令泛化 OOD 均值 **0.65**（新语言 0.68 vs $\pi_0$ 复现仅 0.04）、视觉泛化 OOD **0.75**（vs $\pi_0$ 复现 0.36）、动作泛化 OOD **0.60**（vs $\pi_0$ 复现 0.11）。
   - **长程灵巧专精（Fig. 23）**：`Lunch-box` 打包 **100%**、`Scoop nuts` **100%**、`Playing cards` **90%**、`Spelling game` **83%**（手绘草图亦 >60%，其余基线均 0%）、`Origami` 折纸狐狸 **45%**（唯一成功方法）。
3. **Gemini Robotics 1.5 跨三本体泛化、Motion Transfer 与 Thinking 消融（Figs. 3, 4, 6，230 项任务基准，汇报 Progress Score）**：

| 机器人平台（同一 GR 1.5 权重） | In-Dist | Instruction Gen | Action Gen | Visual Gen | Task Gen | **Thinking OFF → ON（多步任务，Fig. 6）** |
|---|---:|---:|---:|---:|---:|---|
| **ALOHA 2** | **0.83** (1.0: 0.73) | **0.76** (1.0: 0.53) | **0.54** (1.0: 0.25) | **0.81** (1.0: 0.73) | **0.70** (1.0: 0.44) | 0.26 → **0.55 (+0.29, >2.1×)** |
| **Bi-arm Franka** | **0.74** (GRoD: 0.36) | **0.73** (GRoD: 0.22) | **0.70** (GRoD: 0.34) | **0.77** (GRoD: 0.09) | **0.50** (GRoD: 0.12) | 0.55 → **0.60 (+0.05)** |
| **Apollo Humanoid** | **0.74** (GRoD: 0.32) | **0.62** (GRoD: 0.20) | **0.66** (GRoD: 0.24) | **0.73** (GRoD: 0.16) | **0.63** (GRoD: 0.07) | 0.51 → **0.67 (+0.16)** |

- **Motion Transfer 消融（Fig. 4）**：在全部 3 个平台上，去掉 MT（即使仍混训多本体）在 ALOHA 动作泛化（0.54→0.39）、任务泛化（0.70→0.57）与 Franka 视觉泛化（0.77→0.55）、Apollo 任务泛化（0.63→0.56，单本体更跌至 0.25）上均显著退化。
- **Thinking 消融（Fig. 6）**：开启内生思维链在 ALOHA 长程多步任务上带来超过 **2×** 的进度暴涨（0.26 → 0.55），在 Apollo 人形上提升 **+0.16**（0.51 → 0.67）。
- **Gemini Robotics 2.5 工业落地披露**：官方披露在梅赛德斯-奔驰（Mercedes-Benz）真实汽车产线 Kitting 物料分拣任务中达到 **96%** 成功率。

### 5.3 Figure Helix（01 / 02 / 2.5）官方披露核心里程碑

- **Helix 01（2025-02）**：单一权重实现两台 Figure 人形机器人自然语言协作收纳从未见过的任意家用杂物（零任务特定微调，7B S2 @ 7–9Hz + 80M S1 @ 200Hz，35-DoF 含五指灵巧手）。
- **Helix 02（2026）**：10M 参数 1kHz 神经全身控制器（System 0）替换 10 万+行手写 C++ 控步/全身代码，实现洗碗机装卸、复杂行走操作一体化。
- **Helix 2.5（2026-09）**：通过大规模人类行为数据从零预训练，在 **30 户完全未见过的真实家庭**盲测中，零样本成功率由 **9% 跃升至 56%**（+47% 绝对提升）。

---

## 6. 闭源三巨头 vs 开源主流 VLA 横向对比表

| 维度 | **RT-2 (55B)** | **Gemini Robotics 1.5 / 2.5** | **Figure Helix 02 / 2.5** | **$\pi_{0.5}$ (开源权重)** | **Isaac GR00T N1.7 (开源)** | **LingBot-VLA (开源)** |
|---|---|---|---|---|---|---|
| **开放性** | 闭源 | 闭源（部分 API） | 闭源 | 半开源（权重/Flow代码开源） | 开源可商用（Apache 2.0） | 开源可商用（Apache 2.0） |
| **系统层级** | 单体 VLM (1–5Hz) | 双模型：云端 ER + Thinking VLA (50Hz) | **全板载三层：S2 (7–9Hz) + S1 (200Hz) + S0 (1kHz)** | 单模型双角色（CoT + MoT Flow） | 双系统（VLM + DiT Flow + SONIC） | 双专家 MoT + 深度蒸馏 |
| **高层推理 / 思维链** | CoT Prompting | **原生多级 Thinking VLA + ER 工具调用** | S2 连续隐向量隐式推理 | 显式子任务语言 CoT | 隐式 VLM 语义 | 原子子任务指令 |
| **跨本体与人类数据** | 单平台（后推 RT-2-X） | **MT 零对齐跨三平台迁移** | **大规模人类行为数据从零预训练 (30户家庭 56%)** | 104 场景跨构型 + Web VQA | 20k h EgoScale 人类视频 + Relative EEF | 20k h 9 构型双臂真机 |
| **核心落地指标** | 涌现语义 60% | **奔驰产线 Kitting 96%** | **1kHz 替十万行 C++；30 户家庭 56%** | 3 户全新真实家庭长程清理 | GR-1 真机 76.8%；Thor 28Hz | GM-100 跨 4 平台均值第一 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性与行业挑战
1. **闭源黑盒的可验证性与复现壁垒**：RT-2 虽论文详尽但无法微调；Gemini Robotics 1.5/2.5 与 Helix 02/2.5 均隐藏了最核心的训练配方（如 Motion Transfer 的具体损失与结构、Helix 2.5 人类视频数据的重定向与滤波管线），学术界难以独立审计评测口径或直接二次开发。
2. **云端依赖 vs 机载算力的终极权衡**：RT-2 与 Gemini Robotics 1.0/1.5 依赖云端大模型获得顶级开放世界推理，但在弱网工厂、隐私家庭与高动态防摔倒场景下面临通信抖动与云服务成本风险；Helix 全板载路线虽解决延迟与隐私问题，却受限于嵌入式 GPU 显存，S2 被限制在 ~7B 级别，复杂工具调用与开放世界百科深度不如云端前沿大模型。
3. **从“实验室 90%”到“真实陌生家庭 99%+”的最后一公里**：即便在 Helix 2.5 取得突破性的 30 户家庭 56% 零样本成功率后，距离消费级家庭日常无人值守可靠性（>99%）仍有漫长距离。

### 7.2 实践启示
- **分层异步多频率架构已成为工业级通用人形的绝对共识**：无论是 Google 的 `ER (秒级) + VLA (50Hz)`，还是 Figure 的 `S2 (7–9Hz) + S1 (200Hz) + S0 (1kHz)`，亦或是开源界的 `GR00T N1.7 + GEAR-SONIC`，都彻底告别了 RT-2 式“用单个 55B 自回归模型硬跑 1Hz 闭环”的早期路径。
- **Thinking-Before-Acting（具身思维链）是长程任务的必备能力**：Gemini Robotics 1.5（ALOHA 多步 0.26→0.55）与 $\pi_{0.5}$ 共同印证，让 VLA 在输出动作前先产出显式子步骤/运动意图，不仅大幅提升长程成功率，更能自然涌现失败后的自适应重规划。
- **“大规模人类视频预训练 + 跨本体动作迁移”是打破遥操作成本墙的唯一出路**：从 GR00T N1.7 的 20k 小时 EgoScale、Gemini 1.5 的 Motion Transfer 到 Helix 2.5 的人类行为从零预训练，2026 年的胜负手已从“谁堆的遥操作真机多”转向“谁能最高效地把海量廉价人类行为视频转化为跨本体物理先验”。

### 7.3 完整参考文献
1. Brohan, A., Brown, N., Carbajal, J., Chebotar, Y., Chen, X., Choromanski, K., Ding, T., Driess, D., Dubey, A., Finn, C., Florence, P., Fu, C., Arenas, M. G., Gopalakrishnan, K., Han, K., Hausman, K., Herzog, A., Hsu, J., Ichter, B., Irpan, A., Joshi, N., Julian, R., Kalashnikov, D., Kuang, Y., Leal, I., Lee, L., Lee, T.-W. E., Levine, S., Lu, Y., Michalewski, H., Mordatch, I., Pertsch, K., Rao, K., Reymann, K., Ryoo, M., Salazar, G., Sanketi, P., Sermanet, P., Singh, J., Singh, A., Soricut, R., Tran, H., Vanhoucke, V., Vuong, Q., Wahid, A., Welker, S., Wohlhart, P., Wu, J., Xia, F., Xiao, T., Xu, P., Xu, S., Yu, T., & Zitkovich, B. (2023). *RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control*. CoRL 2023 (arXiv:2307.15818).
2. Gemini Robotics Team, Google DeepMind. (2025). *Gemini Robotics: Bringing AI into the Physical World*. arXiv:2503.20020.
3. Gemini Robotics Team, Google DeepMind. (2025). *Gemini Robotics 1.5: Pushing the Frontier of Generalist Robots with Advanced Embodied Reasoning, Thinking, and Motion Transfer*. arXiv:2510.03342.
4. Google DeepMind. (2026). *Gemini Robotics 2 brings whole-body intelligence to robots* & *Gemini Robotics 2.5 accelerates real-world physical intelligence*. Official Technical Blogs.
5. Figure AI. (2025–2026). *Helix: A Vision-Language-Action Model for Generalist Humanoid Control*; *Helix 02*; *Helix 2.5: Zero-Shot 30-Home Generalization*. Official Technical Blogs (`figure.ai/news/helix*`).
6. Open X-Embodiment Collaboration et al. (2023). *Open X-Embodiment: Robotic Learning Datasets and RT-X Models*. arXiv:2310.08864.

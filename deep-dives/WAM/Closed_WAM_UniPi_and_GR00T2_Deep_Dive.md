# 闭源标杆 WAM 深度解析：从级联鼻祖 UniPi（2023）到工业级旗舰 NVIDIA GR00T 2 & Turbo（2026）

---

## 0. 核心信息卡片

| 维度 | **UniPi**（级联 WAM 鼻祖，2023-01） | **NVIDIA GR00T 2 / GR00T 2 Turbo**（工业级 WAM 里程碑，2026-11） |
|---|---|---|
| **发布载体与时间** | *Learning Universal Policies via Text-Guided Video Generation*（NeurIPS 2023 / arXiv:2302.00111，2023-01-31） | *GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation*（CoRL 2026 / NVIDIA GEAR 白皮书与官网发布，2026-11） |
| **研发机构** | MIT / Google DeepMind / UC Berkeley（Yilun Du, Mengjiao Yang, Bo Dai, Joshua Tenenbaum, Dale Schuurmans, Pieter Abbeel 等） | NVIDIA GEAR Lab（Jim Fan / Yuke Zhu 团队） |
| **开源状态（2026-12）** | **闭源**（无官方完整训练代码；本地档案：`open_repos/WAM/closed_source/UniPi/README.md`） | **模型与代码暂未开源**（计划中；同步开源 10 万小时人类第一视角子集 [`nvidia/PhysicalAI-Human-1M-100K`](https://huggingface.co/datasets/nvidia/PhysicalAI-Human-1M-100K)；本地档案：`open_repos/WAM/closed_source/GR00T-2/README.md`） |
| **模型底座与规模** | Imagen Video 风格文本条件像素视频扩散 U-Net（低分生成 + 时序超分）+ 独立轻量任务专用 IDM | **GR00T 2**：基于 **Cosmos-Predict2.5-2B** 初始化的单 DiT 联合视频-动作流匹配 + 每本体小动作头；<br>**GR00T 2 Turbo**：2B 精简联合 DiT + **Wan 2.2 16× 高压缩 VAE** |
| **数据规模与配比** | 互联网预训练（14M 视频-文本 + 60M 图文 + LAION-400M）+ 7.2k Bridge 机器人视频 / 200k 仿真脚本视频 | **~436,414 小时混合数据**（人类视频占 **~92% 时长**）：**402,730 h** 人类第一视角视频（Human-1M）+ **10,184 h** 手持 UMI（2,897 任务）+ **23,500 h** 跨本体遥操作（YAM/Franka/Sharpa/Wuji/Unitree G1） |
| **范式定位** | **级联式（Cascaded）WAM 开山之作**（Policy-as-Video + 独立 IDM，开环执行） | **端到端联合式（Joint）工业级 WAM 旗舰**（标志着 NVIDIA 主线从 GR00T N1.7 VLA 正式切换至 WAM，贯通 S2 Agentic Reasoner $\to$ S1 WAM/Turbo $\to$ S0 SONIC 全身控制） |
| **核心历史意义** | 首次提出 **UPDP（统一预测决策过程）**，确立“图像像素为跨本体统一接口、文本为任务接口、互联网视频先验迁移至机器人”的范式基石 | 验证“人类第一视角视频规模化 $\to$ 机器人操作性能单调提升”；展示零遥操作跨本体 **X-Adapt**、50 任务 5-shot 微调 30 min 达 95%、以及 **Unitree G1 板载 Jetson Thor 124 ms** 实时全身控制 |

---

## 1. 问题动机与范式定位：横跨四年的 WAM 范式跃迁

对比 **UniPi（2023-01）** 与 **GR00T 2（2026-11）**，可以最清晰地勾勒出 World Action Model 从“学术思想原型”走向“人形机器人产业主线”的完整四年演进脉络：

### 1.1 UniPi（2023）：为什么用“文本生成视频”取代传统 MDP？
传统强化学习建立在马尔可夫决策过程（MDP）之上，面临三大跨环境障碍：（1）不同机器人状态与动作空间千差万别，无法共享表征；（2）奖励函数极难人工编写与迁移；（3）动力学模型 $T(s' \mid s, a)$ 强绑定具体硬件。
UniPi 首次提出 **UPDP（Unified Predictive Decision Process，统一预测决策过程）**：**将图像像素作为跨环境的通用状态接口，将自然语言作为无奖励函数的通用目标接口**，把决策转化为“文本 + 首帧条件视频扩散规划器 $\rho(\cdot \mid x_0, c)$”，再由任务专用的小型逆动力学模型（IDM）将相邻规划帧翻译成控制动作。

### 1.2 GR00T 2（2026-11）：为什么 NVIDIA 把主力从 VLA（N1.7）切换至联合 WAM？
2025–2026 年间，NVIDIA 的机器人基础模型沿三条线并行探索：双系统 VLA（GR00T N1 $\to$ N1.7）、视频世界基础模型（Cosmos-Predict2 / 2.5）与探索性 WAM（Cosmos Policy / DreamZero）。GR00T 2 将这些经验收束为产业级定型方案，彻底克服了 UniPi 级联范式的四大瓶颈：
1. **级联两阶段 $\to$ 单 DiT 端到端联合去噪**：消除视频生成器与外部 IDM 之间的模态失配与误差级联；
2. **分钟级开环像素扩散 $\to$ 124 ms 板载闭环隐空间流匹配**：借助 Wan 2.2 16× 高压缩 VAE 与编译/量化加速，从 UniPi 生成一段视频耗时 ~1 分钟压缩至 Jetson Thor 板载 **124 ms** 闭环执行；
3. **遥操作为主 $\to$ 数据金字塔倒置（92% 人类第一视角视频）**：通过联合预测未来世界演化，把 40 万小时无机器人动作标签的人类第一视角视频变为预训练主燃料，遥操作退居后训练对齐；
4. **孤立策略 $\to$ 三层具身架构（S2 Agentic API $\to$ S1 GR00T 2 Turbo $\to$ S0 SONIC 50 Hz 全身控制）**：补齐 WAM 缺乏长程语义推理与人形动态平衡的系统级拼图。

---

## 2. 整体架构拆解

### 2.1 UniPi 论文原图：文本条件视频规划与级联 IDM

![UniPi Text-Conditional Video Generation as Universal Policies](../figures/unipi/fig1_p2.png)
> *原图来源：UniPi Paper Fig. 1, PDF 第 2 页 —— UniPi“Policy-as-Video”奠基图：将组合语言泛化、长程规划、多任务迁移与互联网视频知识迁移统一转化为文本条件视频生成问题。*

![UniPi Cascaded Video-to-Action Pipeline](../figures/unipi/fig2_p4.png)
> *原图来源：UniPi Paper Fig. 2, PDF 第 4 页 —— UniPi 级联架构：基于首帧观测与语言指令，先经视频扩散（带首帧 Tiling 条件与时序超分）合成未来帧序列，再由独立逆动力学模型（IDM）从帧间变化反推连续动作。*

### 2.2 架构代际演进对照图：UniPi 级联开环 vs GR00T 2 / Turbo 联合三层闭环（Mermaid）

```mermaid
flowchart TB
    subgraph UniPi["2023 级联 WAM 鼻祖: UniPi (Cascaded, Open-Loop)"]
        direction LR
        U_In["当前首帧 x_0<br/>+ T5 文本指令 c"] --> U_Base["基础视频扩散 U-Net<br/>(首帧 Tiling 拼接每帧<br/>粗粒度稀疏帧生成)"]
        U_Base --> U_TSR["时序超分辨率扩散<br/>(Coarse-to-Fine<br/>帧间插值精修)"]
        U_TSR --> U_IDM["独立任务专用 IDM<br/>π(a_h | x_h, x_{h+1})<br/>(小数据/次优数据训练)"]
        U_IDM --> U_Act["开环依次执行<br/>H 步动作 (~1 min 生成)"]
    end

    subgraph GR00T2["2026 工业级联合 WAM 旗舰: NVIDIA GR00T 2 & Turbo (Joint, Closed-Loop)"]
        direction TB
        subgraph S2["System 2: 前沿多模态推理 Agent (云端/慢思考)"]
            Agent["任务分解 / 失败检测 / WAM API 调度<br/>Visual Steering (在相机画面标注抓放点)<br/>+ ASPIRE Code-as-Policy 异常恢复"]
        end

        subgraph S1["System 1: GR00T 2 / Turbo (Observe -> Denoise -> Execute)"]
            G_In["最近 0.8 s 三路相机历史视频<br/>(头视角 + 双腕视角, 320x224)<br/>+ 语言指令 + 机器人状态"]
            G_VAE["视频编码器<br/>• GR00T 2: Cosmos-Predict2.5 VAE<br/>• Turbo: Wan 2.2 16x 高压缩 VAE"]
            G_DiT["单 DiT 联合流匹配主干<br/>(Cosmos-Predict2.5-2B 初始化 / Turbo 精简 2B)<br/>同步联合去噪: 未来三视角视频 + 动作块"]
            G_Head["轻量 Per-Robot Action Head<br/>(适配 Parallel Gripper / 22-DoF Sharpa 灵巧手 / Unitree G1)"]
            G_In --> G_VAE --> G_DiT --> G_Head
        end

        subgraph S0["System 0: 板载全身控制 (Unitree G1 Jetson Thor)"]
            SONIC["GEAR-SONIC 行为基础模型<br/>将 1.6 s 潜全身运动 Token 转为 50 Hz 关节目标<br/>(Turbo 124 ms 推理, ~1 Hz 更新)"]
        end

        Agent -->|"指令 / 相机标记 / WAM API"| S1
        G_Head -->|"动作块 / 潜全身指令"| SONIC
        SONIC -.->|"真实三视角观测闭环回传"| G_In
    end
```

---

## 3. 核心算法与数学公式

### 3.1 UniPi：UPDP 抽象、首帧平铺扩散与可组合能量引导

1. **UPDP 形式化（Paper §2.2）**：
   将通用决策问题定义为四元组 $\mathcal{G} = \langle \mathcal{X}, \mathcal{C}, H, \rho \rangle$，由两阶段独立概率分布构成：
   - **文本条件视频规划器**：$\{x_h\}_{h=1}^{H} \sim \rho(\cdot \mid x_0, c)$；
   - **逆动力学策略**：$\{a_h\}_{h=0}^{H-1} \sim \pi(\cdot \mid \{x_h\}_{h=0}^{H}, c)$（实践中使用独立训练的帧对逆动力学模型 $a_h = f_{\text{IDM}}(x_h, x_{h+1})$）。

2. **Classifier-Free Guidance 视频扩散与首帧一致性（Paper §2.3 & §3.1）**：
   在连续时间扩散过程 $q_k(\tau_k \mid \tau) = \mathcal{N}(\alpha_k \tau, \sigma_k^2 I)$ 上采用带 CFG 的去噪器：
   $$\hat{s}(\tau_k, k \mid c, x_0) = (1 + \omega)\, s(\tau_k, k \mid c, x_0) - \omega\, s(\tau_k, k)$$
   为防止生成视频中物体漂移失真，UniPi 提出 **Frame Tiling（首帧通道拼接）**——将观测首帧 $x_0$ 在通道维拼接到视频序列的**每一个加噪时间帧**上，并采用两阶段**分层时序规划**（先生成稀疏关键帧再做时序超分）。

3. **测试时能量约束调制（Flexible Behavioral Modulation）**：
   UniPi 在扩散采样中可叠加外部先验/分类器引导 $h(\tau)$（如强制中间帧经过某一指定目标状态 $\delta(x_m = x^*)$），实现测试时零重训的行为 Steering——这一思想在 2026 年的 GR00T 2 中演化为由 VLM Reasoner 直接在相机图像上绘制抓放标记的 **Visual Steering**！

### 3.2 GR00T 2 & Turbo：联合流匹配、跨本体 X-Adapt 与真机 GRPO 自改进

虽然 GR00T 2 尚未公开代码细节，但结合其官方技术发布与同系前作（Cosmos-Predict2.5、DreamZero、SONIC），其核心技术机制高度清晰：

1. **单 DiT 联合视频-动作流匹配（Joint Video-Action Flow Matching）**：
   从 **Cosmos-Predict2.5-2B** 初始化单一 Diffusion Transformer，输入最近 **0.8 s 三路相机视频**（头视角 + 左腕 + 右腕，320×224）、语言指令与本体状态，在隐空间同步对**未来三视角视频隐帧**与**连续动作块（如 1.6 s）**联合执行流匹配去噪，末端由轻量 **Per-Robot Head** 解码不同本体电机指令（平行夹爪、双 22-DoF Sharpa 五指灵巧手、或 Unitree G1 面向 SONIC 的全身潜运动 token）。
2. **三路跨本体零遥操作迁移（X-Adaptability）**：
   - **Human $\to$ Dexter（无目标机遥操）**：仅凭带手套与头/腕相机的人类示教 + 目标机任务无关 Play Data（学习本体外观与运动学）实现化学实验操作；
   - **Handheld GEAR UMI $\to$ YAM**：用低成本手持夹爪采集长程装配，零目标机任务数据直接迁移至 YAM；
   - **Wearable GEAR DexUMI $\to$ 灵巧手**：通过关节运动学对齐的可穿戴外骨骼手采集高动态双灵巧手数据（如划火柴点灯）。
3. **极速少样本 LoRA 微调 + 真机 GRPO 强化学习自改进**：
   - 面对目标机未见任务，在单卡 RTX 5090 上用 **5 条示教（$<3$ 分钟）LoRA 微调 30 分钟**即可将零样本执行精度缺口补齐；
   - 针对高接触插接任务（固定管件、插网线、插充电器），仅用稀疏任务级成功/失败信号在真机上执行 **GRPO 诱导的自模仿学习（GRPO-induced Self-Imitation）**，将成功率从 SFT 的 40%–76% 拉升至 **88%–96%**。
4. **GR00T 2 Turbo 边缘压缩公式**：
   以 **2B 精简联合 DiT** 替换重型主干，并将视频编码器切换为 **Wan 2.2 16× 高空间压缩 VAE**（大幅削减每帧隐 token 数），再叠加编译与量化优化（相对 Eager BF16 降低 **66%–86% 延迟 / 2.9–7.2× 提速**），在 RTX 5090 达 **38 ms**、在 Unitree G1 板载 **Jetson Thor 达 124 ms**（约 1 Hz 规划 1.6 s 全身潜动作块，交由 50 Hz SONIC 实时追踪）。

---

## 4. 机制与工程边界深度剖析（闭源档案审计）

由于 UniPi 与 GR00T 2 均未开放完整训练代码（本地归档位于 `open_repos/WAM/closed_source/UniPi/README.md` 与 `open_repos/WAM/closed_source/GR00T-2/README.md`），本节从**系统工程边界、算力/数据壁垒与闭源信息透明度**维度进行深度剖析：

### 4.1 级联式（UniPi）的三大工程死结
1. **不可接受的实时性边界**：UniPi 原论文坦承其像素空间视频扩散生成一条高质量视频需耗时 **约 1 分钟**，所有仿真实验只能被迫采用**完全开环执行（Open-Loop）**，根本无法应对动态碰撞或滑动纠偏（即便蒸馏提速 16× 仍需数秒）。
2. **像素幻觉 $\to$ IDM 灾难性失配**：视频模型容易生成物理不可达画面（如物体瞬移、穿模或光照突变），而独立训练的 IDM 缺乏全局语义与纠错意识，会把视觉幻觉直接翻译成剧烈危险的关节突变。
3. **无闭环记忆与部分可观测脆弱性**：UniPi 仅能处理完全可观测桌面，一旦发生腕部遮挡或物体滚出视野，像素生成器极易编造不存在的物体。

### 4.2 工业级联合式（GR00T 2 / Turbo）的系统工程边界与复现门槛
1. **倒置数据金字塔的采集与清洗壁垒**：GR00T 2 的真正护城河并非神秘网络结构（其核心仍是单 DiT 联合流匹配 + Per-Robot Head），而是 **402,730 小时 Human-1M 第一视角视频 + 10,184 小时 2,897 任务 GEAR UMI + 23,500 小时跨本体遥操** 的工业级数据飞轮，以及配套的 **GEAR UMI / GEAR DexUMI 开源硬件**与 **SimFoundry Agentic Real-to-Sim 数字孪生评测管线**（25 项 YAM 任务上仿真与真机成功率 Pearson 相关系数高达 **0.92**，Elo 相关性 **0.93**！）。
2. **全栈硬件-编译器-控制器耦合**：GR00T 2 Turbo 的 **124 ms** 板载延迟高度依赖 NVIDIA 垂直生态闭环——**Jetson Thor 芯片 + TensorRT/量化栈 + Wan 2.2 16× VAE + GEAR-SONIC 50 Hz 全身控制器**；脱离这套软硬件栈，第三方团队很难在开源复现中达到同等实时性与全身平衡鲁棒性。
3. **Visual Steering 的表达边界（官方亦明确承认）**：在相机上标出抓取点/释放点可把 YAM 短程指令遵循从 40% 提至 92%，但二维点标记无法传达**物体最终朝向**或**倾倒/擦拭等中间过程轨迹**，且在双 22-DoF 灵巧手（Dexter）长程垃圾分类中仍极少能完整跑通全任务。

---

## 5. 实验结果、评测口径与关键局限审视

### 5.1 UniPi 经典实验数据（Paper Tables 1–4）

1. **组合语言泛化（Paper Table 1，70% 见指令 / 30% 未见组合指令，连续关节空间）**：
   - Seen Place / Relation：**59.1% / 53.2%**（State+Transformer BC 仅 19.4% / 8.2%，Diffuser 仅 9.0% / 11.2%）；
   - **Novel Place / Relation（未见组合）**：**60.1% / 46.1%**（几乎无衰减，远超所有 BC 基线 3.7%–13.2%）。
2. **三大设计消融（Paper Table 2，Seen Place / Relation）**：
   - 无首帧条件：13.2% / 12.4% $\to$ +首帧条件：52.4% / 34.7% $\to$ +首帧 Tiling 一致性：53.2% / 39.4% $\to$ +时序超分层次规划：**59.1% / 53.2%**。
3. **多任务跨环境迁移（Paper Table 3，10 任务训 $\to$ 3 新任务测）**：Place Bowl **51.6%**、Pack Object **75.5%**、Pack Pair **45.7%**（Diffuser 仅 14.8% / 15.9% / 10.5%）。
4. **互联网预训练迁移至真实 Bridge 数据集（Paper Table 4，24×40 分辨率）**：引入互联网图文/视频预训练使 FVD 从 288.02 降至 **264.66**、FID 从 17.75 降至 **14.54**，代理成功分类器得分从 72.6% 提升至 **77.1%**（*注意：UniPi 的 Bridge 真机结果主要基于视频生成质量与代理成功分类器评估，并非大规模真机闭环成功率*）。

### 5.2 GR00T 2 & Turbo 官方发布关键指标（2026-11）

| 评测维度 | 具体实验设定 | 官方报告核心指标 |
|---|---|---|
| **人类视频缩放律** | 0% / 1% / 10% / 100% Human-1M 预训练 $\to$ 72 项 Dexter 任务 | 视频 Rollout 进度 **64% $\to$ 77%**；真机任务进度 **50% $\to$ 70%**（单调提升） |
| **X-Adapt 零遥操作迁移** | Human $\to$ Dexter（化学漏斗装滤纸+润湿，20 trials）<br>UMI $\to$ YAM（4 分钟长程拼装玩具自卸卡车） | Human $\to$ Dexter：**65%**；<br>UMI $\to$ YAM：**60%**（零 YAM 任务示教） |
| **50 未见任务泛化与微调** | 目标双 Sharpa 灵巧手机器人从未练过的 50 项任务（曾在人类/他机数据出现） | **零样本 40%**（40/50 至少成功一次）$\to$ 1-shot **71%** $\to$ **5-shot（<3 min 数据，单 RTX 5090 LoRA 30 min）达 95%**（37/50 全胜） |
| **双 22-DoF 灵巧手精操** | Dexter（Tianji 臂 + 双 Sharpa 手）少量遥操后训练 | 安装 GB300 内存条 **85%**；拼装玩具卡车 **65%** |
| **真机 GRPO 强化学习** | 3 项高接触插接任务，仅用任务级成败信号 | SFT 40%–76% $\to$ 真机 RL **88%–96%**；接 Agent 后 5 根网线连插 **19/20**、5 个充电器插孔 **20/20** |
| **Agentic S2 闭环控制** | 杂乱初态下连续 100 次组装 3 款玩具（飞机/拖拉机/小车） | SFT 单策略 23–69/100 $\to$ 接 Agent+CaP 恢复达 **98 / 97 / 97（总 292/300）** |
| **GR00T 2 Turbo 人形全身** | Unitree G1 板载 Jetson Thor（**124 ms**；RTX 5090 **38 ms**）+ SONIC 50 Hz | 舀爆米花送餐 **48/48（100%）**；清理杂物桌面 **93%**；加仿真数据 OOD 从 **6.7% $\to$ 63.3%**（GR00T 1.7 仅 40.0%） |

### 5.3 ⚠️ 关键评测口径警示（审慎解读 GR00T 2 的 50 任务基准）

在引用和评估 GR00T 2 指标时，必须保持科研级批判视角，注意以下三项关键限定条件（亦见本库技术综述 `Embodied_AI_World_Models_Tech_Review_2026.md`）：
1. **50 任务基准存在显著的“任务选择偏差（Selection Bias）”**：该 50 任务测试集是从“5 条示教微调即可达到 $\ge 80\%$ 成功率”的候选任务池中筛选出来的，**且这 50 个任务虽未出现在目标机器人数据中，但已出现在人类视频或其他机器人预训练数据中**！因此“40% 零样本 / 5-shot 95%”**绝不代表任意全新开放世界任务都能 5 条示教达到 95%**。
2. **闭源自报指标未经第三方独立复现**：截至 2026-12-08，GR00T 2 模型权重、训练代码与评测脚本均未公开发布，所有真机分数（及声称在 RoboCasa365 / MolmoSpaces / RoboLab 位列前三）均属机构自报数据。
3. **高成功率高度依赖外围系统工程叠加**：例如 97%–98% 的连续百次组装并非裸 WAM 能力，而是叠加了前沿云端 S2 推理 Agent + 视觉检查 + ASPIRE Code-as-Policy 异常恢复的整套系统工程成果（裸 SFT 策略为 23%–69%）。

---

## 6. 同类 WAM 横向对比

| 模型 | 年份与开源状态 | 耦合范式与核心底座 | 人类视频预训练规模 | 推理延迟与部署形态 | 核心系统定位 |
|---|---|---|---|---|---|
| **UniPi** (MIT/DeepMind) | 2023-01（闭源） | **级联式**（像素视频扩散 U-Net + 独立 IDM） | 互联网 14M 视频-文本 | ~1 min（仅开环像素规划） | Policy-as-Video 范式奠基鼻祖 |
| **GR00T 2 / Turbo** (NVIDIA) | 2026-11（闭源，开源 100k h 数据） | **联合式**（Cosmos-Predict2.5-2B 单 DiT + 每本体头；Turbo 配 Wan2.2 16× VAE） | **402,730 h Human-1M**（占 92% 时长） | **124 ms**（G1 板载 Jetson Thor）/ 38 ms (5090) | 工业级人形 WAM 旗舰（S2 Agent + S1 Turbo + S0 SONIC） |
| **DreamZero** (NVIDIA GEAR) | 2026-02（开源 Apache-2.0） | 联合式 14B Wan2.1 块级 AR DiT + 真实观测 KV 替换 | 仅 12 分钟跨本体测试 | 150 ms (GB200 NVFP4) / 0.6–3 s (H100) | GR00T 2 的核心开源先导，证明 WAM 异构零样本泛化 |
| **Cosmos Policy** (NVlabs) | 2026-01（开源 Apache-2.0） | 联合式零改造 Cosmos-Predict2-2B（隐帧注入 + 价值规划） | 继承 Cosmos 视频底座 | 160 ms (1步) / 610–950 ms (H100) | 证明 Cosmos 视频底座零改动即可成为策略与价值规划器 |
| **LingBot-VA** (Robbyant) | 2026-01（开源 Apache-2.0） | 因果自回归交错扩散 (Wan2.2-5B) + FDM 异步 | 16k h 跨本体（含 UMI） | 异步并行 2× 提速 | 开源长程记忆与双臂精密操控标杆 |
| **Fast-WAM / GigaWorld-Policy** | 2026-03（均开源） | 训练期视频监督 + **推理期跳过未来视频** | GWP 含 10k h（Ego4D/EgoDex 等） | **190 ms (5090D) / 360 ms (A100)** | 证明训练期视频正则的极致部署性价比 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 总结与局限性
- **UniPi** 证明了“视频即策略”的惊人概念力量，但受限于 2023 年像素扩散速度与级联 IDM 误差传播，注定只能作为思想源头而无法直接投入实时物理控制；
- **GR00T 2 / Turbo** 完成了从“学术概念”到“板载人形全身实时系统”的闭环验证，但同时暴露了 2026 年 WAM 赛道的真实门槛：**顶级性能不再只是模型结构的竞争，而是数十万小时第一视角人类视频数据管道、软硬协同压缩（16× VAE + 边缘芯片）、真机 RL 精调与 S2/S1/S0 分层系统集成的综合竞争**。

### 7.2 给研发团队的实践启示
1. **构建“倒置数据金字塔”**：停止无止境堆砌单一任务的昂贵遥操作，优先利用公开人类第一视角视频（如 NVIDIA 开源的 **Human-1M-100K**、EgoDex、Ego4D）与低成本 UMI / DexUMI 手持采集扩展任务广度，把遥操作集中用于少样本后训练与真机 RL 对齐。
2. **边缘部署核心在于“视频压缩率 × 轻量 DiT”**：GR00T 2 Turbo 从 14B DreamZero 回归到 **2B DiT + 16× 空间压缩 VAE**（Wan 2.2 VAE），换取了 Jetson Thor 上 124 ms 的板载实时性，为工业机器人边缘落地方案指明了清晰的参数甜蜜点。
3. **坚持 S2 / S1 / S0 分层设计**：不要指望单个 2B WAM 独立搞定全部长程规划、异常恢复与 50 Hz 全身平衡——让前沿 VLM 做 S2 监督与 Visual Steering、让 WAM 专精 1–2 秒内接触丰富的灵巧动作块（S1）、让通用全身控制器（如 SONIC）负责底层动力学稳定（S0），是目前已验证可达 95%+ 工业级可靠性的工程路径。

### 7.3 参考文献
1. Du, Y., Yang, M., Dai, B., Dai, H., Nachum, O., Tenenbaum, J. B., Schuurmans, D., & Abbeel, P. (2023). *Learning Universal Policies via Text-Guided Video Generation* (UniPi). NeurIPS 2023 / arXiv:2302.00111.
2. NVIDIA et al. (2026). *GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation*. NVIDIA GEAR Lab Whitepaper & Official Release, Nov 2026. https://research.nvidia.com/labs/gear/gr00t-2/
3. NVIDIA et al. (2025). *World Simulation with Video Foundation Models for Physical AI* (Cosmos-Predict2.5). arXiv:2510.xxxxx.
4. Ye, S., et al. (2026). *World Action Models are Zero-shot Policies* (DreamZero). arXiv:2602.15922.
5. NVIDIA GEAR Lab (2025/2026). *SONIC: Behavior Foundation Model for Humanoid Whole-Body Control*. Science Robotics, Vol. 11, Issue 117 (2026).
6. Chi, C., et al. (2024). *Universal Manipulation Interface: In-The-Wild Robot Teaching Without In-The-Wild Robots* (UMI). RSS 2024; & Xu, M., et al. (2025). *DexUMI*. CoRL 2025.

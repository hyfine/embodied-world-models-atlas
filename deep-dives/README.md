# VLA / WM / WAM 旗舰综述 + 核心算法深度剖析总导航

本目录包含两大模块，帮助你**先建全局脉络，再攻源码与核心算法**：
1. **三大方向 2026 旗舰 Survey 深度精读（[SURVEY/](./SURVEY/README.md)，3 篇 + 9 组交互图解）**：精选 VLA / WM / WAM 最新、最高质量的 3 篇旗舰综述进行全文精读，内嵌 21 张原论文裁剪图与 9 组自包含离线交互 HTML / 静态 SVG 图解（算法家族树形图、发展时间泳道图、模型架构与优化演进脉络图）。
2. **核心算法代码 + 论文深度剖析（30 篇：VLA 13 篇 / WM 9 篇 / WAM 8 篇）**：覆盖 Top 8 开源仓库源码级精读、**Action Expert 专项工程与七大族类精讲**、**具身动作专家六代架构专题**、**$\pi_1$ 动作原生旗舰精读**、Diffusion & Flow Matching 专题与 **$\pi_0 \sim \pi_1$ 全系列双语交互 HTML 报告**、以及业内影响最大的闭源里程碑（含 World Labs **Atlas** `arXiv:2612.12474` 最新 3D 自回归视图合成世界模型），结合上游开源源码与原始 Paper PDF 撰写，嵌入 136 张高清原图与矢量架构图（位于 [figures/](./figures)）。

> 配套资源：
> - 开源仓库与实时 Star + 日期排序汇总表：[open-repos/README.md](../open-repos/README.md)（含 [VLA](../open-repos/VLA_OpenSource_Repos_2026.xlsx) / [WM](../open-repos/WM_OpenSource_Repos_2026.xlsx) / [WAM](../open-repos/WAM_OpenSource_Repos_2026.xlsx) Excel）
> - 评测基准、逐项证据与指标精讲：[evidence.zh.html](../evidence.zh.html)
> - 论文书架版本索引：[shelf.zh.html](../shelf.zh.html)

---

## 零、三大方向 2026 旗舰 Survey 深度精读（建议最先阅读，[SURVEY/README.md](./SURVEY/README.md)）

| 方向 | 旗舰精读文档（英文文件名，中文精讲） | 对应 2026 旗舰综述 | 配套离线交互 HTML / 静态 SVG 图解 |
|---|---|---|---|
| **VLA** | [VLA_Survey_LifeCycle_2026_Deep_Dive.md](./SURVEY/VLA_Survey_LifeCycle_2026_Deep_Dive.md) | `arXiv:2611.18372v2`（2026-11，44 页，89 篇工作，7 轴生命周期） | [家族树](./SURVEY/vla-survey-diagrams/01-vla-family-tree.html) · [时间泳道](./SURVEY/vla-survey-diagrams/02-vla-timeline-swimlane.html) · [架构与优化脉络](./SURVEY/vla-survey-diagrams/03-vla-arch-evolution.html) |
| **WM** | [WM_Survey_PCA_2026_Deep_Dive.md](./SURVEY/WM_Survey_PCA_2026_Deep_Dive.md) | `arXiv:2609.16697v1`（2026-09，51 页，275 文献，P→C→A 三阶框架） | [家族树](./SURVEY/wm-survey-diagrams/01-wm-family-tree.html) · [时间泳道](./SURVEY/wm-survey-diagrams/02-wm-timeline-swimlane.html) · [架构与优化脉络](./SURVEY/wm-survey-diagrams/03-wm-arch-evolution.html) |
| **WAM** | [WAM_Survey_DreamLessActMore_2026_Deep_Dive.md](./SURVEY/WAM_Survey_DreamLessActMore_2026_Deep_Dive.md) | `arXiv:2606.20781v1`（2026-06，57 页，109 篇 WAM，三大哲学 + 四元件解剖） | [家族树](./SURVEY/wam-survey-diagrams/01-wam-family-tree.html) · [时间泳道](./SURVEY/wam-survey-diagrams/02-wam-timeline-swimlane.html) · [架构与优化脉络](./SURVEY/wam-survey-diagrams/03-wam-arch-evolution.html) |

---

## 一、三大范式总对照：先建全局心智模型

| 维度 | VLA（Vision-Language-Action） | WM（World Model） | WAM（World Action Model） |
|---|---|---|---|
| **核心建模目标** | $p(a \mid o, l)$：直接从观测与指令输出动作 | $p(o' \mid o, a)$ 或 $p(z' \mid z, a)$：预测给定动作/条件下的世界演化 | $p(o', a \mid o, l)$：将未来世界预测与动作生成耦合 |
| **典型初始化底座** | 预训练 VLM（PaliGemma、Llama2、Qwen2.5-VL、Eagle） | 自监督视频编码器（JEPA）、视频扩散（Wan/Cosmos）、或从零训练 RSSM | 预训练视频生成模型（Wan2.1/2.2、Cosmos-Predict2.5）或统一多模态底座 |
| **动作如何产生** | 离散动作 token / FAST 压缩 / Flow Matching / Diffusion 动作专家 | 自身不直接输出机器人动作；交由 MPC/CEM/MPPI 规划器或想象内训练的 Actor | 级联（视觉计划→IDM/目标策略）或联合（同主干/MoT 联合生成，部分推理跳过视频） |
| **无动作人类视频利用** | 较弱（需潜动作预训练或手部重定向） | 天然极强（视频预测本身就是自监督目标） | 天然强（视频分支直接吸收海量人类第一视角视频） |
| **推理频率与延迟** | 高（10–200 Hz，如 OpenVLA-OFT / π0 / SmolVLA） | 差异极大（JEPA/RSSM ms 级；视频生成 1–40 FPS） | 权衡剧烈（DreamZero 联合生成较慢 vs Fast-WAM 190ms / GR00T 2 Turbo 124ms） |
| **代表开源代码栈** | `openpi`, `lerobot`, `Isaac-GR00T`, `openvla` | `cosmos`, `vjepa2`, `dreamerv3`, `le-wm`, `Matrix-Game` | `dreamzero`, `lingbot-va`, `FastWAM`, `cosmos-policy`, `Motus`, `RynnVLA-002` |

---

## 二、30 篇核心算法与专题深度剖析目录

### 1. VLA 方向（13 篇，[VLA/](./VLA)）

**零基础起点**：[从噪声到动作 · 15 个零基础双语交互实验（含 2D 粒子流、SDE/ODE 变体、五代竞速与机械臂闭环）](./VLA/Diffusion_Flow_Lab.html)（[Pages 在线打开](https://hyfine.github.io/embodied-world-models-atlas/deep-dives/VLA/Diffusion_Flow_Lab.html)）→ [Diffusion 与 Flow Matching 数学精读](./VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) → [Action Expert 工程手册](./VLA/Action_Expert_Deep_Dive.md)。先看 2D 粒子绕障与左右分流，再对比 1000 步随机马尔可夫、DDIM 跳步、Flow Matching、Rectified Flow 与单步直出，最后用可扰动杯子模拟器看动作块如何闭环执行。

| # | 文档（英文文件名） | 对应算法与源码 / 资料 | 核心算法亮点 |
|---:|---|---|---|
| 1 | [Action_Expert_Deep_Dive.md](./VLA/Action_Expert_Deep_Dive.md) | $\pi_0\sim\pi_1$ / GR00T N1~N1.7 / SmolVLA / FLOWER / X-VLA / OpenVLA-OFT / VLA-Adapter / APT / Helix / MechanisticVLA | **Action Expert 专项工程手册**：机制可解释性铁证、7 大族类 / 18 版本全景、6 层逐模块内部解剖与 4 大注意力掩码、4 种工业数据格式、6 大 Loss + PyTorch 代码与四阶段训练配方（附 8 张新原图 + 自绘矢量图） |
| 2 | [Embodied_Action_Expert_Architectures_Deep_Dive.md](./VLA/Embodied_Action_Expert_Architectures_Deep_Dive.md) | Transfusion / MoT / CogACT / GR00T N1 / VLA-Adapter / $\pi_0\sim\pi_1$ / HybridVLA / Motus / Fast-WAM / FLEX-$\pi$ / PSF | 系统归纳**六代具身动作专家架构演进**与 DiT 底层母版拆解、训练原理与实时推理调度（附 14 张原论文架构图） |
| 3 | [Pi1_ActionNative_Deep_Dive.md](./VLA/Pi1_ActionNative_Deep_Dive.md) | Physical Intelligence **$\pi_1$**（`pi1.pdf` + 官方 Blog，2026-12，闭源） | 8B 动作原生多模态预训练（纯文本 Qwen3 + 自研 ViT-g/16 + 三专家 MoT + 非对称训练期视频流匹配 + 双层级异步推理），50% 物理任务视界达 6 分 53 秒（10.6× $\pi_{0.7}$），附 12 张原论文裁剪图 |
| 4 | [Diffusion_and_Flow_Matching_Deep_Dive.md](./VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) | 13 篇奠基与加速经典论文（DDPM / DDIM / Score SDE / EDM / Flow Matching / Rectified Flow / DiT / Consistency / Shortcut / MeanFlow / FPO / Drift-WAM） | 贯通连续动作生成数学基石（马尔可夫/ELBO、SDE/ODE 变体、连续性方程、CFM 梯度等价、前向欧拉、Rectified Flow）、U-Net/NCSN++/EDM/DiT 主干层解剖、Action Experience→Expert 闭环与五代采样 1–2 步加速（附 13 张原图 + 12 组自绘原理/电路 SVG/PNG + 15 个双语交互实验） |
| 5 | [Pi0_to_Pi1_Series_Deep_Dive.md](./VLA/Pi0_to_Pi1_Series_Deep_Dive.md) · [**双语交互 HTML 报告 (中/EN)**](./VLA/Pi0_to_Pi1_Series_Deep_Dive.html) | Physical Intelligence 全系 **10 篇一手论文**（$\pi_0$ / FAST / $\pi_{0.5}$ / KI / RTC / $\pi^*_{0.6}$ RECAP / MEM / $\pi_{0.7}$ / **$\pi_1$**） | 全景拆解 **6 代** VLA 跃迁的问题、数据、架构、训练、推理与不足，附 **27 张原论文裁剪图**与中英一键切换交互报告 |
| 3 | [OpenVLA_and_OFT_Deep_Dive.md](./VLA/OpenVLA_and_OFT_Deep_Dive.md) | `openvla` + `openvla-oft` | 从 256-bin 自回归到并行解码 + Action Chunking + L1 回归（提速 26–50×，LIBERO 97.1%） |
| 4 | [Pi0_OpenPI_Deep_Dive.md](./VLA/Pi0_OpenPI_Deep_Dive.md) | `openpi`（π0 / π0-FAST / π0.5 源码级） | PaliGemma + Flow Matching Action Expert（MoT）、DCT+BPE 动作分词与开放世界共训（JAX/PyTorch 源码精析） |
| 5 | [Isaac_GR00T_N1_Deep_Dive.md](./VLA/Isaac_GR00T_N1_Deep_Dive.md) | `Isaac-GR00T`（N1 → N1.7） | Eagle VLM System 2 + DiT Flow System 1、Embodiment Tag 路由与数据金字塔 |
| 6 | [LeRobot_SmolVLA_Deep_Dive.md](./VLA/LeRobot_SmolVLA_Deep_Dive.md) | `lerobot`（SmolVLA） | 450M 紧凑 VLA、跳层与视觉 token 压缩、异步推理客户端-服务端队列 |
| 7 | [RDT_1B_Deep_Dive.md](./VLA/RDT_1B_Deep_Dive.md) | `RoboticsDiffusionTransformer` | 1.2B 双臂扩散 DiT、128 维物理可解释统一动作空间与交替多模态交叉注意力 |
| 8 | [LingBot_VLA_Deep_Dive.md](./VLA/LingBot_VLA_Deep_Dive.md) | `lingbot-vla` | Qwen2.5-VL + MoT Flow Matching、LingBot-Depth 深度空间对齐与 2 万小时真机预训练 |
| 9 | [Octo_Deep_Dive.md](./VLA/Octo_Deep_Dive.md) | `octo` | 块因果注意力 + Readout Token、可插拔观测/任务分词器与轻量扩散头 |
| 10 | [Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md](./VLA/Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md) | RT-2 / Gemini Robotics 1–2.5 / Helix 01–2.5 | 三大工业闭源路线：VLA 起源、ER+Thinking VLA+Motion Transfer、S2/S1/S0 三系统人形 |

### 2. World Model 方向（9 篇，[WM/](./WM)）

| # | 文档（英文文件名） | 对应算法与源码 / 资料 | 核心算法亮点 |
|---:|---|---|---|
| 9 | [Atlas_WorldLabs_Deep_Dive.md](./WM/Atlas_WorldLabs_Deep_Dive.md) | World Labs **Atlas** (`arXiv:2612.12474v1`, 闭源) | 14B 帧级自回归扩散模型统一 3D 重建与世界生成：RICE 刚体不变相机注意力、双序列 Teacher Forcing、层次 Rollout 与 Atlas-3D（附 2 组交互 HTML/SVG 图解） |
| 10 | [DreamerV3_and_Dreamer4_Deep_Dive.md](./WM/DreamerV3_and_Dreamer4_Deep_Dive.md) | `dreamerv3` + Dreamer 4（闭源论文） | RSSM + Symlog/Two-hot/KL Free Bits 单超参跨域；Dreamer 4 Causal Tokenizer + Shortcut Forcing 纯离线拿钻石 |
| 11 | [TDMPC2_Deep_Dive.md](./WM/TDMPC2_Deep_Dive.md) | `tdmpc2` | Decoder-Free 隐式世界模型（SimNorm）+ TD 价值 + MPPI 策略先验规划 |
| 12 | [DIAMOND_Deep_Dive.md](./WM/DIAMOND_Deep_Dive.md) | `diamond` | EDM 预条件像素空间扩散世界模型、低步采样与 Atari 100k / CS:GO 实时引擎 |
| 13 | [VJEPA2_Deep_Dive.md](./WM/VJEPA2_Deep_Dive.md) | `vjepa2`（V-JEPA 2 / 2-AC / 2.1） | 百万小时掩码特征预测 + 冻结编码器 + 300M 块因果动作条件预测器 + 62h DROID CEM-MPC |
| 14 | [LeWorldModel_Deep_Dive.md](./WM/LeWorldModel_Deep_Dive.md) | `le-wm` | 仅两项损失（潜预测 + SIGReg 高斯正则）取代 EMA 启发式，15M 参数单卡像素端到端训练 |
| 15 | [NVIDIA_Cosmos_Deep_Dive.md](./WM/NVIDIA_Cosmos_Deep_Dive.md) | `cosmos`（WFM / Predict2.5 / Cosmos 3） | 2000 万小时视频管线、连续/离散 Tokenizer、Diffusion/AR Predict 到 Cosmos 3 全模态 MoT |
| 16 | [LingBot_World_and_MatrixGame_Deep_Dive.md](./WM/LingBot_World_and_MatrixGame_Deep_Dive.md) | `lingbot-world` + `Matrix-Game` | 开源实时交互视频世界模型：因果自回归扩散、Self-Forcing/DMD 蒸馏与长时记忆检索 |
| 17 | [Closed_WM_Genie_Series_Deep_Dive.md](./WM/Closed_WM_Genie_Series_Deep_Dive.md) | Genie 1 / 2 / 3 / 4（闭源） | 无动作视频学习 LAM + ST-Transformer（Genie 1）→ 3D 交互 → 720p/24FPS 分钟记忆 → 原生音频+导演引导 |

### 3. World Action Model 方向（8 篇，[WAM/](./WAM)）

| # | 文档（英文文件名） | 对应算法与源码 / 资料 | 核心算法亮点 |
|---:|---|---|---|
| 18 | [DreamZero_Deep_Dive.md](./WAM/DreamZero_Deep_Dive.md) | `dreamzero` | 14B Wan2.1 自回归 DiT 联合视频-动作流匹配、KV-cache 真实观测替换与分布式推理 |
| 19 | [LingBot_VA_Deep_Dive.md](./WAM/LingBot_VA_Deep_Dive.md) | `lingbot-va` | 因果自回归扩散 MoT、真实观测闭环注入与预测-执行异步流水线 |
| 20 | [FastWAM_Deep_Dive.md](./WAM/FastWAM_Deep_Dive.md) | `FastWAM` | 训练期保留视频共训 + 推理期跳过视频采样（190ms 实时），拆解训练收益 vs 推理代价 |
| 21 | [Cosmos_Policy_Deep_Dive.md](./WAM/Cosmos_Policy_Deep_Dive.md) | `cosmos-policy` | 零架构修改单阶段后训练 Cosmos-Predict2，将动作/状态/价值编码为潜帧并支持 Best-of-N 规划 |
| 22 | [UWM_Unified_World_Models_Deep_Dive.md](./WAM/UWM_Unified_World_Models_Deep_Dive.md) | `unified-world-model` | 独立视频与动作扩散时间步，一套权重无缝切换策略、正动力学、逆动力学与视频生成 |
| 23 | [RynnVLA002_WorldVLA_Deep_Dive.md](./WAM/RynnVLA002_WorldVLA_Deep_Dive.md) | `RynnVLA-002`（WorldVLA → RynnVLA-002） | 统一离散自回归图文动作流（块内动作掩码防误差累积）+ 并行连续动作头提速提精 |
| 24 | [Motus_and_GigaWorldPolicy_Deep_Dive.md](./WAM/Motus_and_GigaWorldPolicy_Deep_Dive.md) | `Motus` + `giga-world-policy` | 三专家 MoT（VLM+Video+Action）+ UniDiffuser 噪声日程 vs 动作中心高效解耦推理 WAM |
| 25 | [Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md](./WAM/Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md) | UniPi / GR00T 2（闭源） | 级联 WAM 开山作（视频计划+IDM）对照 NVIDIA 工业级 WAM 旗舰（Cosmos 2B 单 DiT + 40 万小时人类视频 + 124ms Turbo） |

---

## 三、推荐学习顺序

1. **建立直觉（第 1 周）**：`OpenVLA_and_OFT` → `Pi0_OpenPI` → `DreamerV3_and_Dreamer4` → `VJEPA2` → `Closed_WAM_UniPi_and_GR00T2`
2. **掌握核心工程与源码（第 2–3 周）**：`LeRobot_SmolVLA` → `Isaac_GR00T_N1` → `TDMPC2` → `LeWorldModel` → `UWM` → `DreamZero` → `FastWAM`
3. **追踪 2026 前沿与体系评测（第 4 周）**：`LingBot_VLA` / `LingBot_World_and_MatrixGame` / `LingBot_VA` / `Cosmos_Policy` / `Motus_and_GigaWorldPolicy` + 阅读 [benchmarks/](../evidence.zh.html) 三篇评测指南

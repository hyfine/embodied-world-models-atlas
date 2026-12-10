# VLA / WM / WAM 核心开源仓库与高影响力闭源档案（2026-12-08）

本目录按 **VLA（视觉-语言-动作）**、**WM（世界模型）**、**WAM（世界动作模型）** 三大方向精选并浅克隆（`--depth 1`, 跳过模型权重）各方向 **Top 8** 最具代表性的开源仓库，同时为业内影响极大但未开源的代表模型建立了 `closed_source/` 论文与技术档案。

## 开源汇总表（按 Star 数与发布日期综合排序）

- [VLA_OpenSource_Repos_2026.xlsx](./VLA_OpenSource_Repos_2026.xlsx) — 22 个主流开源仓库 + 5 个高影响力闭源对照
- [WM_OpenSource_Repos_2026.xlsx](./WM_OpenSource_Repos_2026.xlsx) — 22 个主流开源仓库 + 5 个高影响力闭源对照
- [WAM_OpenSource_Repos_2026.xlsx](./WAM_OpenSource_Repos_2026.xlsx) — 25 个主流开源仓库 + 5 个高影响力闭源对照

> 排序说明：综合分结合 `log10(Stars+1)` 社区影响力与发布时间新近度（Star 越高、日期越新越靠前）；未克隆但高价值的生态工具（如 `starVLA`, `dexbotic`, `giga-brain-0`, `OpenWAM`, `FLUX 3 Action` 等）均完整收录于对应 Excel 便于按需拉取，不硬凑克隆数量。

## 已克隆核心仓库与 Deep Dive 导航

### 1. VLA（`VLA/`，8 开源 + 3 闭源档案）
| 本地目录 | GitHub | Stars (2026-12) | 核心定位 | 深度解析 |
|---|---|---:|---|---|
| [lerobot](https://github.com/huggingface/lerobot) | `huggingface/lerobot` | 29,309 | 开源机器人总生态 + SmolVLA (450M) | [LeRobot_SmolVLA_Deep_Dive.md](../deep-dives/VLA/LeRobot_SmolVLA_Deep_Dive.md) |
| [openpi](https://github.com/Physical-Intelligence/openpi) | `Physical-Intelligence/openpi` | 14,884 | π0 / π0-FAST / π0.5 Flow Matching 标杆 | [Pi0_OpenPI_Deep_Dive.md](../deep-dives/VLA/Pi0_OpenPI_Deep_Dive.md) |
| [Isaac-GR00T](https://github.com/NVIDIA/Isaac-GR00T) | `NVIDIA/Isaac-GR00T` | 8,455 | NVIDIA 双系统人形 VLA (N1 → N1.7) | [Isaac_GR00T_N1_Deep_Dive.md](../deep-dives/VLA/Isaac_GR00T_N1_Deep_Dive.md) |
| [openvla](https://github.com/openvla/openvla) | `openvla/openvla` | 7,389 | 首个 7B 开源自回归 VLA 里程碑 | [OpenVLA_and_OFT_Deep_Dive.md](../deep-dives/VLA/OpenVLA_and_OFT_Deep_Dive.md) |
| [lingbot-vla](https://github.com/Robbyant/lingbot-vla) | `Robbyant/lingbot-vla` | 1,912 | 2万小时真机 + 深度对齐国产强 VLA | [LingBot_VLA_Deep_Dive.md](../deep-dives/VLA/LingBot_VLA_Deep_Dive.md) |
| [octo](https://github.com/octo-models/octo) | `octo-models/octo` | 1,864 | 首个跨本体 OXE 通用扩散策略 | [Octo_Deep_Dive.md](../deep-dives/VLA/Octo_Deep_Dive.md) |
| [RoboticsDiffusionTransformer](https://github.com/thu-ml/RoboticsDiffusionTransformer) | `thu-ml/RoboticsDiffusionTransformer` | 1,826 | RDT-1B 双臂扩散基础模型 | [RDT_1B_Deep_Dive.md](../deep-dives/VLA/RDT_1B_Deep_Dive.md) |
| [openvla-oft](https://github.com/moojink/openvla-oft) | `moojink/openvla-oft` | 1,455 | 并行解码 + L1 回归提速 26–50x | [OpenVLA_and_OFT_Deep_Dive.md](../deep-dives/VLA/OpenVLA_and_OFT_Deep_Dive.md) |
| [closed_source/](./closed-source/VLA) | RT-2 / Gemini Robotics / Helix | 闭源 | 产业与范式定义级闭源标杆 | [Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md](../deep-dives/VLA/Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md) |

### 2. World Models（`WM/`，8 开源 + 2 闭源档案）
| 本地目录 | GitHub | Stars (2026-12) | 核心定位 | 深度解析 |
|---|---|---:|---|---|
| [cosmos](https://github.com/NVIDIA/cosmos) | `NVIDIA/cosmos` | 12,566 | Physical AI 世界基础模型平台 (WFM → Cosmos 3) | [NVIDIA_Cosmos_Deep_Dive.md](../deep-dives/WM/NVIDIA_Cosmos_Deep_Dive.md) |
| [vjepa2](https://github.com/facebookresearch/vjepa2) | `facebookresearch/vjepa2` | 4,966 | 非生成式表征预测 + 2-AC 真机零样本规划 | [VJEPA2_Deep_Dive.md](../deep-dives/WM/VJEPA2_Deep_Dive.md) |
| [le-wm](https://github.com/lucas-maes/le-wm) | `lucas-maes/le-wm` | 4,690 | SIGReg 防坍塌 15M 端到端像素 JEPA WM | [LeWorldModel_Deep_Dive.md](../deep-dives/WM/LeWorldModel_Deep_Dive.md) |
| [lingbot-world](https://github.com/Robbyant/lingbot-world) | `Robbyant/lingbot-world` | 4,602 | 开源实时长时一致交互式视频世界模型 | [LingBot_World_and_MatrixGame_Deep_Dive.md](../deep-dives/WM/LingBot_World_and_MatrixGame_Deep_Dive.md) |
| [dreamerv3](https://github.com/danijar/dreamerv3) | `danijar/dreamerv3` | 4,057 | Nature 2025 单超参跨域 MBRL 世界模型 | [DreamerV3_and_Dreamer4_Deep_Dive.md](../deep-dives/WM/DreamerV3_and_Dreamer4_Deep_Dive.md) |
| [Matrix-Game](https://github.com/SkyworkAI/Matrix-Game) | `SkyworkAI/Matrix-Game` | 3,040 | Self-Forcing/DMD 实时 40FPS 流式世界模型 | [LingBot_World_and_MatrixGame_Deep_Dive.md](../deep-dives/WM/LingBot_World_and_MatrixGame_Deep_Dive.md) |
| [diamond](https://github.com/eloialonso/diamond) | `eloialonso/diamond` | 2,138 | NeurIPS 2024 像素空间扩散世界模型 | [DIAMOND_Deep_Dive.md](../deep-dives/WM/DIAMOND_Deep_Dive.md) |
| [tdmpc2](https://github.com/nicklashansen/tdmpc2) | `nicklashansen/tdmpc2` | 1,013 | ICLR 2024 Decoder-Free 隐式规划世界模型 | [TDMPC2_Deep_Dive.md](../deep-dives/WM/TDMPC2_Deep_Dive.md) |
| [closed_source/](./closed-source/WM) | Genie 1–4 / Dreamer 4 | 闭源 | 交互式视频世界与离线视频 MBRL 里程碑 | [Closed_WM_Genie_Series_Deep_Dive.md](../deep-dives/WM/Closed_WM_Genie_Series_Deep_Dive.md) |

### 3. World Action Models（`WAM/`，8 开源 + 2 闭源档案）
| 本地目录 | GitHub | Stars (2026-12) | 核心定位 | 深度解析 |
|---|---|---:|---|---|
| [dreamzero](https://github.com/dreamzero0/dreamzero) | `dreamzero0/dreamzero` | 2,807 | 14B 视频扩散联合视频-动作零样本策略 | [DreamZero_Deep_Dive.md](../deep-dives/WAM/DreamZero_Deep_Dive.md) |
| [lingbot-va](https://github.com/Robbyant/lingbot-va) | `Robbyant/lingbot-va` | 2,006 | 因果自回归扩散 MoT + 异步闭环控制 | [LingBot_VA_Deep_Dive.md](../deep-dives/WAM/LingBot_VA_Deep_Dive.md) |
| [FastWAM](https://github.com/yuantianyuan01/FastWAM) | `yuantianyuan01/FastWAM` | 1,691 | 训练期视频监督 + 推理跳过视频 (190ms) | [FastWAM_Deep_Dive.md](../deep-dives/WAM/FastWAM_Deep_Dive.md) |
| [giga-world-policy](https://github.com/open-gigaai/giga-world-policy) | `open-gigaai/giga-world-policy` | 1,422 | 动作中心高效解耦推理 WAM | [Motus_and_GigaWorldPolicy_Deep_Dive.md](../deep-dives/WAM/Motus_and_GigaWorldPolicy_Deep_Dive.md) |
| [Motus](https://github.com/thu-ml/Motus) | `thu-ml/Motus` | 1,323 | 三专家 MoT + UniDiffuser 统一具身基座 | [Motus_and_GigaWorldPolicy_Deep_Dive.md](../deep-dives/WAM/Motus_and_GigaWorldPolicy_Deep_Dive.md) |
| [RynnVLA-002](https://github.com/alibaba-damo-academy/RynnVLA-002) | `alibaba-damo-academy/RynnVLA-002` | 1,144 | 统一自回归图文动作流 + 连续动作加速头 | [RynnVLA002_WorldVLA_Deep_Dive.md](../deep-dives/WAM/RynnVLA002_WorldVLA_Deep_Dive.md) |
| [cosmos-policy](https://github.com/NVlabs/cosmos-policy) | `NVlabs/cosmos-policy` | 898 | 零架构改动将 Cosmos 视频模型化为策略+价值 | [Cosmos_Policy_Deep_Dive.md](../deep-dives/WAM/Cosmos_Policy_Deep_Dive.md) |
| [unified-world-model](https://github.com/WEIRDLabUW/unified-world-model) | `WEIRDLabUW/unified-world-model` | 259 | 独立扩散时间步统一策略/正动力学/逆动力学 | [UWM_Unified_World_Models_Deep_Dive.md](../deep-dives/WAM/UWM_Unified_World_Models_Deep_Dive.md) |
| [closed_source/](./closed-source/WAM) | UniPi / GR00T 2 | 闭源 | 级联 WAM 鼻祖与 NVIDIA 工业级 WAM 旗舰 | [Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md](../deep-dives/WAM/Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md) |

# RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control

- **机构**: Google DeepMind
- **时间**: 2023-07（CoRL 2023 / PMLR 229:2165-2183）
- **状态**: 闭源（无官方代码与权重）
- **Paper (arXiv)**: https://arxiv.org/abs/2307.15818
- **Proceedings (PMLR)**: https://proceedings.mlr.press/v229/zitkovich23a.html
- **本地 PDF**: `../../../../papers/EAI-2/230728_RT-2_RT-2 Vision-Language-Action Models Transfer Web Knowledge to Robotic Control.pdf`
- **深度解析**: [Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md](../../../../deep-dives/VLA/Closed_VLA_RT2_GeminiRobotics_Helix_Deep_Dive.md)

## 为何必读
正式提出 **VLA（Vision-Language-Action）** 范式：将 7-DoF 机器人动作离散化为 256-bin 文本 token，与互联网视觉语言数据在 PaLI-X (55B) / PaLM-E (12B) 上联合微调（co-fine-tuning），首次展示网络语义推理能力向真机控制的涌现迁移（未见物体/背景/指令成功率较 RT-1 提升 2×–3×）。

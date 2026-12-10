# NVIDIA GR00T 2 / GR00T 2 Turbo

- **机构**: NVIDIA (GEAR Lab)
- **时间**: 2026-11（CoRL 2026 发布）
- **状态**: 截至 2026-12-08 仅发布研究主页、白皮书与 Human-1M-100K 开放数据子集（代码计划中）
- **Official Page**: https://research.nvidia.com/labs/gear/gr00t-2/
- **Open Human Data**: https://huggingface.co/datasets/nvidia/Human-1M-100K
- **深度解析**: [Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md](../../../../deep-dives/WAM/Closed_WAM_UniPi_and_GR00T2_Deep_Dive.md)

## 为何必读
标志 NVIDIA 机器人主线从 GR00T N1.7（VLA）正式切换至 WAM：基于 Cosmos-Predict2.5-2B 初始化单 DiT 联合去噪未来视频与动作块，预训练数据中人类第一视角视频占 ~92% 时长（402,730 h + 10,184 h UMI + 23,500 h 遥操作）；Turbo 版采用 Wan 2.2 16× 高压缩 VAE，在 Unitree G1 板载 Jetson Thor 上 124ms 推理。

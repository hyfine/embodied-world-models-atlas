# 研究索引 · Research catalog

[中文导读](docs/guide.zh-CN.md) · [English guide](docs/guide.en.md) · [Interactive atlas](https://hyfine.github.io/embodied-world-models-atlas/) · [Selection rules](EVIDENCE.md)

61 entries · 2026-12-28. 年份指早期公开版本，source 指链接或标明的发表版本。Year denotes early public release, not necessarily proceedings year. Missing links mean not indexed, not unavailable.

## M · 想象与规划 / Imagination & planning

<a id="slotworld"></a>

### 2026 · SlotWorld

将每帧联合学习为少量对象槽（object slots）及其动作条件动力学，推理推演速度较视频世界模型提升约两个数量级，可在数秒内完成想象中 RL。紧凑对象槽假设场景可分解为少量离散物体，复杂形变或密集接触仍需真机核验。

Jointly learn compact object slots and action-conditioned dynamics per frame, speeding rollouts by roughly two orders of magnitude for fast imagination RL. Compact slot states assume clean object decomposition; deformable or cluttered contact still needs physical calibration.

[arXiv](<https://arxiv.org/abs/2612.32619v1>)

<a id="supermimic"></a>

### 2026 · SuperMimic

用单一可微世界模型规模化训练人形全身动作跟踪策略，减少逐动作无模型 RL 的高昂采样成本。运动跟踪验证的是身体动力学，而非开放语义操作。

Scale humanoid whole-body motion tracking across large motion datasets with a single differentiable world model. Tracking fidelity validates body dynamics rather than open-ended semantic manipulation.

[arXiv](<https://arxiv.org/abs/2610.28480v3>) · [GitHub](<https://github.com/HybridRobotics/supermimic>)

<a id="dreamerv3"></a>

### 2023 · DreamerV3

沿用潜空间想象，用归一化等稳定化设计跨域训练。多种控制环境的证据不能直接外推到家务机器人。

Normalization and other stabilizers make latent imagination work across diverse control domains. That breadth is not a household-robot trial.

[Nature 2025](<https://www.nature.com/articles/s41586-025-08744-2>) · [GitHub](<https://github.com/danijar/dreamerv3>)

<a id="tdmpc2"></a>

### 2023 · TD-MPC2

在任务导向潜空间做短视野规划，再用终端价值估计更远的回报；无需让每个像素都可解码。

Plan short trajectories in a task-oriented latent space and use terminal value to estimate what lies beyond. Pixel reconstruction is not required.

[ICLR 2024 · preprint](<https://arxiv.org/abs/2310.16828>) · [GitHub](<https://github.com/nicklashansen/tdmpc2>)

<a id="dreamer"></a>

### 2019 · Dreamer

在模型想象的轨迹上训练策略和价值函数，把规划的部分成本移到训练期。部署时无需每步穷举未来。

Train an actor and value function on imagined latent trajectories. This shifts work to training rather than searching over futures at every decision.

[ICLR 2020 · preprint](<https://arxiv.org/abs/1912.01603>) · [GitHub](<https://github.com/danijar/dreamer>)

<a id="muzero"></a>

### 2019 · MuZero

只学习搜索需要的奖励、价值和策略先验，用树搜索择步；不要求重建棋盘或游戏画面。

Learn reward, value and policy priors for tree search rather than reconstructing the board or screen. Accuracy is tied to the decision task.

[Nature 2020](<https://www.nature.com/articles/s41586-020-03051-4>)

<a id="planet"></a>

### 2018 · PlaNet

从像素学习带记忆的潜状态，在里面比较候选动作序列，执行第一步再规划。速度与搜索预算直接相关。

Learn a recurrent latent state from pixels, compare candidate action sequences in that state, execute the first step and replan. Search costs time at each decision.

[ICML 2019 · PMLR](<https://proceedings.mlr.press/v97/hafner19a.html>) · [GitHub](<https://github.com/google-research/planet>)

<a id="world-models"></a>

### 2018 · World Models

视觉编码器压缩画面，循环模型预测潜状态，小控制器读出动作。控制器在梦中找到的捷径未必存在于真实环境。

A visual encoder compresses frames; a recurrent model predicts latent dynamics; a small controller acts. A shortcut found inside the dream need not exist in the environment.

[NeurIPS 2018 · preprint](<https://arxiv.org/abs/1803.10122>) · [GitHub](<https://github.com/hardmaru/WorldModelsExperiments>)

<a id="dyna"></a>

### 1991 · Dyna

同一学习器既消费真实转移，也消费模型模拟的转移。模型的价值是让一次真实经验被多用几次，不是生成画面。

The learner updates from both experienced and model-generated transitions. The point is to reuse real experience, not to generate pictures.

[ACM SIGART Bulletin](<https://doi.org/10.1145/122344.122377>)

## F · 观测、事件与特征预测 / Predicting observations, events & features

<a id="atlas-wl"></a>

### 2026 · Atlas (World Labs)

用 14B 帧级自回归扩散与刚体不变相机注意力（RICE）统一 3D 场景重建与新视角世界生成。一致的几何视角合成不等于可执行的接触控制策略。

A 14B framewise autoregressive diffusion model with rigid-invariant camera attention (RICE) unifies 3D reconstruction and world generation. Consistent view synthesis does not by itself supply contact control.

[arXiv](<https://arxiv.org/abs/2612.12474v1>)

<a id="dejaworld"></a>

### 2026 · DejaWorld

通过上下文视频—动作示例接地（in-context dynamics grounding），让动作条件视频世界模型适配未见本体、相机位姿与控制约定。上下文接地依赖所选示例与查询场景的可比性。

Adapt action-conditioned video world models to unfamiliar robots, cameras and control conventions via in-context video–action examples. Grounding quality still depends on how representative the retrieved examples are.

[arXiv](<https://arxiv.org/abs/2612.15199v1>)

<a id="dreamtrue"></a>

### 2026 · DreamTrue

用反事实动作和学习到的交互反馈修正视频预测。它研究动作遵从度，而非仅让画面逼真；预测成功仍需真机核对。

Use counterfactual actions and learned interaction feedback to improve action following, not just visual fidelity. Predicted success still needs real-world calibration.

[arXiv](<https://arxiv.org/abs/2610.12468>) · [GitHub](<https://github.com/brave-eai/DreamTrue>)

<a id="swiftrtc"></a>

### 2026 · SwiftRTC

面向 WAM 的免重训实时分块（RTC）加速系统：通过 AutoAct 识别动作无关上下文、FC-VJP 将注意力反传限制在动作查询，并用跨步重叠（XSO）并行跑下一步视频与当前动作更新，较 CUDA-graph RTC 提速 1.71–2.40×，在 30 Hz 双臂 PiPER 传送带抓取上达 86.7%（对比原生异步 53.3% / 推理 RTC 13.3%）。收益依赖模型具备可分离的动作无关前缀与固定张量图结构。

Retraining-free real-time chunking acceleration for WAMs combining AutoAct, Frozen-Context VJP and Cross-Step Overlap: runs 1.71–2.40× faster than CUDA-graph RTC with FP32 bitwise agreement and raises 30 Hz dual-arm conveyor grasping to 86.7% (vs 53.3% naive async and 13.3% inference RTC). Speedups depend on separable action-independent context and static CUDA-graph execution.

[arXiv](<https://arxiv.org/abs/2612.39884v1>)

<a id="cosmos"></a>

### 2025 · Cosmos World Foundation Model Platform

把生成式视频先验做成可适配的平台；给出提示或视频条件不等同于精确遵循机器人动作。

Package generative video priors for downstream adaptation. Conditioning on prompts or video alone does not establish sensitivity to precise robot actions.

[arXiv](<https://arxiv.org/abs/2501.03575>) · [GitHub](<https://github.com/NVIDIA/Cosmos>) · [Hugging Face](<https://huggingface.co/nvidia/Cosmos-1.0-Diffusion-7B-Video2World>)

<a id="vjepa2"></a>

### 2025 · V-JEPA 2 / 2-AC

先从无动作视频预测特征，再固定编码器、用机器人交互训练动作条件预测器，以目标图像特征做规划。Hub 链接是视频编码器，不是完整控制器。

First predict video features; freeze the encoder and train an action-conditioned predictor on robot interactions for goal-image planning. The linked Hub card is the video encoder, not the controller.

[arXiv](<https://arxiv.org/abs/2506.09985>) · [GitHub](<https://github.com/facebookresearch/vjepa2>) · [Hugging Face](<https://huggingface.co/facebook/vjepa2-vitg-fpc64-384>)

<a id="diamond"></a>

### 2024 · DIAMOND

直接扩散生成动作条件画面，并在生成环境里训练 Atari 策略。小物体细节影响得分，但游戏不是实物接触。

Generate action-conditioned pixels with diffusion and train an Atari policy in the resulting environment. Small details affect score; game dynamics are not physical contact.

[NeurIPS 2024 · preprint](<https://arxiv.org/abs/2405.12399>) · [GitHub](<https://github.com/eloialonso/diamond>)

<a id="genie"></a>

### 2024 · Genie

从无动作标签的视频学习离散潜动作，再按潜动作生成交互轨迹；可玩按钮不等于机器人的关节指令。

Infer discrete latent actions from videos without action labels, then condition an interactive generator on them. A playable button is not a calibrated robot command.

[ICML 2024 · preprint](<https://arxiv.org/abs/2402.15391>)

<a id="touch"></a>

### 2017 · The Feeling of Success

比较视觉、触觉及二者结合对抓取结果的预测。它预测成功事件，不生成整段未来，展示了比视频更窄但有用的预测目标。

Compare vision, touch and their combination for predicting grasp outcomes. This event predictor illustrates a narrower target than a video; it is not a general simulator.

[CoRL 2017 · PMLR](<https://proceedings.mlr.press/v78/calandra17a.html>)

<a id="foresight"></a>

### 2016 · Deep Visual Foresight

给视频预测器不同的电机指令，用预测的像素运动挑选推物轨迹，再从新图像重规划。这里画面的用途是选动作。

Condition a video predictor on candidate motor commands, use predicted pixel motion to select a push and replan from a new image. The image is useful because it changes the action choice.

[ICRA 2017 · preprint](<https://arxiv.org/abs/1610.00696>)

## P · 技能与动作策略 / Skills & policies

<a id="pi05"></a>

### 2025 · π0.5

结合异构数据、高层子任务与低层动作，研究未见家庭环境中的指令执行；新家庭并不等于任意新本体。

Combine heterogeneous data, high-level subtasks and low-level actions for instructions in unseen homes. An unseen home is not an arbitrary unseen embodiment.

[arXiv](<https://arxiv.org/abs/2504.16054>) · [GitHub](<https://github.com/Physical-Intelligence/openpi>)

<a id="smolvla"></a>

### 2025 · SmolVLA

用紧凑的视觉语言动作模型和异步执行降低实验门槛；测延迟时要包含相机、推理和控制的端到端链路。

A compact VLA and asynchronous execution lower the barrier to experiments. Measure latency across camera, inference and control, not just the forward pass.

[arXiv](<https://arxiv.org/abs/2506.01844>) · [GitHub](<https://github.com/huggingface/lerobot>) · [Hugging Face](<https://huggingface.co/lerobot/smolvla_base>)

<a id="octo"></a>

### 2024 · Octo

用多机器人轨迹训练可适配不同观测和动作空间的通用策略；新接口仍可能需要微调。

Pretrain a generalist policy on cross-robot trajectories and adapt input/output interfaces. New embodiments can still require fine-tuning.

[RSS 2024 · preprint](<https://arxiv.org/abs/2405.12213>) · [GitHub](<https://github.com/octo-models/octo>) · [Hugging Face](<https://huggingface.co/rail-berkeley/octo-base-1.5>)

<a id="openvla"></a>

### 2024 · OpenVLA

融合视觉特征，用语言模型输出离散动作。运行权重之前，先核对动作反归一化统计对应哪台机器人。

Fuse visual features and generate discrete robot actions with a language model. Check the embodiment-specific unnormalization statistics before interpreting its outputs.

[CoRL 2024 · PMLR 2025](<https://proceedings.mlr.press/v270/kim25c.html>) · [GitHub](<https://github.com/openvla/openvla>) · [Hugging Face](<https://huggingface.co/openvla/openvla-7b>)

<a id="pi0"></a>

### 2024 · π0

在视觉语言骨干旁加入流匹配动作专家，生成连续动作块；相同语言指令仍需对应具体坐标系。

Attach a flow-matching action expert to a vision-language backbone to generate continuous action chunks. Instructions still need a concrete coordinate frame.

[arXiv](<https://arxiv.org/abs/2410.24164>) · [GitHub](<https://github.com/Physical-Intelligence/openpi>)

<a id="act"></a>

### 2023 · ACT / ALOHA

从低成本双臂示范学习成段的关节动作，对重叠预测做时间集成以稳定动作。效果依赖示范和控制接口。

Learn joint-action chunks from low-cost bimanual demonstrations and ensemble overlapping predictions over time. Results depend on demonstrations and the control interface.

[RSS 2023 · preprint](<https://arxiv.org/abs/2304.13705>) · [GitHub](<https://github.com/tonyzhaozh/act>)

<a id="diffusion-policy"></a>

### 2023 · Diffusion Policy

对动作序列而非世界画面去噪，能表达绕物体左走或右走等多种解；只执行一段便重新观测。

Denoise action sequences rather than images of the future. Multiple routes around an object can coexist; execute a prefix before observing again.

[RSS 2023](<https://roboticsproceedings.org/rss19/p026.html>) · [GitHub](<https://github.com/real-stanford/diffusion_policy>)

<a id="rt2"></a>

### 2023 · RT-2

把动作编码成文本符号，将机器人示范与视觉语言任务一起微调。语义迁移不证明获得了精确的物理预测器。

Encode actions as text tokens and co-fine-tune on robot demonstrations and vision-language tasks. Semantic transfer is not proof of precise physical prediction.

[CoRL 2023 · PMLR](<https://proceedings.mlr.press/v229/zitkovich23a.html>)

<a id="rt1"></a>

### 2022 · RT-1

把图像和指令编码后预测离散化机器人动作；覆盖许多任务不等于掌握任意新硬件的控制接口。

Encode images and instructions to predict discretized actions. Task breadth does not confer a control interface for arbitrary new hardware.

[RSS 2023 · preprint](<https://arxiv.org/abs/2212.06817>) · [GitHub](<https://github.com/google-research/robotics_transformer>)

<a id="saycan"></a>

### 2022 · SayCan

语言模型判断哪个技能符合指令，价值函数判断当前能否完成，再调用已有技能。技能库外的动作不会自动出现。

Combine language-based usefulness with a learned feasibility score, then execute an existing skill. The planner cannot summon actions absent from its skill library.

[CoRL · preprint](<https://arxiv.org/abs/2204.01691>) · [GitHub](<https://github.com/google-research/google-research/tree/master/saycan>)

<a id="legged"></a>

### 2021 · Learning to Walk in Minutes

用大量并行模拟环境训练四足运动策略，再迁移到真机。这是具身策略，但策略不必预测下一帧。

Train locomotion policies in many parallel simulated environments, then transfer to hardware. This is embodied learning without requiring next-frame prediction.

[CoRL · preprint](<https://arxiv.org/abs/2109.11978>) · [GitHub](<https://github.com/leggedrobotics/legged_gym>)

<a id="brooks"></a>

### 1991 · Intelligence without representation

从在真实环境中运行的分层感知—行动行为出发，质疑必须先建统一内部表征的假设。它是设计立场，不是关于所有任务的定理。

Start with layers of situated sensor-to-action behavior rather than a single central representation. This is a design position, not a theorem about every task.

[Artificial Intelligence](<https://doi.org/10.1016/0004-3702(91)90053-M>)

## J · 世界—动作耦合 / World-action coupling

<a id="act-by-drawing"></a>

### 2026 · Act by Drawing

将本体状态与未来 6-DoF 末端动作直接渲染为视频画布内的规范像素面板（action panel），不引入额外动作模块即可由视频模型联合生成并解析解码。像素带编码舍弃了原生高频力矩/触觉信号，推理仍受视频扩散延迟约束。

Render proprioceptive states and future 6-DoF actions as a canonical pixel tile inside the video canvas, keeping pretrained video generators intact with analytical decoding. Pixel-band encoding omits native force/torque feedback and still incurs video-diffusion latency.

[arXiv](<https://arxiv.org/abs/2612.32223v1>)

<a id="dreamzero"></a>

### 2026 · DreamZero

从视频扩散骨干联合预测视觉未来和机器人动作。读结果要区分任务进度与完整成功，也要区分不同本体的检查点。

Use a video-diffusion backbone to jointly predict visual futures and actions. Distinguish task progress from complete success and compare the correct embodiment checkpoint.

[arXiv](<https://arxiv.org/abs/2602.15922>) · [GitHub](<https://github.com/dreamzero0/dreamzero>) · [Hugging Face](<https://huggingface.co/GEAR-Dreams/DreamZero-DROID>)

<a id="drift-wam"></a>

### 2026 · Drift-WAM

无需多步教师蒸馏的单步 WAM：视频分支用 Future Video Alignment 对齐单次前向特征与真值未来，动作分支用逐分量漂移损失实现 45.5 ms 单步多模态动作采样。单步对齐仍依赖训练期真值未来监督，长程扰动恢复有待进一步验证。

Train a one-step WAM without a multi-step teacher via Future Video Alignment for single-pass video features and a per-component drifting loss for 45.5 ms multimodal action chunks. Training still requires ground-truth future supervision and needs long-horizon recovery stress tests.

[arXiv](<https://arxiv.org/abs/2612.29867v1>)

<a id="fastwam"></a>

### 2026 · Fast-WAM

训练保留未来视频监督，动作推理跳过未来视频采样。该组消融区分了训练表征收益与执行时想象成本，并未证明所有任务都不需要在线预测。

Retain future-video supervision but omit future-video sampling at execution. The ablations distinguish training benefits from runtime imagination, not a universal rule that foresight is unnecessary.

[arXiv](<https://arxiv.org/abs/2603.16666v2>)

<a id="geact"></a>

### 2026 · GE-Act 2.0

先压缩保留控制所需信息，再单步预测视觉未来，用逆动力学反推动作。能达到同一画面的动作可能不止一条。

Compress control-relevant information, predict a visual future in one step and infer actions with inverse dynamics. More than one action can reach a similar image.

[arXiv](<https://arxiv.org/abs/2609.05588>)

<a id="origin0"></a>

### 2026 · ORIGIN-0

基于无 ViT 的 4D 传感器无关骨干 World Transformer（WoT），在 2.8 万小时驾车/操作/导航/第一视角数据上从零单阶段预训练 1B 物理原生 JEPA 基座（Representation-Action-World 下一潜态预测 + 动作解码，不重建像素、无教师蒸馏）。跨驾车与操作基准表现亮眼，但权重尚未开源，且无像素重建下的细粒度接触与开放指令泛化仍需独立复现。

End-to-end 1B physics-native JEPA foundation model trained from scratch in a single stage on 28,000 hours of driving, manipulation, navigation and egocentric data via Representation-Action-World next-latent prediction and a ViT-free 4D World Transformer without pixel generation or distillation. Checkpoints are not yet public, and fine-grained contact or open-vocabulary generalization needs independent verification.

[arXiv](<https://arxiv.org/abs/2612.40796v1>)

<a id="phoenix"></a>

### 2026 · Phoenix

先学场景结构表征，再用于世界—动作模型；读跨平台成绩要核对每个基准的后训练，不能笼统称为零样本。

Learn scene-structure representations for world-action modeling. Check benchmark-specific post-training before interpreting cross-platform results as zero-shot.

[arXiv](<https://arxiv.org/abs/2611.24938>)

<a id="pi1"></a>

### 2026 · π1

从纯语言 Qwen3-8B 与从零训练 ViT-g/16 做动作原生多模态预训练，三专家 MoT 联合训练连续动作与非对称未来视频（推理零视频开销）及并行 V/Q 价值专家，并以任务级（1–2s）+运动级（250ms）异步推理将 50% 物理任务视界推至 6 分 53 秒。模型完全闭源，复杂现实长程任务仍需任务族微调，且短程评测存在部分提示重叠。

Action-native 8B multimodal pre-training from text-only Qwen3 and a scratch ViT-g/16: a three-expert MoT jointly learns continuous actions and training-only future video latents plus a parallel V/Q value expert, extending the 50% physical task horizon to 6 min 53 s via asynchronous task- and motion-level reasoning. Weights are closed, complex real-world tasks still use task-family fine-tuning, and short-quartile prompts partly overlap training.

[Tech Report · Physical Intelligence](<https://www.pi.website/download/pi1.pdf>)

<a id="spatialumi"></a>

### 2026 · Spatial-UMI-Dream

从 RGB-D 示范先学世界、再联合学视频、度量深度与动作。显式距离有助于区分看起来相同但够不着的物体；需要合适的传感数据。

Train first on the world, then jointly predict RGB, metric depth and actions from RGB-D demonstrations. Depth can distinguish apparent proximity from reachability, but requires suitable sensor data.

[arXiv](<https://arxiv.org/abs/2611.07229>)

<a id="swam"></a>

### 2026 · SWAM

研究加入动作学习后如何保持语言与视频对齐，并在固定训练预算下比较数据混合。三项实机任务的结果不是对任意数据规模或本体的保证。

Study how action learning affects language–video alignment and compare data mixtures at a fixed training budget. The three physical tasks do not establish a universal scaling law.

[arXiv](<https://arxiv.org/abs/2611.12870v2>) · [GitHub](<https://github.com/shaaaaron/SWAM>)

<a id="voxwam"></a>

### 2026 · VoxWAM

纯靠标定多视角 RGB（无硬件深度传感器）构建 2 cm 视角不变 3D 语义占据场、因果 3D 占据 VAE 4D 世界模型与 0.8B 占据原生策略（单次预填、推理免未来解码），用扫描 3D 机器人体积跨构型模拟接触动力学。依赖精确外参标定，2 cm 体素分辨率对极细柔性物或亚毫米插拔仍是瓶颈。

3D-native world-action framework from calibrated multi-view RGB without depth hardware: builds a view-invariant 2 cm 3D semantic occupancy field, a causal 3D Occupancy VAE 4D DiT world model conditioned on swept robot volumes, and a 0.8B occupancy-native policy with future-decoding-free control. Relies on calibrated extrinsics, and 2 cm voxels remain coarse for sub-millimeter insertion or thin deformables.

[arXiv](<https://arxiv.org/abs/2612.40194v1>)

<a id="wm4vla"></a>

### 2026 · WM4VLA

在异步动作块执行间隙，先由世界模型预测“动作真正生效时刻”的未来观测，再交由 VLA 推理，以缓解观测—执行错位。预测前瞻的有效性受限于世界模型时延与动态漂移。

Forecast the execution-time visual observation with a world model before running VLA inference, mitigating observation–execution staleness in asynchronous chunking. Gains depend on forecast latency and dynamics accuracy.

[arXiv](<https://arxiv.org/abs/2612.17132v2>)

<a id="worldmemory"></a>

### 2026 · WorldMemory

在单个视觉扩散 Transformer WAM 中统一长视野历史回忆与未来预测，解决“当前画面相似、但正确动作取决于早期事件”的长程操作难题。记忆检索仍需与真实长程闭环恢复一起检验。

Unify episodic recall and future prediction inside one visual diffusion WAM for long-horizon tasks where similar views require different actions based on earlier events. Recall gains still need closed-loop recovery tests.

[arXiv](<https://arxiv.org/abs/2612.18403v1>)

<a id="zeta0"></a>

### 2026 · ζ0

训练教师读取实录未来的视觉特征和关节轨迹，部署只用预测的未来表征。作者在两个策略基座上评测；这不是只凭视觉就能保证人形控制的结论。

A training teacher uses recorded visual and body futures; deployment uses predicted future features instead. Results on two policy bases are not a guarantee of general humanoid control.

[arXiv](<https://arxiv.org/abs/2611.29277v1>) · [GitHub](<https://github.com/chenyizhi123/Zeta0>)

<a id="uwm"></a>

### 2025 · Unified World Models

在共享 Transformer 中给动作和视频使用独立扩散时间步。改变已知量和去噪目标，同一系统可充当策略、前向或逆动力学模型。

Independent noise schedules for video and action in a shared transformer let the same system operate as a policy, forward dynamics or inverse dynamics by changing the conditioning.

[arXiv](<https://arxiv.org/abs/2504.02792v3>) · [GitHub](<https://github.com/WEIRDLabUW/unified-world-model>)

<a id="gr1"></a>

### 2023 · GR-1

用视频生成预训练时序主干，再在机器人数据上预测未来图像与动作。共同训练不等于部署时搜索多条候选轨迹。

Pretrain on video generation, then predict future images and robot actions with a shared sequence model. Joint training does not imply searching competing futures at deployment.

[arXiv](<https://arxiv.org/abs/2312.13139v2>) · [GitHub](<https://github.com/bytedance/GR-1>)

<a id="susie"></a>

### 2023 · SuSIE

图像编辑器提出子目标；单独训练的目标条件策略用当前观测去实现它。可把子目标不可达与执行器失手分开诊断。

An image editor supplies intermediate goals to a separately trained goal-conditioned policy. Test subgoal reachability separately from execution given a reachable goal.

[arXiv](<https://arxiv.org/abs/2310.10639>) · [GitHub](<https://github.com/kvablack/susie>)

<a id="unipi"></a>

### 2023 · UniPi

给定当前图像与任务文本，先生成一段期望的视频，再从帧间变化提取可执行动作。视觉计划是接口，不是电机命令。

Generate a desired video trajectory from an image and instruction, then extract controls from the frame transitions. A visual plan is an interface, not a motor command.

[NeurIPS 2023 · preprint](<https://arxiv.org/abs/2302.00111>)

## E · 环境、数据与评测 / Environments, data & evaluation

<a id="action-free-trap"></a>

### 2026 · Action-Free Vision Misleads WAMs

对照实验表明：含偏差静态未来的无动作视频监督可将 WAM 在特定视觉标记下的成功率从 95.5% 压低至 0.2%，而动作标注位置决定该偏差是否显化为控制失效。受控标记实验揭示了失效机制，尚不等同于自然网络视频中偏差的普遍比例。

Controlled interventions show biased static-future action-free video can drop WAM task success from 95.5% to 0.2% under visual markers, while action-label placement governs whether the bias surfaces in control. Synthetic markers isolate the mechanism rather than measuring natural web-video prevalence.

[arXiv](<https://arxiv.org/abs/2612.30659v1>)

<a id="blind-floor"></a>

### 2026 · Blind Floor

用全零图像的“盲策略”作为基线下限评测 156 个视觉运动策略：盲策略在未扰动 LIBERO 上可达 62.5–82.1%，而含 SmolVLA 在内的视觉策略在光照/视角/噪声扰动下常跌破盲基线。该下限反映固定桌面基准的本体先验，开放非结构化场景的盲基线更低。

Evaluate 156 visuomotor policies against zeroed-camera blind counterparts: blind policies solve 62.5–82.1% of unperturbed LIBERO episodes, yet sighted policies including SmolVLA drop below that floor under appearance or viewpoint shifts. Fixed-layout benchmarks inflate proprioceptive priors relative to unstructured scenes.

[arXiv](<https://arxiv.org/abs/2612.34519v1>)

<a id="wam-guard"></a>

### 2026 · WAM-Guard

用 WAM 自身的三个弱副产物信号（进度增量、想象画面变化量、内部特征分布）归一均值构建闭环失败监控器：在 Cosmos Policy 的 10 项长程任务与 7 种设置下将 AUROC 从最佳单信号 0.725 提至 0.795（10% 误报率捕获 51% 失败），并揭示仅换随机噪声就会令 1/8 回合结果翻转。监控信号在单任务外仍需按新策略校准尺度，且 51% 召回率不足以单独充当安全停机保障。

Closed-loop WAM failure monitor averaging three normalized internal by-products (predicted progress rise, imagined change, internal features): improves Cosmos Policy failure AUROC from 0.725 to 0.795 across 10 long tasks (catching 51% of failures at 10% FAR vs 37%) and documents that changing random noise alone flips 1 in 8 episodes. Thresholds still require per-policy calibration and 51% recall is not a standalone safety guarantee.

[arXiv](<https://arxiv.org/abs/2612.38068v1>)

<a id="wam-vs-vla"></a>

### 2026 · WAM vs VLA (Controlled)

在同等规模基座（Qwen3-VL-8B 对比 Wan2.2-5B + 冻结 UMT5-XXL）与完全一致的 638M 流匹配动作专家和数据日程下受控对比 VLA 与 WAM：W-WAM 在 114 项任务中赢下 62 项（扰动下领先扩大至 +6.4~9.1 分，真机 78% vs 72%），且优势几乎全部来自训练期视频监督（+10.65~16.00 分，去掉视频监督则 6 项全败）。结论限于所选两套基座与操作基准，不能外推至所有语言强推理或开放家庭长程任务。

Controlled head-to-head comparison pairing Qwen3-VL-8B (Q-VLA) and Wan2.2-5B + frozen UMT5-XXL (W-WAM) with an identical 638M flow-matching action expert on matched data: W-WAM wins 62/114 tasks (+6.4–9.1 pts under perturbations; 78% vs 72% real-world), driven entirely by training-time video supervision (+10.65–16.00 pts; trails Q-VLA without it). Findings are bounded by the two tested backbones and manipulation suites rather than all language-heavy long-horizon tasks.

[arXiv](<https://arxiv.org/abs/2612.41454v1>) · [GitHub](<https://github.com/iPPLab/WAM-vs-VLA>)

<a id="droid"></a>

### 2024 · DROID

用标准化硬件从多个站点收集真实轨迹，让背景和操作员更多样。站点多不等于机型多。

Collect real trajectories across sites using standardized hardware to diversify scenes and operators. Many sites do not mean many robot types.

[RSS 2024 · preprint](<https://arxiv.org/abs/2403.12945>) · [GitHub](<https://github.com/droid-dataset/droid>)

<a id="simpler"></a>

### 2024 · SIMPLER

用成对仿真和真机实验校准策略评测；关注排序及其偏差。一个设置下相关，不保证换夹爪后还相关。

Calibrate simulated policy evaluation with paired real trials. Correlated rankings on one setup do not establish correlation after changing grippers.

[arXiv](<https://arxiv.org/abs/2405.05941>) · [GitHub](<https://github.com/simpler-env/SimplerEnv>)

<a id="libero"></a>

### 2023 · LIBERO

按空间、物体、目标等划分操作任务，研究终身学习与知识迁移。应交代套件与任务顺序，不只报均值。

Group manipulation tasks by spatial, object and goal variation to study lifelong transfer. Report the suite and task order, not just a pooled average.

[NeurIPS 2023 · preprint](<https://arxiv.org/abs/2306.03310>) · [GitHub](<https://github.com/Lifelong-Robot-Learning/LIBERO>)

<a id="oxe"></a>

### 2023 · Open X-Embodiment / RT-X

汇集不同机器人数据，比较共享预训练的迁移收益。统一存储格式不会自动统一坐标、频率与夹爪语义。

Pool datasets across robots to study transfer from shared training. A common storage format does not align coordinates, control rates or gripper semantics.

[ICRA 2024 · preprint](<https://arxiv.org/abs/2310.08864>) · [GitHub](<https://github.com/google-deepmind/open_x_embodiment>)

<a id="habitat"></a>

### 2019 · Habitat

用可配置传感器、任务和三维模拟器研究在环导航；模拟器提供环境，不是智能体自己学出的世界模型。

Configurable sensors, tasks and a 3D simulator enable closed-loop navigation experiments. The simulator supplies the environment; the agent did not learn it.

[ICCV 2019 · CVF](<https://openaccess.thecvf.com/content_ICCV_2019/html/Savva_Habitat_A_Platform_for_Embodied_AI_Research_ICCV_2019_paper.html>) · [GitHub](<https://github.com/facebookresearch/habitat-lab>)

<a id="r2r"></a>

### 2017 · Room-to-Room / VLN

把自然语言路线与室内视点图配对，评估智能体能否走到目标。图上的可走边不等于真实底盘动力学。

Pair natural-language routes with indoor viewpoint graphs and ask whether an agent reaches the goal. Traversable graph edges are not mobile-base dynamics.

[CVPR 2018 · preprint](<https://arxiv.org/abs/1711.07280>) · [GitHub](<https://github.com/peteanderson80/Matterport3DSimulator>)

## S · 综述入口 / Survey lenses

<a id="survey-wm"></a>

### 2025 · A Comprehensive Survey on World Models for Embodied AI

按功能、时间建模、空间表征分轴比较。与本站按决策用途分组交叉阅读，避免把表征类型误当用途。

Compare functionality, temporal modeling and spatial representation. Cross this with the atlas's decision-role grouping rather than treating a representation as a use case.

[arXiv](<https://arxiv.org/abs/2510.16732>)

<a id="survey-vla"></a>

### 2024 · A Survey on Vision-Language-Action Models for Embodied AI

从组件、控制策略和任务规划梳理 VLA；适合补齐政策路线，但不是另一次独立真机验证。

Use the component, control and planning taxonomy to orient a VLA reading list. A survey is not an independent robot trial.

[arXiv](<https://arxiv.org/abs/2405.14093>)

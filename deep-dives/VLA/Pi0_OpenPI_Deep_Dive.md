# $\pi_0$ / $\pi_0$-FAST / $\pi_{0.5}$ 与 OpenPI 深度技术解析

> 本文基于 Physical Intelligence 三篇里程碑论文（$\pi_0$, Black et al. 2024; FAST / $\pi_0$-FAST, Pertsch et al. 2025; $\pi_{0.5}$, Black et al. 2025）以及本地克隆仓库 `open_repos/VLA/openpi/` 的真实 JAX & PyTorch 源码撰写，系统拆解 PaliGemma + Flow Matching Action Expert（MoT）双专家架构、DCT+BPE 频域动作分词器以及 $\pi_{0.5}$ 异构共训练与分层子任务推理范式。

---

## 0. 核心信息卡片

| 维度 | $\pi_0$（Flow Matching VLA 基座） | $\pi_0$-FAST（频域压缩自回归 VLA） | $\pi_{0.5}$（开放世界分层共训练 VLA） |
|---|---|---|---|
| **论文标题** | *$\pi_0$: A Vision-Language-Action Flow Model for General Robot Control* | *FAST: Efficient Action Tokenization for Vision-Language-Action Models* | *$\pi_{0.5}$: a Vision-Language-Action Model with Open-World Generalization* |
| **arXiv / 发布** | arXiv:2410.24164（2024-10） | arXiv:2501.09747（2025-01，RSS 2025） | arXiv:2504.16054（2025-04，CoRL 2025） |
| **核心机构** | Physical Intelligence ($\pi$) | Physical Intelligence, UC Berkeley, Stanford | Physical Intelligence ($\pi$) |
| **开源仓库** | [`Physical-Intelligence/openpi`](https://github.com/Physical-Intelligence/openpi)（本地：`open_repos/VLA/openpi`，统一承载 $\pi_0$ / $\pi_0$-FAST / $\pi_{0.5}$ 的 JAX 与 PyTorch 实现） | 同左 + HuggingFace `physical-intelligence/fast` | 同左（开源 `pi05_base`、`pi05_droid`、`pi05_libero` 权重） |
| **GitHub Stars（2026-12）** | **14,884**（VLA 模型仓库第一梯队标杆） | — | — |
| **参数规模** | **~3.3B**（PaliGemma 3B [SigLIP-SO400M + Gemma 2B] + Action Expert **311M**） | **~3.0B**（纯 PaliGemma 3B，无独立 Action Expert） | **~3.3B**（PaliGemma 3B + 311M adaRMS Action Expert） |
| **预训练数据** | 10,000+ 小时 / 903M 真机步（7 种机器人构型、68 项复杂任务 + OXE/Bridge/DROID） | 同 $\pi_0$ 数据混合；通用分词器 FAST+ 拟合自 1M 条跨本体 1 秒轨迹 | 异构混合：移动操作(MM) + 多场景静态(ME) + 实验室跨本体(CE) + 高层子任务(HL) + 互联网多模态(WD) + 人类口头指导(VI) |
| **核心定位** | **确立 VLM + Flow Matching MoT 动作专家的现代 VLA 主流架构范式** | **破解高频连续动作的自回归分词瓶颈，训练提速 5×** | **首个实现全新真实家庭 10–15 分钟长程开放世界泛化的分层 VLA** |
| **核心贡献** | 1) Mixture-of-Transformers (MoT) 双专家共享自注意力；2) Conditional Flow Matching + Beta 时间步采样，50Hz 灵巧控制；3) 预训练+高质量后训练（Pre-training / Post-training）双阶段范式 | 1) 揭示朴素 256-bin 在高频控制下的边际信息坍塌问题；2) 提出 DCT + 量化 + BPE 频域压缩分词（FAST / FAST+）；3) 首个 DROID 跨校园零样本通用策略 | 1) 两阶段混合训练（280k FAST 离散预训练 → 80k 离散+Flow Matching 联合后训练，含 Knowledge Insulation）；2) 单模型统一高层子任务 CoT 与底层 10 步 Flow 动作；3) 离散文本状态输入 + adaRMSNorm 注入时间步 |

---

## 1. 问题动机与范式定位

Physical Intelligence 围绕“通用物理智能体”在半年内连续发布了 $\pi_0 \to \pi_0\text{-FAST} \to \pi_{0.5}$ 三部曲，每一步都直击 VLA 演进的本质矛盾：

1. **$\pi_0$（解决“高频连续灵巧控制 vs VLM 离散语义”）**：
   早期 VLA（RT-2、OpenVLA）将每维动作离散为 256 个 Token 并逐个自回归预测，在 50Hz 双臂叠衣、收拾餐桌等高频多模态任务中既丢失精度又因串行解码速度过慢。$\pi_0$ 将互联网预训练的 PaliGemma (3B) 作为语义骨干，挂载一个轻量级 **Action Expert（Gemma 300M）**，两者在 Transformer 每一层的 Self-Attention 中共享注意力计算、在 FFN 与投影权重上独立解耦（即 **Mixture-of-Transformers, MoT**），用 10 步 Conditional Flow Matching 一次性生成 50 步高频连续动作块（Action Chunk）。
2. **$\pi_0$-FAST（解决“Flow Matching 训练收敛慢 & 自回归高频坍塌”）**：
   $\pi_0$ 虽然推理流畅，但 Flow Matching 目标训练收敛较慢，且在 DROID 等开放分布上的指令跟随与训练效率仍有提升空间。另一方面，Pertsch 等人通过样条插值实验揭示了朴素逐维离散化在高频数据下失效的根本原因：**高频相邻时间步动作高度自相关，Next-Token Prediction 退化为简单“复制上一步动作”的捷径，导致梯度信号坍塌**。FAST 借用 JPEG 思想，先对 1 秒动作块做 **离散余弦变换（DCT）** 去相关，再量化并用 **BPE** 压缩为稀疏高频 Token，让纯自回归 PaliGemma 训练收敛速度比扩散版 $\pi_0$ 快 **5×**，并首次在未见大学校园跑通 DROID 零样本泛化。
3. **$\pi_{0.5}$（解决“实验室到全新真实家庭的开放世界长程泛化”）**：
   $\pi_0$ 强于物理灵巧性，但要在**从未见过的真实家庭厨房/卧室**中完成长达 10–15 分钟的整理任务（如把脏碗放进水槽、整理抽屉、铺床），仅靠单一机器人遥操作数据远远不够。$\pi_{0.5}$ 将 $\pi_0$-FAST 的快速离散预训练与 $\pi_0$ 的 Flow Matching 实时推理合二为一（**先用 FAST + Web VQA + 检测框 + 子任务标注预训练 280k 步，再挂载 adaRMS Action Expert 联合后训练 80k 步**），并在推理时以同一模型先自回归生成高层语言子任务 $\hat{\ell}$（类似具身思维链 CoT），再由 Action Expert 10 步去噪输出底层动作块。

---

## 2. 整体架构拆解

### 2.1 $\pi_0$ 的 PaliGemma + Action Expert（MoT）架构

![pi0 通用流匹配 VLA 概览](../figures/pi0/fig1_p1.png)
*原图来源：$\pi_0$ Paper Fig. 1, PDF 第 1 页（跨本体数据集、PaliGemma VLM 底座与多构型通用控制概览）*

![pi0 移动双臂叠衣任务](../figures/pi0/fig2_p2.png)
*原图来源：$\pi_0$ Paper Fig. 2, PDF 第 2 页（$\pi_0$ 控制移动双臂操作器执行长程洗衣折叠任务，预训练覆盖 7 种机器人与 68 项任务）*

$\pi_0$ 的核心是**单 Transformer、双权重专家（Mixture-of-Transformers）**结构：
- **VLM 专家（Expert 0，初始化自 PaliGemma 3B）**：
  - 视觉编码器：**SigLIP-SO400M/14**（400M），对最多 3 路 $224\times 224$ RGB 图像（`base_0_rgb`、`left_wrist_0_rgb`、`right_wrist_0_rgb`）分别提取 256 个 Patch Token，映射至 2048 维；缺失视角用 `image_masks` 置零掩蔽。
  - 语言骨干：**Gemma 2B**（`depth=18`, `width=2048`, `mlp_dim=16384`, `num_heads=8`, `num_kv_heads=1` [MQA], `head_dim=256`，词表 `PALIGEMMA_VOCAB_SIZE=257,152`）。处理所有图像 Patch 与语言指令前缀（Prefix）。
- **动作专家（Expert 1，随机初始化，311M 参数）**：
  - 瘦身版 **Gemma 300M**（`depth=18`, `width=1024`, `mlp_dim=4096`, `num_heads=8`, `num_kv_heads=1`, `head_dim=256`）。
  - **为何不同宽度可以共享注意力？** 两个专家的层数（18 层）、注意力头数（8 Q / 1 KV）与单头维度（`head_dim=256`）完全一致！每层各自用独立权重投影出 $(Q, K, V)$ 后沿序列维拼接，执行**一次联合多查询自注意力（Joint MQA）**，再切片回各自的 `attn_vec_einsum` 输出投影与独立 FFN。
- **三块分块因果掩码（Blockwise Causal Attention Mask）**：
  1. **Block 1（Prefix）**：$[I_t^1,\dots,I_t^n, \ell_t]$，内部全双向注意力（`ar_mask=False`），**不能**看后面的状态与动作，保护预训练 VLM 表征免受分布偏移，且在 ODE 采样时**只需前向计算一次并缓存 KV Cache**。
  2. **Block 2（State，仅 $\pi_0$）**：$[q_t]$，通过 `state_proj` 映射为 1 个 1024 维 Token 路由至 Action Expert（`ar_mask=[True]`），可见 Prefix 不可见噪点动作，同样可在 10 步去噪中保持不变。
  3. **Block 3（Noisy Action Chunk）**：$[a_t^\tau, \dots, a_{t+H-1}^\tau]$（默认 $H=50$，$D=32$ 零填充统一维度），内部全双向（`ar_mask=[True, False, ..., False]`），可见全部 Prefix 与 State。

### 2.2 $\pi_{0.5}$ 的架构升级与分层推理体系

![pi0.5 异构数据迁移与开放世界家庭部署](../figures/pi05/fig1_p1.png)
*原图来源：$\pi_{0.5}$ Paper Fig. 1, PDF 第 1 页（$\pi_{0.5}$ 融合多机器人、高层子任务、人类口头指导与 Web 多模态数据，开箱泛化至全新真实家庭）*

![pi0.5 全新真实厨房长程清理演示](../figures/pi05/fig2_p2.png)
*原图来源：$\pi_{0.5}$ Paper Fig. 2, PDF 第 2 页（$\pi_{0.5}$ 在未见厨房执行“关橱柜、放抽屉、擦水渍、收碗进水槽”等分层子任务与底层动作控制）*

对照 `openpi` 源码（`pi0_config.py` 与 `pi0.py`），$\pi_{0.5}$ 在模型结构上相对 $\pi_0$ 做了**两处极为精准的架构升级**，并在训练与推理上实现了**两阶段混合范式**：
1. **本体状态改为离散文本输入（`discrete_state_input=True`）**：不再通过 `state_proj` 喂入 Action Expert 后缀，而是将归一化后的 `state` 按 256-bin 离散化后直接拼接进文本 Prompt（`Task: {text}, State: {s_0 s_1 ...};\nAction: `），序列上限 `max_token_len` 从 48 扩至 200，统一由 PaliGemma 前缀处理。
2. **Flow 时间步改为 adaRMSNorm 注入（`use_adarms=[False, True]`）**：弃用 $\pi_0$ 的 `concat(action, time) -> MLP` 融合方式，改用两层 Swish MLP（`time_mlp_in/out`）生成条件向量 `adarms_cond`，注入到 Action Expert 每一层的 **Adaptive RMSNorm** 中，同时预测 `(scale, shift, gate)` 实现 DiT 风格的门控残差调制，显著增强流匹配的时间步条件表达力。
3. **高层子任务 + 底层动作的分层概率分解**：同一套模型先以自回归文本头采样高层子任务 $\hat{\ell} \sim \pi_\theta(\hat{\ell}\mid o_t, \ell)$（如 `"pick up the plate"`），再以 $\hat{\ell}$ 为条件用 10 步 Flow Matching 采样底层连续动作块 $\mathbf{a}_{t:t+H} \sim \pi_\theta(\mathbf{a}_{t:t+H}\mid o_t, \hat{\ell})$。

### 2.3 OpenPI 三大架构对比数据流（Mermaid）

```mermaid
flowchart TB
    subgraph Inputs["统一多模态观测输入"]
        IMG["多视角 RGB (最多3路 224x224)<br/>SigLIP-SO400M/14"]
        TXT["语言指令 / 子任务 Prompt"]
        ST["本体状态 q_t (32D 零填充)"]
    end

    subgraph Pi0Branch["Pi0 / Pi0.5: MoT + Flow Matching (openpi/models/pi0.py)"]
        direction TB
        PRE["Prefix (Expert 0: Gemma 2B, 2048d)<br/>Pi0: [Images, Prompt]<br/>Pi0.5: [Images, Prompt + 256-bin State文本]"]
        SUF["Suffix (Expert 1: Gemma 300M, 1024d)<br/>Pi0: [state_proj(q_t), MLP(x_t, time)]<br/>Pi0.5: [action_in_proj(x_t)] + time_mlp -> adaRMSNorm"]
        MOT["18层 Joint MQA Self-Attention<br/>(8 Q heads / 1 KV head, head_dim=256)<br/>Blockwise Causal Mask + Prefix KV Cache"]
        VEL["action_out_proj -> 速度场 v_theta (H=50, D=32)"]
        ODE["10步欧拉积分 (t: 1.0 -> 0.0)<br/>x_{t+dt} = x_t + dt * v_t (dt=-0.1)"]
        PRE --> MOT
        SUF --> MOT
        MOT --> VEL --> ODE
    end

    subgraph FastBranch["Pi0-FAST: 频域压缩纯自回归 (openpi/models/pi0_fast.py)"]
        direction TB
        F_IN["[Images, 'Task: ..., State: 256-bin;\n']<br/>(Prefix Bidirectional, ar_mask=0)"]
        F_LLM["PaliGemma 3B 单专家 (Gemma 2B)<br/>Postfix Causal 自回归解码 (KV Cache)"]
        F_TOK["FAST 动作 Token (词表末尾偏移128槽)"]
        F_INV["BPE 反解码 -> 逆量化 -> 逆 DCT (IDCT)<br/>还原连续动作块 (H=32, D=32)"]
        F_IN --> F_LLM --> F_TOK --> F_INV
    end

    IMG --> PRE
    TXT --> PRE
    ST -->|"Pi0: 连续投影 / Pi0.5: 文本离散化"| SUF
    ST -->|"Pi0.5"| PRE
    IMG --> F_IN
    TXT --> F_IN
    ST --> F_IN
```

---

## 3. 核心算法与数学公式

### 3.1 Conditional Flow Matching（论文约定 vs OpenPI 源码实现约定）

> **源码踩坑提示**：$\pi_0$ 原论文使用 $\tau=0$ 为纯噪声、$\tau=1$ 为目标动作；但 `openpi/src/openpi/models/pi0.py` 第 225 行作者专门写了注释说明——代码采用扩散文献更常见的反向约定（$t=1$ 为纯噪声，$t=0$ 为目标动作）。下文同时给出两者映射，避免复现时符号出错！

- **论文符号约定（$\tau \in [0, 1]$，$\tau=0 \to \text{noise}, \tau=1 \to \text{data}$）**：
  - 线性最优传输（Optimal Transport）插值路径与条件速度场：
    $$\mathbf{A}_t^\tau = \tau \mathbf{A}_t + (1 - \tau)\boldsymbol{\epsilon}, \quad \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I}), \qquad u(\mathbf{A}_t^\tau \mid \mathbf{A}_t) = \mathbf{A}_t - \boldsymbol{\epsilon}$$
  - **偏向高噪声的 Beta 时间步采样（Appendix B）**：不同于图像生成使用均匀或 Logit-Normal 采样，机器人条件期望 $\mathbb{E}[\mathbf{A}_t \mid o_t]$ 高度依赖复杂视觉观测，因此加重高噪声区间权重并截断于 $s=0.999$：
    $$p(\tau) = \text{Beta}\!\left(\frac{s - \tau}{s};\; \alpha=1.5,\; \beta=1.0\right), \quad s = 0.999$$

- **OpenPI 真实代码实现（`pi0.py` 中的 `t`，$t=1 \to \text{noise}, t=0 \to \text{data}$）**：
  - 采样 $t \sim \text{Beta}(1.5, 1.0) \cdot 0.999 + 0.001$（等价于 $t = 1 - \tau$，集中在高噪声区 $t \to 1$）：
    $$\mathbf{x}_t = t \boldsymbol{\epsilon} + (1 - t)\mathbf{A}, \qquad \mathbf{u}_t = \boldsymbol{\epsilon} - \mathbf{A}$$
  - 训练损失（逐时间步动作块均方误差）：
    $$\mathcal{L}_{\text{CFM}}(\theta) = \mathbb{E}_{o, \mathbf{A}, \boldsymbol{\epsilon}, t}\left[\left\| v_\theta(\mathbf{x}_t, o, t) - (\boldsymbol{\epsilon} - \mathbf{A}) \right\|_2^2\right]$$
  - 推理 10 步欧拉积分（$\Delta t = -1/N = -0.1$，从 $\mathbf{x}_1 = \boldsymbol{\epsilon}$ 积分至 $\mathbf{x}_0$）：
    $$\mathbf{x}_{t + \Delta t} = \mathbf{x}_t + \Delta t \cdot v_\theta(\mathbf{x}_t, o, t), \qquad t = 1.0, 0.9, \dots, 0.1$$

### 3.2 FAST 频域动作分词算法（DCT + Quantization + BPE）

给定归一化至 $[-1, 1]$（1%–99% 分位数）的动作块 $\mathbf{A} \in \mathbb{R}^{H \times D}$：
1. **逐维一维离散余弦变换（Type-II DCT）**：对每个自由度 $d \in \{1,\dots,D\}$ 的时间序列 $a_{0:H-1}^{(d)}$ 变换到频域，能量集中于低频系数，高频系数接近 0：
   $$C_k^{(d)} = \sum_{n=0}^{H-1} a_n^{(d)} \cos\!\left[\frac{\pi}{H}\left(n + \frac{1}{2}\right)k\right], \quad k = 0, \dots, H-1$$
2. **缩放与取整量化**：乘以缩放因子 $\gamma$ 并四舍五入得到稀疏整数频谱矩阵 $\tilde{C}_k^{(d)} = \text{round}(\gamma \cdot C_k^{(d)})$，大量高频项直接归零。
3. **低频优先展平 + BPE 无损压缩**：按列优先（所有维度的最低频分量排在最前）展平为一维整数流，应用 **Byte-Pair Encoding（BPE）** 合并零游程与跨维度高频模式，将原本 $H \times D$（如 $50 \times 14 = 700$）个高度冗余 Token 压缩 **2×–15×** 至约 30–60 个高信息密度离散 Token，并映射到 PaliGemma 词表尾部（`vocab_size - 1 - 128 - token`）。解码时严格执行逆序：$\text{BPE}^{-1} \to \text{反量化} \to \text{IDCT}$。

### 3.3 $\pi_{0.5}$ 分层推理与两阶段混合目标（Equation 1）

$\pi_{0.5}$ 将联合策略分解为高层子任务预测与底层动作生成：
$$\pi_\theta(\mathbf{a}_{t:t+H}, \hat{\ell} \mid o_t, \ell) = \pi_\theta(\mathbf{a}_{t:t+H} \mid o_t, \hat{\ell}) \cdot \pi_\theta(\hat{\ell} \mid o_t, \ell)$$
统一优化离散交叉熵与连续流匹配联合损失（论文 Eq. 1）：
$$\mathcal{L}_{\pi_{0.5}}(\theta) = \mathbb{E}_{\mathcal{D}, \tau, \boldsymbol{\omega}}\left[ H\!\left(\mathbf{x}_{1:M},\; f_\theta^\ell(o_t, \ell)\right) + \alpha \left\| \boldsymbol{\omega} - \mathbf{a}_{t:t+H} - f_\theta^a(\mathbf{a}_{t:t+H}^{\tau,\boldsymbol{\omega}}, o_t, \ell) \right\|_2^2 \right]$$
- **Stage 1 预训练（280k steps，$\alpha=0$）**：纯自回归 Next-Token Prediction，联合训练 Web VQA/检测框（WD）、高层子任务（HL）以及用 FAST 离散化的全部跨本体动作数据（MM+ME+CE）。
- **Stage 2 后训练（80k steps，$\alpha=10.0$）**：接入随机初始化的 300M Action Expert（带 adaRMSNorm），通过注意力掩码隔离 FAST 动作 Token 与连续 Flow 动作 Token，同时用 Knowledge Insulation 策略保护 VLM 语义表征不被随机动作梯度破坏，加入人类口头指导数据（VI）专精家庭移动操作。

### 3.4 $\pi_{0.5}$ 的 adaRMSNorm 调制公式（见 `gemma.py`）

不同于常规 RMSNorm 仅乘以可学习缩放参数 $(1 + s)$，Action Expert 中每个 Block 的 Pre-Attention 和 Pre-FFN 归一化均由时间步条件 $\mathbf{c} = \text{Swish}(W_2 \text{Swish}(W_1 \phi(t)))$ 驱动：
$$(\mathbf{s}, \mathbf{b}, \mathbf{g}) = \text{split}\big(W_{\text{mod}} \mathbf{c},\; 3\big), \qquad \text{adaRMSNorm}(\mathbf{x}, \mathbf{c}) = \frac{\mathbf{x}}{\sqrt{\text{mean}(\mathbf{x}^2) + 10^{-6}}} \odot (1 + \mathbf{s}) + \mathbf{b}$$
随后残差连接乘以门控 $\mathbf{g}$（`W_mod` 零初始化，保障初期恒等性）：$\mathbf{x} \leftarrow \mathbf{x} + \mathbf{g} \odot \text{SubLayer}(\cdot)$。

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构

```text
open_repos/VLA/openpi/
├── src/openpi/
│   ├── models/                           # JAX / Flax NNX 核心模型实现
│   │   ├── pi0.py                        # Pi0 / Pi0.5 统一模型类 (embed_prefix/suffix, compute_loss, sample_actions)
│   │   ├── pi0_config.py                 # Pi0Config (pi05=False/True, discrete_state_input, action_horizon=50)
│   │   ├── pi0_fast.py                   # Pi0FASTConfig + Pi0FAST 自回归解码模型 (left_to_right_align, while_loop)
│   │   ├── gemma.py                      # MoT 多专家 Gemma (gemma_2b + gemma_300m, RMSNorm/adaRMS, Joint Attention)
│   │   ├── gemma_fast.py                 # 单专家 PaliGemma 解码器 (供 Pi0FAST 使用)
│   │   ├── siglip.py                     # SigLIP-SO400M/14 视觉编码器
│   │   ├── tokenizer.py                  # PaligemmaTokenizer (Pi0/Pi0.5) + FASTTokenizer + Binning/FSQ Baselines
│   │   └── lora.py                       # 面向 Einsum/FFN 的原生 LoRA 支持 (gemma_2b_lora r=16, gemma_300m_lora r=32)
│   ├── models_pytorch/                   # 2025-09 新增完整 PyTorch 移植版
│   │   ├── pi0_pytorch.py                # PI0Pytorch (支持 torch.compile max-autotune & gradient_checkpointing)
│   │   └── gemma_pytorch.py              # PaliGemmaWithExpertModel (配合 transformers_replace 补丁)
│   ├── policies/                         # 平台输入输出适配器 (aloha_policy.py / droid_policy.py / libero_policy.py)
│   ├── serving/websocket_policy_server.py# 远程 WebSocket 实时推理服务端
│   └── training/config.py                # 预置训练配置 (pi0_libero / pi05_libero / pi05_droid / pi0_fast_droid 等)
├── scripts/
│   ├── train.py / train_pytorch.py       # JAX (FSDP) 与 PyTorch 训练入口
│   ├── compute_norm_stats.py             # 计算数据集分位数/均值方差统计量
│   └── serve_policy.py                   # 一键拉起远程策略推理服务
└── examples/convert_jax_model_to_pytorch.py  # JAX -> PyTorch 权重转换脚本
```

### 4.2 核心前向、训练与推理代码链路追踪

1. **分块因果注意力掩码构造（`src/openpi/models/pi0.py:make_attn_mask`）**：
   采用极优雅的 `cumsum(mask_ar)` 技巧：若某位置 `mask_ar=False`，则与前一个 Token 拥有相同前缀和，彼此双向可见；若 `mask_ar=True`，前缀和加 1，之前块不可看该块，该块可看所有之前块。
   - Prefix：`[False] * (image_tokens + prompt_tokens)` → 图文全双向。
   - Suffix（$\pi_0$）：State 为 `[True]`，Action Chunk 为 `[True] + [False] * (H-1)` → State 不可见 Action，Action 内部全双向且可见 Prefix+State。
   - Suffix（$\pi_{0.5}$）：无连续 State，仅 Action Chunk `[True] + [False] * (H-1)`。
2. **MoT 双专家共享注意力前向（`src/openpi/models/gemma.py:Block` & `Attention`）**：
   - `Module.setup()` 使用 `nn.scan` 堆叠 18 层带重计算（`nn.remat`）的 `Block`，要求 `all(c.depth == configs[0].depth)`。
   - 在 `Attention.__call__(xs, positions, attn_mask, kv_cache)` 中，遍历两个专家输入 `[prefix_tokens, suffix_tokens]`（当某专家为 `None` 时自动跳过，这正是推理期仅跑 Suffix + 复用 Prefix KV Cache 的机制！），各自映射为 `(q, k, v)` 后沿序列维拼接，应用 RoPE，若传入 `kv_cache` 则拼接历史 `cache_k, cache_v`，统一执行 MQA `einsum("BTKGH,BSKH->BKGTS", q, k)`，最后切分回各自专家的 `attn_vec_einsum` 与独立 `FeedForward`。
3. **训练损失与 10 步 KV-Cache 加速推理（`src/openpi/models/pi0.py`）**：
   - `compute_loss()`：一次前向拼接 `[prefix_tokens, suffix_tokens]`，通过 `self.PaliGemma.llm([prefix_tokens, suffix_tokens], ..., adarms_cond=[None, adarms_cond])` 得到 `suffix_out[:, -self.action_horizon:]`，经 `action_out_proj` 预测速度场 `v_t` 并返回 `jnp.mean(jnp.square(v_t - u_t), axis=-1)`。
   - `sample_actions(num_steps=10)`：
     - **Step 0（Prefix Prefill）**：调用 `self.PaliGemma.llm([prefix_tokens, None], ...)` 仅跑一次 VLM 骨干并缓存 `kv_cache`；
     - **Step 1–10（Suffix ODE Loop）**：在 `jax.lax.while_loop` 中仅输入 `[None, suffix_tokens]` 与 `kv_cache`，每步拼接 `[prefix_attn_mask, suffix_attn_mask]`，以 311M 小专家极速执行 10 次欧拉步 `x_t + dt * v_t`。
4. **$\pi_0$-FAST 编码与解码链路（`pi0_fast.py` & `tokenizer.py`）**：
   - `FASTTokenizer.tokenize()` 将 `state` 离散为 256-bin 字符串拼入前缀，将 `actions` 经 HuggingFace `physical-intelligence/fast` 编码为紧凑 Token，通过 `_act_tokens_to_paligemma_tokens()` 映射为 `vocab_size - 1 - 128 - tokens`，包裹 `"Action: "` 与 `"|"`（带 EOS）。
   - `Pi0FAST.sample_actions()` 先通过 `left_to_right_align` 将不等长变长前缀右对齐以配合静态形状 KV Cache，再用 `jax.lax.while_loop` 逐 Token 自回归采样直至全 batch 生成 `PALIGEMMA_EOS_TOKEN = 1`。
   - `FASTTokenizer.extract_actions()` 切分 `"Action: "` 与 `"|"` 之间的 Token，逆映射后调用 `_fast_tokenizer.decode(..., time_horizon, action_dim)` 经 IDCT 还原连续动作块。
5. **工程部署细节（`README.md` & `pi0_pytorch.py`）**：
   - 开源 `openpi` 显存门槛明确：推理 **>8 GB**（RTX 4090 即可），LoRA 微调 **>22.5 GB**（单卡 4090），全参微调 **>70 GB**（A100/H100）。
   - PyTorch 版 `PI0Pytorch` 需将 `src/openpi/models_pytorch/transformers_replace/` 覆盖到 `transformers==4.53.2` 以支持 adaRMSNorm 与双专家注意力，默认开启 `torch.compile(..., mode="max-autotune")`。

---

## 5. 实验结果与关键消融

### 5.1 $\pi_0$ 开箱评测、微调与跨构型扩展

1. **开箱零微调（Out-of-Box，Fig. 7，5 项高难度任务）**：
   - 任务涵盖 `Shirt Folding (Bi-ARX, 50Hz)`、`Bussing Easy/Hard (UR5e)`、`Grocery Bagging (UR5e, 20Hz)`、`Toast out of Toaster (Bi-Trossen, 50Hz)`。
   - 训练 700k 步的 $\pi_0$ 在所有 5 项任务上断层领先 OpenVLA 与 Octo；即使对齐更新步数（160k 步 $\pi_0$-parity）仍全面超越所有基线；对比无 VLM 预训练的 470M $\pi_0$-small，在语言指令跟随（Fig. 9）中 $\pi_0$ 配合人类/高层 VLM 指导提升显著，而 $\pi_0$-small 几乎无法从高层语言指导获益。
2. **新任务数据效率（Fig. 11，1h / 5h / 10h 微调）**：
   - 在 5 项新任务（`Stack Bowls`, `Towel Folding`, `Tupperware in Microwave`, `Paper Towel Replacement`, `Items in Drawer`）上，预训练 $\pi_0$ 相比从头训练 $\pi_0$（scratch）、Diffusion Policy、ACT、Octo、OpenVLA 显著更高效，与预训练分布越接近，预训练收益高达 **2×**。
3. **跨标准基准（第三方实测口径）**：
   - 在 OpenVLA-OFT 论文公平评测的 LIBERO 四套件上：微调 $\pi_0$ 达 **94.2%**（Spatial 96.8% / Object 98.8% / Goal 95.8% / Long 85.2%），$\pi_0$-FAST 达 **85.5%**（Long 60.2%）；在 A100 ALOHA 推理基准上，JAX 版 $\pi_0$ 仅需 **86 ms** 即可输出 25 步双臂动作块，有效吞吐高达 **291.6 Hz**。

### 5.2 $\pi_0$-FAST 压缩率、收敛加速与零样本 DROID 泛化

- **压缩比与免坍塌（Fig. 6 & Fig. 8）**：FAST+ 通用分词器在跨本体数据上实现 **2×–15×** Token 压缩；在 50Hz T-Shirt Folding 上，朴素 256-bin 离散化完全失败（趋近 0%），而 FAST 与 FAST+ 使自回归模型成功率跃升至与扩散策略持平；在 OpenVLA 主干上直接替换 FAST+ 分词器也能立刻解锁 50Hz T-Shirt Folding。
- **5× 训练加速（Fig. 1 & Fig. 11）**：在 10k 小时全量跨本体混合数据上，$\pi_0$-FAST 在全部 5 项基准任务（含最高难度的 Laundry Folding）均追平流匹配版 $\pi_0$，同时**所需训练 GPU 小时数减少 5×**。
- **首个 DROID 跨校园零样本通用策略（Fig. 7）**：纯 DROID 训练的 $\pi_0$-FAST-DROID 无需微调，在 UC Berkeley、Stanford、U. Washington 三个全新校园桌面场景下直接通过自然语言提示完成抓取、擦拭、开关抽屉等操作。
- **核心权衡**：$\pi_0$-FAST 训练快但推理仍需逐 Token 自回归解码（几十到上百步），延迟高于 10 步并行去噪的 $\pi_0$。

### 5.3 $\pi_{0.5}$ 开放世界真实家庭评测与核心消融（Figs. 7–13）

1. **全新真实家庭零样本部署（Fig. 7，3 户全新真实厨房 + 3 户全新真实卧室）**：
   - 在从未见过的真实家庭中执行 `items in drawer`、`laundry basket`、`dishes in sink` 等 10–15 分钟长程操作，真机任务进度与实验室模拟家庭（Mock Homes）高度一致，成功跨越“实验室→真实家庭”泛化鸿沟。
2. **环境数量 Scaling Law（Fig. 8）**：
   - 随着训练家庭地点数增至 **104 个地点**，在未见家庭的平均任务进度持续攀升，最终**追平直接包含测试家庭数据的 Oracle 基线**；而去掉异构共训练（仅用移动操作数据训练）即使包含测试家庭数据，泛化仍大幅落后。
3. **数据配方消融（Fig. 10 & Fig. 11）**：
   - 去除多场景静态数据（ME）或实验室跨本体数据（CE）均导致家庭任务进度与语言跟随性能显著下跌；
   - 去除互联网多模态数据（no WD）对分布内物体影响较小，但会导致**未见类别 OOD 物体的语言跟随率与高层子任务规划能力断崖下降**。
4. **架构与分层推理消融（Fig. 12 & Fig. 13）**：
   - 完整 $\pi_{0.5}$ 在模拟家庭中大幅击败原版 $\pi_0$（即使 $\pi_0$ 延长训练至 300k 步）与仅用动作数据混合训练的 $\pi_0$-FAST+Flow；
   - **分层推理（Fig. 13）**：完整 $\pi_{0.5}$（显式高层子任务 + 底层动作）表现最优，甚至略超“人类专家作为高层指令 Oracle”的 `human HL` 基线；去除口头指导数据（no VI，仅占高层数据 11%）或去除 Web 数据（no WD）均导致明显下滑；用零样本 GPT-4 替代内部高层策略同样显著逊色；有趣的是，即便测试时不显式生成高层子任务（`implicit HL`），只要训练期共训练了子任务数据，底层策略也能隐式获益并位居第二。

---

## 6. 同类 VLA 横向对比表

| 维度 | **$\pi_0$ (3.3B)** | **$\pi_0$-FAST (3.0B)** | **$\pi_{0.5}$ (3.3B)** | **OpenVLA-OFT+ (7.5B)** | **Isaac GR00T N1 (2.2B)** | **SmolVLA (450M)** | **LingBot-VLA (4B)** |
|---|---|---|---|---|---|---|---|
| **VLM 底座** | PaliGemma 3B (SigLIP+Gemma2B) | PaliGemma 3B | PaliGemma 3B | Prismatic (SigLIP+DINOv2+Llama2 7B) | Eagle-2 (1.3B) | SmolVLM-2 (剪半层) | Qwen2.5-VL (3B) |
| **动作解码机制** | MoT 300M + 10 步 Flow Matching | DCT+BPE 频域自回归 | 两阶段：FAST 预训练 + MoT adaRMS Flow | 双向并行解码 + L1 回归 MLP | 双系统：VLM + 独立 DiT Flow | 100M 轻量专家 + Flow | Qwen2.5-VL MoT Flow + 深度蒸馏 |
| **本体状态融合** | Action Expert 连续投影 | 256-bin 离散文本前缀 | **256-bin 离散文本前缀** | 2 层 MLP 投影为 1 Token | 跨本体专属 State Encoder | 连续投影 Token | 连续投影 + 空间对齐 |
| **高层推理/CoT** | 无（需外接高层 VLM） | 无 | **单模型内置子任务 CoT** | 无 | 隐式 System 2 视觉语义 | 无 | 无（侧重几何深度先验） |
| **动作分块 ($H$)** | $H=50$ (最高 50Hz) | 1 秒动作块 ($H=32/50$) | $H=50$ | $K=8 / 25$ | $K=16$ | $K=50$ | $H=50$ |
| **推理延迟/频率** | **~86 ms / 291.6 Hz** (A100, JAX) | 较慢（串行 AR 解码） | ~86 ms 底层 + 间歇高层推理 | 112–321 ms / 71–78 Hz (PyTorch) | ~63 ms (L40) | 消费级 GPU/CPU 异步 | 实时 chunk 推理 |
| **开源成熟度** | 极高（JAX + PyTorch + 多平台权重） | 极高（含 FAST+ HF 插件） | 高（开源 Flow 权重，未开源全量 HL/WD 预训练数据） | 极高（LoRA 微调即用） | 高（N1→N1.7 活跃迭代） | 极高（LeRobot 原生生态） | 高（含 20k 小时预训练权重与训练框架） |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **开源仓库与论文完整能力的边界**：正如 `openpi/README.md` 明确提示，开源 `openpi` 目前对 $\pi_{0.5}$ **仅开放了底层 Flow Matching 动作头的训练与推理代码**，论文中完整的双阶段异构 Web+VQA+检测+子任务共训练管线与高层子任务推理闭环尚未完全开源（且 10k+ 小时自研真机数据闭源）。
2. **固定 32 维零填充动作空间的跨构型局限**：OpenPI 通过将各机器人状态与动作零填充至统一 32 维实现跨本体训练，但在面向全新构型（如灵巧手、双足人形）时，仍依赖人工设计 `Inputs/Outputs` 维度映射与 `compute_norm_stats.py` 统计重算，缺乏显式物理语义槽位对齐。
3. **$\pi_0$-FAST 推理延迟与 $\pi_0$ 训练算力的跷跷板**：FAST 解决了自回归训练速度但牺牲了实时解码速度；$\pi_{0.5}$ 虽然通过“先 FAST 预训练、后 Flow 后训练”兼得二者，但工程实现与两阶段调参复杂度大幅提升。
4. **PyTorch 版的 `transformers` 补丁耦合**：`PI0Pytorch` 依赖 `transformers==4.53.2` 加手动覆盖 `transformers_replace/` 补丁实现双专家与 adaRMSNorm，环境升级需谨慎对齐。

### 7.2 实践启示
- **MoT + KV Cache 是当前高性价比实时 VLA 的黄金模板**：用共享 Self-Attention + 独立 FFN 的小动作专家（300M）承担 10 步 ODE 去噪，同时缓存 2B VLM 前缀的 KV Cache，让 3.3B 模型在 A100 上达到 86 ms 延迟、近 300 Hz 有效吞吐，已被 SmolVLA、LingBot-VLA 等后续开源模型广泛复用。
- **Flow Matching 时间步采样不能照搬图像生成**：机器人观测强约束条件期望，必须采用偏向高噪声区的 `Beta(1.5, 1.0)` 截断采样，且务必注意论文（$0 \to 1$）与代码（$1 \to 0$）的符号方向一致性。
- **用多源共训练换取开放世界泛化**：即使测试时不做显式高层子任务生成，训练期混入高层子任务标注（HL）、少量人类口头纠偏（VI）与互联网检测/VQA 数据（WD）也能极大提升底层策略对未见物体与新房间的泛化力。

### 7.3 完整参考文献
1. Black, K., Brown, N., Driess, D., Esmail, A., Equi, M., Finn, C., Fusai, N., Groom, L., Hausman, K., Ichter, B., Jakubczak, S., Jones, T., Ke, L., Levine, S., Li-Bell, A., Mothukuri, M., Nair, S., Pertsch, K., Shi, L. X., Tanner, J., Vuong, Q., Walling, A., Wang, H., & Zhilinsky, U. (2024). *$\pi_0$: A Vision-Language-Action Flow Model for General Robot Control*. arXiv:2410.24164.
2. Pertsch, K., Stachowicz, K., Ichter, B., Driess, D., Nair, S., Vuong, Q., Mees, O., Finn, C., & Levine, S. (2025). *FAST: Efficient Action Tokenization for Vision-Language-Action Models*. arXiv:2501.09747 (RSS 2025).
3. Black, K., Brown, N., Darpinian, J., Dhabalia, K., Driess, D., Esmail, A., Equi, M., Finn, C., Fusai, N., Galliker, M. Y., Ghosh, D., Groom, L., Hausman, K., Ichter, B., Jakubczak, S., Jones, T., Ke, L., LeBlanc, D., Levine, S., Li-Bell, A., Mothukuri, M., Nair, S., Pertsch, K., Ren, A. Z., Shi, L. X., Smith, L., Springenberg, J. T., Stachowicz, K., Tanner, J., Vuong, Q., Walke, H., Walling, A., Wang, H., Yu, L., & Zhilinsky, U. (2025). *$\pi_{0.5}$: a Vision-Language-Action Model with Open-World Generalization*. arXiv:2504.16054.
4. Driess, D., Springenberg, J. T., Ichter, B., Yu, L., Li-Bell, A., Pertsch, K., Ren, A. Z., Walke, H., Vuong, Q., Shi, L. X., & Levine, S. (2025). *Knowledge Insulating Vision-Language-Action Models: Train Fast, Run Fast, Generalize Better*. Physical Intelligence Technical Report.
5. Beyer, L., Steiner, A., Pinto, A. S., Kolesnikov, A., Wang, X., Salz, D., Neumann, M., Alabdulmohsin, I., Tschannen, M., Bugliarello, E., et al. (2024). *PaliGemma: A versatile 3B VLM for transfer*. arXiv:2407.07726.
6. Lipman, Y., Chen, R. T. Q., Ben-Hamu, H., Nickel, M., & Le, M. (2023). *Flow Matching for Generative Modeling*. ICLR 2023.

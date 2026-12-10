# Fast-WAM 深度技术解析：世界动作模型推理期真的需要“想象未来”吗？

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *Fast-WAM: Do World Action Models Need Test-time Future Imagination?*（arXiv:2603.16666，2026-03-17 / v2 2026-03-23） |
| **开源仓库** | [`yuantianyuan01/FastWAM`](https://github.com/yuantianyuan01/FastWAM)（本地：`open_repos/WAM/FastWAM`） |
| **社区热度（2026-12）** | **1,691 Stars** / 212 Forks（开源 WAM 综合热度排名第 4） |
| **研发机构** | 清华大学交叉信息研究院（IIIS / MarsLab）& Galaxea AI（Tianyuan Yuan, Zibin Dong, Yicheng Liu, Hang Zhao） |
| **模型底座与规模** | **Wan2.2-TI2V-5B**（Video Expert, 5B）+ 轻量 **ActionDiT**（$d_a = 1024$，1B），通过 **MoT（Mixture-of-Transformers）** 共享多头注意力组成 **6B 总参数** |
| **范式定位** | **“训练期视频共训 + 推理期跳过视频生成”的解耦高效 WAM** —— 首次在同一代码框架下通过受控对照（Fast-WAM / Joint / IDM / w.o. co-train）剥离“训练期视频表征收益”与“推理期未来想象收益” |
| **核心贡献** | 1. 提出并验证 WAM 领域核心科学问题：WAM 相对 VLA 的优势**主要来自训练期视频预测目标对世界表征的塑形**，而非推理期显式生成未来视频；<br>2. 设计 **结构化单向隔离掩码（Structured Attention Mask）**，使动作分支在训练期仅关注干净首帧 $f_0$ 而不泄漏未来帧 $f_{1:h}$，从而在推理期**零分布偏移地完全移除未来视频分支**；<br>3. 视频主干在推理时仅做**单次前向（Single Forward Pass）**并缓存首帧 KV，随后 1B 动作专家迭代 10 步去噪，单卡 RTX 5090D 上实现 **190 ms** 实时延迟（较想象-再执行类 WAM 提速 **4×+**）；<br>4. **无需任何具身预训练（No Embodied Pretraining）**，直接从 Wan2.2-5B 训练即可在 RoboTwin 2.0 达 **91.8%**、LIBERO 达 **97.6%**，逼近经历数万小时具身预训练的 LingBot-VA（92.2% / 98.5%）。 |

---

## 1. 问题动机与范式定位

### 1.1 一个被长期默认、却从未被严谨剥离的假设

自 UniPi、UWM、LingBot-VA、DreamZero 等工作兴起以来，大多数 WAM 默认采用 **Imagine-then-Execute（先想象再执行）** 范式：推理时先用视频扩散模型迭代去噪未来视频帧（或与动作联合去噪），再输出动作块。但这带来了沉重的推理延迟（单卡通常 580 ms – 数秒）。

Fast-WAM 尖锐地指出，既有系统把两个截然不同的收益来源混为一谈：
1. **因素一（训练期视频共训，Training-time Video Co-training）**：在训练阶段施加未来视频预测损失 $\mathcal{L}_{\text{vid}}$，迫使视频 DiT 主干学习物理动力学、接触规律与任务时序结构，从而产生高质量的世界表征；
2. **因素二（推理期显式想象，Test-time Future Imagination）**：在测试阶段真实采样/去噪未来视觉观测 $v_{1:T}$，并将动作条件化在想象出的未来画面上。

如果收益主要来自因素一，那么推理期花费 70%–85% 算力去噪未来视频 token 就是一种巨大的冗余开销。

### 1.2 范式定位：三种 WAM 范式的受控对照

Fast-WAM 将现有 WAM 归纳为两类“推理期想象”范式，并提出第三类“训练期监督、推理期直出”范式：

- **范式 A（Joint 联合去噪，如 DreamZero / UWM / Motus）**：未来视频与动作 token 在共享注意力下同步联合去噪；推理必须携带全部未来视频隐帧反复前向。
- **范式 B（Causal / Video-then-Action，如 LingBot-VA / Vidar / UniPi）**：先去噪未来视频，再以隐式/显式 IDM 基于预测视频去噪动作；推理需串联两次去噪循环，延迟最高（受控实验达 **810 ms**）。
- **范式 C（Fast-WAM，训练期预测 vs 推理期直出）**：训练期保留完整的视频流匹配共训以雕琢 5B 视频 DiT 表征，但**通过注意力掩码切断动作到未来帧的信息通路**；推理期直接丢弃未来视频分支，将 5B 视频 DiT 退化为**单次前向（Single-Pass）世界编码器 + 首帧 KV Cache**，仅由 1B 动作专家迭代去噪（**190 ms**）。

---

## 2. 整体架构拆解

### 2.1 论文原图：三种 WAM 范式与 Fast-WAM 结构化掩码

![Fast-WAM Three WAM Paradigms](../figures/fastwam/fig1_p2.png)
> *原图来源：Paper Fig. 1, PDF 第 2 页 —— 三种代表性 WAM 范式对比：（A）视频与动作联合去噪；（B）先生成未来视频再经 IDM 解码动作；（C）Fast-WAM：训练期视频共训，推理期仅用单次前向编码当前帧并缓存 KV，直接去噪动作。*

![Fast-WAM Architecture and Attention Mask](../figures/fastwam/fig2_p5.png)
> *原图来源：Paper Fig. 2, PDF 第 5 页 —— Fast-WAM MoT 双专家架构与解耦训练/推理的结构化注意力掩码：训练时干净首帧 $f_0$ 仅自关注、未来帧 $f_{1:h}$ 可看 $f_0$ 与自身、动作 $a_{1:h}$ 仅看 $f_0$ 与自身（严禁看未来帧 $f_{1:h}$），确保推理期移除 $f_{1:h}$ 后计算图完全等价。*

### 2.2 训练态 vs 推理态计算图切换（Mermaid）

```mermaid
flowchart TB
    subgraph Inputs["输入处理"]
        Img["多视角图像拼接为单帧<br/>(T=9 帧训练 / 仅首帧 f_0 推理)"]
        Lang["语言指令 l -> 冻结 T5 编码器"]
        Prop["本体状态 proprio -> nn.Linear 拼入 Context"]
    end

    subgraph TrainPath["训练期：全量 MoT 联合流匹配 (Video Co-training)"]
        direction TB
        VAE_T["Wan2.2 Causal VAE<br/>编码 9 帧 -> [f_0(clean), f_1..f_h(noisy)]"]
        VDiT_T["Video Expert (Wan2.2-5B, 30L)<br/>f_0 仅看 f_0; f_{1:h} 看 f_0 + f_{1:h}"]
        ADiT_T["Action Expert (ActionDiT-1B, 30L, d=1024)<br/>a_{1:h} 仅看 f_0 + a_{1:h} (严禁看 f_{1:h})"]
        Loss_T["总损失 L = λ_act · L_FM(a) + λ_vid · L_FM(z_{1:T})"]
    end

    subgraph InferPath["推理期：单次前向世界编码 + 动作专家去噪 (190 ms)"]
        direction TB
        VAE_I["Wan2.2 VAE (CUDAGraph 编译)<br/>仅编码当前帧 f_0 (t_v = 0)"]
        VDiT_I["Video Expert 单次前向 (1 step)<br/>抽取 30 层首帧 video_cache_k / video_cache_v"]
        ADiT_I["Action Expert 10 步 Flow Matching 去噪<br/>每步读取缓存的首帧 KV (0 次未来视频计算)"]
        Out["输出动作块 a_{1:32}"]
    end

    Img --> VAE_T --> VDiT_T
    VDiT_T <-->|"MoT 共享 Self-Attn<br/>(结构化掩码隔离未来帧)"| ADiT_T
    Lang --> VDiT_T & ADiT_T
    Prop --> VDiT_T & ADiT_T
    VDiT_T --> Loss_T
    ADiT_T --> Loss_T

    Img --> VAE_I --> VDiT_I -->|"缓存 30 层 K/V"| ADiT_I --> Out
```

### 2.3 MoT 双专家的非对称协同设计

- **同深度、同注意力头数、异隐藏宽度**：`Video Expert`（Wan2.2-5B，30 层，24 Heads × 128 Head Dim = 3072 维）与 `Action Expert`（`ActionDiT`，30 层，$d_a = 1024$ 维约 1B 参数）在 `MoT.__init__()` 中强制校验 `num_layers`、`num_heads` 与 `attn_head_dim` 一致，以便将两路 Q/K/V 直接沿序列维拼接送入统一 FlashAttention。
- **跨模态条件与本体注入**：语言指令经冻结 T5 编码后通过 Cross-Attention 注入双专家；本体状态 `proprio`（若启用）通过线性投影 `proprio_encoder` 映射至 `text_dim` 并直接拼接到 Cross-Attention 的 `context` 序列末尾（`_append_proprio_to_context`）。
- **干净首帧无泄漏设计**：当 `video_attention_mask_mode="first_frame_causal"` 时，不仅动作 token 看不到未来帧 $f_{1:h}$，**干净首帧 $f_0$ 自身也不能 attend 到未来帧 $f_{1:h}$ 或动作 $a_{1:h}$**！这一细节至关重要：如果 $f_0$ 在训练中能看到 $f_{1:h}$，那么它经过 30 层后的表征就会携带未来泄露信息，推理期丢掉 $f_{1:h}$ 时就会出现严重分布偏移。正因双向阻断，代码在 `infer_joint()` 中甚至内置了 `torch.allclose(action_out, action_only_out)` 的数值等价断言！

---

## 3. 核心算法与数学公式

### 3.1 概率解耦：从“显式边缘化未来视频”转向“隐式世界表征条件化”

传统 Imagine-then-Execute WAM 通过对显式生成的未来视频 $v_{1:T}$ 边缘化来诱导策略（Paper Eq. 2）：

$$p(a_{1:H} \mid o, l) = \int p(v_{1:T} \mid o, l)\, p(a_{1:H} \mid o, l, v_{1:T})\, \mathrm{d}v_{1:T}$$

Fast-WAM 将训练与推理显式解耦（Paper Eq. 3–4）：
- **训练期**保留联合监督 $p_\theta(v_{1:T} \mid o, l)$ 与 $p_\theta(a_{1:H} \mid z(o, l))$，利用视频预测梯度更新共享编码路径；
- **推理期**直接以单次前向抽取的隐式世界表征 $z(o, l)$（即 30 层 Video DiT 对干净首帧 $f_0$ 计算出的逐层 K/V 状态）参数化动作分布：

$$p_\theta(a_{1:H} \mid o, l) = p_\theta\bigl(a_{1:H} \mid z(o, l)\bigr)$$

### 3.2 结构化注意力掩码矩阵

记输入序列为 $[f_0,\; f_{1:T},\; a_{1:H}]$，则 Fast-WAM 与两个受控对照变体的注意力掩码 $M \in \{0,1\}^{S \times S}$ 对比如下：

| 变体 | $f_0 \to$ 可见范围 | $f_{1:T} \to$ 可见范围 | $a_{1:H} \to$ 可见范围 | 推理期是否生成 $f_{1:T}$ |
|---|---|---|---|---|
| **Fast-WAM (Ours)** | $\{f_0\}$ | $\{f_0, f_{1:T}\}$ | **$\{f_0, a_{1:H}\}$** | **否（仅 1 次 $f_0$ 前向 + 10 步动作去噪）** |
| **Fast-WAM-Joint** | $\{f_0\}$ | $\{f_0, f_{1:T}\}$ | $\{f_0, f_{1:T}, a_{1:H}\}$ | 是（视频与动作 10 步联合去噪） |
| **Fast-WAM-IDM** | $\{f_0\}$ | $\{f_0, f_{1:T}^{\text{noisy}}\}$（另含加噪条件分支 $f_{1:T}^{\text{cond}}$） | $\{f_0, f_{1:T}^{\text{cond}}, a_{1:H}\}$ | 是（先 10 步视频去噪，再 10 步动作去噪） |
| **Fast-WAM w.o. co-train** | $\{f_0\}$ | （无未来帧） | $\{f_0, a_{1:H}\}$ | 否（无视频预测目标） |

### 3.3 联合流匹配损失函数（Paper Eq. 5–9）

对目标变量 $y \in \{a_{1:H},\, z_{1:T}\}$、高斯噪声 $\epsilon \sim \mathcal{N}(0, I)$ 及从 logit-normal 分布采样的连续流时间 $t \in (0, 1)$，构造线性插值 $y_t = (1-t)y + t\epsilon$（首帧 $z_0$ 始终替换为干净隐帧且不计入视频损失），目标速度为 $\epsilon - y$：

$$\mathcal{L}_{\text{FM}}(y) = \mathbb{E}_{y, \epsilon, t}\Bigl[\, w(t)\,\bigl\| f_\theta(y_t, t, o, l) - (\epsilon - y) \bigr\|_2^2 \,\Bigr]$$

$$\mathcal{L}_{\text{total}} = \lambda_{\text{act}}\,\mathcal{L}_{\text{FM}}(a_{1:H}) + \lambda_{\text{vid}}\,\mathcal{L}_{\text{FM}}(z_{1:T})$$

其中代码默认 $\lambda_{\text{act}} = 1.0, \lambda_{\text{vid}} = 1.0$，并针对变长轨迹提供 `image_is_pad`（按 VAE 时间下采样倍率 4 聚合并剔除 padding 帧）与 `action_is_pad` 掩码归约，确保轨迹末尾填充不污染梯度。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/FastWAM/`）

```text
open_repos/WAM/FastWAM/
├── configs/
│   ├── model/
│   │   ├── fastwam.yaml              # Fast-WAM 默认配置
│   │   ├── fastwam_joint.yaml        # 变体 A: Joint 联合去噪配置
│   │   ├── fastwam_idm.yaml          # 变体 B: IDM 先视频后动作配置
│   │   └── fastwam_optional_idm.yaml # 可选 IDM 兼容变体
│   └── task/                         # libero_* / robotwin_* 任务配置 (uncond/joint/idm)
├── scripts/
│   ├── train.py / train_zero1.sh / train_zero2.sh
│   ├── precompute_text_embeds.py     # 离线预计算 T5 文本嵌入以加速训练
│   └── preprocess_action_dit_backbone.py # 从 Wan2.2 切分/初始化 ActionDiT 权重
├── src/fastwam/
│   ├── trainer.py                    # DeepSpeed/Accelerate 训练循环
│   ├── runtime.py                    # 模型实例化与推理运行时封装
│   └── models/wan22/
│       ├── fastwam.py                # [核心] FastWAM 类: _build_mot_attention_mask / training_loss / infer_action / infer_joint
│       ├── fastwam_joint.py          # [对照] FastWAMJoint: 仅重写掩码允许动作看全部视频
│       ├── fastwam_idm.py            # [对照] FastWAMIDM: Teacher-Forcing 双视频流 (noisy + cond, p=0.5 加噪)
│       ├── mot.py                    # [核心] MoT 混合专家前向与视频 KV-Cache 动作前向
│       ├── action_dit.py             # ActionDiT 1B 动作专家模块
│       ├── wan_video_dit.py          # Wan2.2 5B 视频专家与 first_frame_causal 掩码构造
│       └── schedulers/scheduler_continuous.py  # WanContinuousFlowMatchScheduler
└── experiments/
    ├── libero/                       # LIBERO 多进程评测与 action_ensembler
    └── robotwin/fastwam_policy/      # RoboTwin 2.0 部署策略接口
```

### 4.2 核心代码链路逐行剖析

#### (1) 解耦结构化掩码：`FastWAM._build_mot_attention_mask()` vs `FastWAMJoint` vs `FastWAMIDM`
位于 `src/fastwam/models/wan22/fastwam.py`（L379–399）：
```python
# fastwam.py: FastWAM._build_mot_attention_mask
mask[:video_seq_len, :video_seq_len] = self.video_expert.build_video_to_video_mask(...)
mask[video_seq_len:, video_seq_len:] = True           # action -> action
first_frame_tokens = min(video_tokens_per_frame, video_seq_len)
mask[video_seq_len:, :first_frame_tokens] = True      # action -> 仅首帧 f_0！
```
- 对比 `fastwam_joint.py`（L31–48）：唯一实质差异是将最后一行改为 `mask[video_seq_len:, :video_seq_len] = True`，允许动作关注全部未来视频 token；
- 对比 `fastwam_idm.py`（L26–128）：`_teacher_forcing_training_denoise_core()` 将同一段视频准备为两份并拼接——`noisy_video_tokens`（算 $\mathcal{L}_{\text{vid}}$）与 `cond_video_tokens`（以概率 `video_cond_noise_prob = 0.5` 注入噪声增强，作为动作专家的 IDM 条件），并在 `_build_teacher_forcing_attention_mask()` 中让 `action` 仅看 `cond_video` 而不看 `noisy_video`。三者在完全相同的代码基座上形成教科书级的受控对照。

#### (2) MoT 共享注意力机制：`MoT`（`src/fastwam/models/wan22/mot.py`）
- 在每一层 $l \in [0, 29]$，`_build_expert_attention_io()` 分别用各自专家的 `norm1`、AdaLN `modulation`、`q/k/v` 投影与 `norm_q/norm_k` + 3D/1D RoPE 算出 `(q, k, v)`；
- 随后把视频与动作的 `q, k, v` 沿 token 维拼接，调用 `_mixed_attention()` 中的 `flash_attention(q_cat, k_cat, v_cat, num_heads=self.num_heads, ctx_mask=attn_mask)`；
- 注意力输出按专家切片后，再经各自专家的 `self_attn.o`、Cross-Attention（文本 + proprio）和 FFN 完成残差更新。

#### (3) 190 ms 推理链路：`FastWAM.infer_action()`（`fastwam.py` L990+）
1. 强制校验 `video_attention_mask_mode == "first_frame_causal"`；
2. 仅将当前单帧观测送入经 `torch.compile(..., backend="cudagraphs", fullgraph=True)` 编译的 VAE 编码器，得到 `first_frame_latents`；
3. 以 `timestep_video = 0` 让 5B `video_expert` 执行**唯一一次前向**，抽取 30 层的 `video_cache_k` 与 `video_cache_v`；
4. 在 10 步流匹配循环中，调用 `_denoise_action_with_video_cache()` $\to$ `self.mot.forward_action_with_video_cache_tensor()`，每步仅驱动 1B `action_expert` 对 32 个动作 token 做自注意力并拼接静态首帧 KV，完全跳过 5B 视频主干与未来帧计算！

---

## 5. 实验结果与关键消融

### 5.1 受控对照与主流基线对比（RoboTwin 2.0 & LIBERO）

#### RoboTwin 2.0 50 任务对比（Paper Table 1，单位：成功率 %）

| 方法 | 是否需要具身预训练 | Clean | Randomized | **Average** |
|---|:---:|---:|---:|---:|
| $\pi_0$ | ✓ | 65.92 | 58.40 | 62.2 |
| $\pi_{0.5}$ | ✓ | 82.74 | 76.76 | 79.8 |
| Motus (Pretrained) | ✓ | 88.66 | 87.02 | 87.8 |
| Motus (from Wan2.2) | ✗ | 77.56 | 77.00 | 77.3 |
| LingBot-VA (Pretrained) | ✓ | **92.90** | 91.50 | **92.2** |
| LingBot-VA (from Wan2.2) | ✗ | 80.60 | — | 80.6 |
| **Fast-WAM (Ours)** | **✗** | **91.88** | **91.78** | **91.8** |
| *受控变体* Fast-WAM-Joint | ✗ | 90.84 | 90.32 | 90.6 |
| *受控变体* Fast-WAM-IDM | ✗ | 91.16 | 91.34 | 91.3 |
| *受控变体* **Fast-WAM w.o. video co-train** | **✗** | **82.76** | **84.80** | **83.8 (-8.0 pp)** |

#### LIBERO 四套件对比（Paper Table 2，单位：成功率 %）

| 方法 | 具身预训练 | Spatial | Object | Goal | Long | **Average** |
|---|:---:|---:|---:|---:|---:|---:|
| OpenVLA | ✓ | 84.7 | 88.4 | 79.2 | 53.7 | 76.5 |
| $\pi_0$ | ✓ | 96.8 | 98.8 | 95.8 | 85.2 | 94.1 |
| $\pi_{0.5}$ | ✓ | 98.8 | 98.2 | 98.0 | 92.4 | 96.9 |
| LingBot-VA | ✓ | 98.5 | 99.6 | 97.2 | **98.5** | **98.5** |
| Motus | ✓ | 96.8 | 99.8 | 96.6 | 97.6 | 97.7 |
| **Fast-WAM (Ours)** | **✗** | **98.2** | **100.0** | **97.0** | **95.2** | **97.6** |
| *受控变体* Fast-WAM-Joint | ✗ | **99.6** | 99.4 | **98.2** | 96.8 | **98.5** |
| *受控变体* Fast-WAM-IDM | ✗ | 98.8 | 97.8 | 97.8 | 97.6 | 98.0 |
| *受控变体* **Fast-WAM w.o. video co-train** | **✗** | **89.2** | 99.2 | 95.4 | **90.0** | **93.5 (-4.1 pp)** |

### 5.2 真机柔性叠毛巾与推理延迟剖析（Paper Fig. 4，Galaxea R1 Lite，RTX 5090D V2 32GB）

在 60 小时遥操作数据训练的长程真机**叠毛巾（Towel Folding）**任务上：
- **推理延迟（单卡 RTX 5090D V2）**：
  - $\pi_{0.5}$：180 ms
  - **Fast-WAM**：**190 ms**（与 $\pi_{0.5}$ 几乎持平，比 Fast-WAM-Joint 快 **3.05×**，比 Fast-WAM-IDM 快 **4.26×**）
  - Fast-WAM w.o. video co-train：190 ms
  - Fast-WAM-Joint：**580 ms**
  - Fast-WAM-IDM：**810 ms**
- **真机成功率与耗时洞察**：
  - 去除视频共训（`w.o. video co-train`）导致真机成功率暴跌至仅 **10%** 且任务完成耗时最长；
  - 保留视频共训的三种 Fast-WAM 变体（Fast-WAM / Joint / IDM）成功率均显著拉升且彼此接近，其中 Fast-WAM-IDM 成功率略高，而 Fast-WAM 在保持极高成功率的同时延迟压低至 **190 ms**（注：论文坦诚在真机叠毛巾上，经过海量具身预训练的 $\pi_{0.5}$ 仍保持最高成功率与最短完成时间）。

### 5.3 核心科学结论

把 RoboTwin、LIBERO 与真机三组受控消融放在一起看，信号极其清晰：
- **去掉推理期未来视频想象**（Joint / IDM $\to$ Fast-WAM）：RoboTwin 反而微升（90.6% / 91.3% $\to$ **91.8%**），LIBERO 仅微降 0.4–0.9 pp（98.5% / 98.0% $\to$ 97.6%），却换来 **3×–4.3× 推理提速**；
- **去掉训练期视频共训**（Fast-WAM $\to$ w.o. co-train）：RoboTwin 骤降 **-8.0 pp**（91.8% $\to$ 83.8%），LIBERO 骤降 **-4.1 pp**（Spatial 掉 9.0 pp、Long 掉 5.2 pp），真机叠毛巾更是崩塌至 **10%**！

---

## 6. 同类 WAM 横向对比

| 模型 | 底座与规模 | 训练期视频预测 | 推理期未来视频生成 | 推理延迟（单动作块） | 是否需要具身预训练 | 核心定位 |
|---|---|---|---|---|---|---|
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-5B + ActionDiT-1B (6B MoT) | **是（核心收益源）** | **否（完全跳过）** | **190 ms**（RTX 5090D） | 否（直接微调达 RoboTwin 91.8%） | 受控消融证伪“推理必生视频”，高性价比实时 WAM |
| **GigaWorld-Policy** (GigaAI, 2026-03) | 轻量视频主干 + 动作中心解耦头 | 是（训练期未来监督） | **否（推理跳过视频）** | 极低（高控制频率，A100 级） | 可选 | 与 Fast-WAM 同期独立收敛到“训练期预测、推理期直出” |
| **DreamZero** (NVIDIA, 2026-02) | Wan2.1-I2V-14B | 是（块级 AR 流匹配） | 是（Flash 版停在高噪态） | 150 ms (GB200 NVFP4) / 0.6–3 s (H100) | 仅单本体异构数据 | 强调未见动词/跨本体零样本泛化（此处推理想象价值更大） |
| **LingBot-VA** (Robbyant, 2026-01) | Wan2.2-5B (5.3B MoT / 5B 共享) | 是（因果交错扩散） | 是（部分去噪 3 步） | 异步 2× 隐藏延迟 | 是（16K 小时视动预训练） | 强长时记忆与精密双臂（RoboTwin 92.2% / LIBERO 98.5%） |
| **Cosmos Policy** (NVlabs, 2026-01) | Cosmos-Predict2-2B | 是（隐帧联合扩散） | 是（可产未来态 + Value） | 610–950 ms (H100, 5–10步) / 160 ms (1步) | 否（单阶段直接后训练） | 零结构改动 + 支持 Best-of-N 价值规划 |
| **UVA** (Stanford, 2025-03) | 统一视频-动作扩散模型 | 是（联合潜在空间） | **可选跳过视频解码** | 高频低延迟 | 否 | 早期提出推理期跳过视频解码以提速 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性与适用边界辨析
1. **尚未检验“开放世界未见动词（OOD Zero-Shot Motions）”场景**：Fast-WAM 的受控结论建立在 **In-Distribution 多任务微调**（LIBERO、RoboTwin、60 h 真机叠毛巾）之上；而在 DreamZero 所评测的“完全未见过的新动词零样本泛化”或“Cosmos Policy 的测试时 Best-of-N 价值规划”场景中，推理期显式视觉想象（以及生成视频用于反事实评估/重排）很可能仍具不可替代性。
2. **无跨块自回归历史记忆**：为保证受控比较简洁，Fast-WAM 省略了外层自回归循环，仅看当前帧 $f_0$，因此在强非马尔可夫计数/探索任务（如 LingBot-VA 的 Wipe Plate / Search Box）中缺乏长程状态记忆。
3. **缺少大规模具身预训练验证**：论文也指出，将 Fast-WAM 扩展到数万小时跨本体预训练及更大规模视频底座（如 14B）后的缩放曲线尚待验证。

### 7.2 工程实践启示
- **面向固定场景/任务集的工业部署，Fast-WAM 是极佳默认范式**：若业务场景以高成功率、低延迟闭环控制为主，不需要在推理时做 Best-of-N 想象规划或极端 OOD 新动词泛化，直接用“结构化单向隔离掩码 + 训练期视频共训 + 推理期首帧 KV Cache”即可用 ~190 ms 拿到几乎全部 WAM 精度红利。
- **首帧无泄漏掩码（`first_frame_causal`）是解耦成败的生命线**：务必确保训练时首帧 $f_0$ 也不能 attend 到未来帧或动作，否则推理剔除未来帧时会造成严重的特征偏移。

### 7.3 参考文献
1. Yuan, T., Dong, Z., Liu, Y., & Zhao, H. (2026). *Fast-WAM: Do World Action Models Need Test-time Future Imagination?*. arXiv:2603.16666.
2. Li, S., Gao, Y., Sadigh, D., & Song, S. (2025). *Unified Video Action Model* (UVA). arXiv:2503.00200.
3. Li, L., et al. (2026). *Causal World Modeling for Robot Control* (LingBot-VA). arXiv:2601.21998.
4. Ye, S., et al. (2026). *World Action Models are Zero-shot Policies* (DreamZero). arXiv:2602.15922.
5. Bi, H., et al. (2025). *Motus: A Unified Latent Action World Model*. arXiv:2512.13030.
6. Team Wan (2025). *Wan: Open and Advanced Large-Scale Video Generative Models*. arXiv:2503.20314.

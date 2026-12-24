# 具身动作专家（Embodied Action Expert）模型架构深度解析：六代架构演进、训练机制与实时推理原理

> **专题定位**：系统归纳总结具身智能 VLA / WAM 中**“动作专家（Action Expert / Action Head）”**从早期离散词表到独立 DiT、共享注意力 MoT、三专家视频-动作-价值融合，再到 2026 年稀疏路由与单步直出的完整演进谱系、训练原理与实时闭环推理工程。  
> **覆盖核心文献**：9 篇新归档核心架构论文（Transfusion `2408.11039` · MoT `2411.04996` · CogACT `2411.19650` · HybridVLA `2503.10631` · VLA-Adapter `2509.09372` · Motus `2512.13030` · Fast-WAM `2603.16666` · FLEX-π `2608.10860` · PSF `2612.30683`）+ 10 篇书架里程碑（ACT · Diffusion Policy · Octo · OpenVLA-OFT · RDT-1B · Isaac GR00T N1 · $\pi_0 / \pi_{0.5}$ / KI · SmolVLA · $\pi_1$ · Drift-WAM）。  
> **发布时间**：2026-12-24 ｜ **核心 arXiv**：[`2411.04996`](https://arxiv.org/abs/2411.04996) · [`2411.19650`](https://arxiv.org/abs/2411.19650) · [`2512.13030`](https://arxiv.org/abs/2512.13030) ｜ **所属方向**：`VLA` ｜ **术语速查**：[第 9 章：全文方法名与缩略词全称精讲词典](#9-全文方法名与缩略词全称精讲词典)

---

## 0. 一页核心结论与六代演进总览

- **一句话主旨**：具身动作专家（Embodied Action Expert）的核心使命，是解决**“低频离散的语义理解大脑（VLM, 1–5 Hz）”与“高频连续多模态的物理运动小脑（Motor Control, 20–200 Hz）”之间的四重阻抗失配**；从 2023 到 2026 年，它沿着 **无专家纯词表（Gen 0）→ 专用视觉运动头（Gen 1）→ 解耦独立 DiT 专家（Gen 2）→ 紧耦合共享注意力 MoT 专家（Gen 3）→ 多模态三专家联合世界-动作-价值融合（Gen 4）→ 稀疏路由与原生单步高效专家（Gen 5）** 六代演进，并在训练期全面收敛至 **“Knowledge Insulation 停梯度 + 非对称训练期视频监督”**，在推理期全面收敛至 **“Prefix KV Cache 1 次计算 + Training-Time RTC 异步平滑 + 多频解耦调度”**。

### 具身动作专家六代架构全景对照总表

| 代际 | 架构范式名称 | 代表模型与论文 | 专家与主干耦合方式 | 典型专家规模 | 推理控制频率 / 延迟 | 核心优势与核心瓶颈 |
|---|---|---|---|---|---|---|
| **Gen 0** | **无独立专家：离散词表 / 并行回归头** | RT-2 (`2307.15818`), OpenVLA (`2406.09246`), $\pi_0$-FAST (`2501.09747`), **OpenVLA-OFT** (`2502.19645`) | 直接复用 VLM 语言头，或末端接极简 MLP 并行解码 | 0 – 20M | 自回归 1–5 Hz（~750ms）；OFT 并行 25–100 Hz | 架构最简、语义对齐极强；但自回归太慢、L1 并行回归在强多模态场景易均值坍塌 |
| **Gen 1** | **视觉运动专用头（CVAE / 1D U-Net / 轻量 MLP 扩散头）** | **ACT** (`2304.13705`), **Diffusion Policy** (`2303.04137`), **Octo** (`2405.12213`) | 独立视觉编码器 + FiLM 调制 1D U-Net，或块因果 Readout Token + 3 层残差 MLP | 10M – 100M | 10 – 50 Hz（10–16 步 DDIM） | 小样本归纳偏置强、多模态分布稳定；缺乏大 VLM 深层语义与跨本体大规模扩展性 |
| **Gen 2** | **解耦式独立 DiT 动作专家（System 2 + System 1）** | **CogACT** (`2411.19650`), **RDT-1B** (`2410.07864`), **Isaac GR00T N1** (`2503.14734`), **VLA-Adapter** (`2509.09372`) | VLM 输出认知 Token / 多层隐状态，经 **Cross-Attention** 或 **Bridge Attention** 喂入独立 DiT | 97M – 1.2B | 10 – 50 Hz（4–16 步 Flow / 5 步 DPM-Solver++） | 高度模块化、易替换 VLM 与多构型路由（Embodiment Tag）；深层细粒度视觉 Token 交互不如逐层联合注意力 |
| **Gen 3** | **紧耦合共享注意力动作专家（MoT & 协作混合）** | **Transfusion** (`2408.11039`), **MoT** (`2411.04996`), **$\pi_0 / \pi_{0.5}$** (`2410.24164`, `2504.16054`), **SmolVLA** (`2506.01844`), **HybridVLA** (`2503.10631`) | 与 VLM **逐层共享 Joint Self-Attention（KV Cache）**，各自维护独立 QKV/FFN + `adaRMSNorm` + **KI 停梯度** | 100M – 860M | **50 Hz**（~73–127 ms, 5–10 步 Euler） | 每层直接按需查询全量图像 Patch 与指令 Token，兼顾语义不遗忘与 50 Hz 极高灵巧度；依赖同深度/同头数结构对齐 |
| **Gen 4** | **多模态联合专家（Video + Action + Value MoT）** | **UWM** (`2504.02792`), **Motus** (`2512.13030`), **Fast-WAM** (`2603.16666`), **FLEX-π** (`2608.10860`), **$\pi_1$** (`pi1.pdf`) | 三专家 MoT（VLM + Video/Action Expert + Value Expert），配合**非对称掩码**或**多流 Mask** | 860M – 6B+ | 推理跳过视频后可达 **20–50 Hz**（190 ms → 77–127 ms） | 把世界模型动力学与 RL 价值评估原生融入专家，**训练享视频监督、推理零视频开销**；预训练数据与多目标调参门槛极高 |
| **Gen 5** | **稀疏路由与原生单步高效动作专家（2026 前沿）** | **PSF** (`2612.30683`), **Drift-WAM** (`2612.29867`), Consistency Policy (`2405.07503`), MeanFlow (`2505.13447`) | 深度衰减 **Action-World Router（DAAR）** 动态裁剪视觉上下文；或 FVA 单次特征 + 逐分量漂移单步头 | 100M – 1B | **1–3 步去噪（< 45.5 ms/chunk）** | 消除每层稠密视觉注意的冗余与背景分散，用极少步数实现更强 OOD 空间鲁棒性与极低端侧延迟 |

---

## 1. 为什么具身智能必须演化出“独立动作专家”？

将一个在互联网图文语料上预训练好的 VLM 直接变成通用机器人控制器，会立刻遭遇**四重本质阻抗失配（Four Fundamental Impedance Mismatches）**：

1. **表示空间失配（离散语义 vs 连续多模态流形）**：语言是离散单峰符号序列，而 14-DoF 双臂灵巧操作是高维连续且强烈多模态的几何轨迹（绕左与绕右均合法，均值为碰撞）。
2. **时间频率失配（1–2 Hz 认知 vs 50–200 Hz 伺服）**：每一步控制都让 3B–8B VLM 重算一遍所有多视角图像 Patch 并串行解码数十个动作 Token，延迟会飙升至 500–1000 ms，机器人根本无法完成接住滑落物、灵巧叠衣或力控插拔。
3. **梯度动力学失配（随机初始化动作头侵蚀 VLM 先验）**：**Knowledge Insulation（`arXiv:2505.23705`）**实证表明，连续扩散/流匹配动作头在训练初期的高方差噪声梯度若直接反向传播进预训练 VLM，会严重洗掉互联网视觉语言理解与开放指令跟随能力。
4. **本体异构失配（统一语义 vs 千差万别的关节/传感器）**：不同机器人的自由度（6/7/14/18/30 DoF）、相机视角数量与控制频率各异，必须通过专门的动作专家编解码器与位置编码隔离硬件差异。

```mermaid
flowchart LR
    G0["Gen 0 · 无专家词表/并行头<br/>RT-2 / OpenVLA / FAST / OFT<br/>解决：VLM 首次能输出动作"] --> G1["Gen 1 · 专用视觉运动头<br/>ACT / Diffusion Policy / Octo<br/>解决：多模态连续动作块"]
    G1 --> G2["Gen 2 · 解耦 DiT 独立专家<br/>CogACT / RDT-1B / GR00T N1 / VLA-Adapter<br/>解决：System 2 + System 1 模块化解耦"]
    G2 --> G3["Gen 3 · 紧耦合共享注意力 MoT<br/>Transfusion / MoT / π₀~π₀.₅ / SmolVLA / HybridVLA<br/>解决：逐层细粒度视觉融合 + KI 防遗忘 + 50Hz"]
    G3 --> G4["Gen 4 · 视频-动作-价值联合 MoT<br/>UWM / Motus / Fast-WAM / FLEX-π / π₁<br/>解决：世界模型动力学 + RL 价值原生内化"]
    G4 --> G5["Gen 5 · 稀疏路由与原生单步专家<br/>PSF (DAAR) / Drift-WAM / MeanFlow<br/>解决：消除稠密视觉冗余 + <50ms 单步极速"]
```

---

### 1.5 基础核心母版：DiT（Diffusion Transformer）逐层架构、内部模块、训练流程与完整 Loss 解剖

在进入下文 Gen 2 → Gen 5 各类具身动作专家之前，**必须先把它们的共同架构母版——DiT（Diffusion Transformer，Peebles & Xie, ICCV 2023, [`arXiv:2212.09748`](https://arxiv.org/pdf/2212.09748)）彻底拆开看透**。无论是 CogACT、RDT-1B、Isaac GR00T N1 的独立动作专家，还是 Sora、Wan2.2、Cosmos、$\pi_0\sim\pi_1$ 的视频/动作专家，本质上都是对标准 DiT Block 的变体与扩展。

#### （1）DiT 是什么？为什么能全面取代传统 U-Net？

在 DiT 之前，扩散模型的去噪网络几乎清一色采用 **卷积 U-Net（如 ADM、Stable Diffusion 1.5）**——靠下采样/上采样卷积与跳跃连接处理带噪特征。Peebles & Xie（UC Berkeley & NYU）发现：**卷积 U-Net 的归纳偏置对扩散建模并非必要**；只要把标准 **ViT（Vision Transformer）** 稍作改造、加入自适应条件调制层，纯 Transformer 在扩散生成上就会展现出与 LLM 一模一样的**严格计算量缩放律（Scaling Law：增大 Gflops → FID 单调持续下降）**，并且能以完全统一的 Token 序列接口同时吞入图像 Patch、视频时空块、文本指令与机器人连续动作块！

![DiT 完整架构与三种 Block 条件变体](../figures/action_experts/fig00a_dit_architecture.png)
*原图来源：Peebles & Xie, **Scalable Diffusion Models with Transformers (DiT)**, [`arXiv:2212.09748`](https://arxiv.org/pdf/2212.09748#page=3), Fig. 3, PDF 第 3 页。*

> **原图解读（DiT Fig. 3）**：左半为完整的 **Latent Diffusion Transformer（LDM-DiT）**前向主链路（带噪潜特征 $32\times 32\times 4$ → Patchify → $N\times$ DiT Block → Final LayerNorm + Linear & Reshape → 输出预测噪声 $\epsilon_\theta$ 与协方差 $\Sigma_\theta$）；右半并排对比了三种 DiT Block 内部模块设计——**adaLN-Zero**、**Cross-Attention** 与 **In-Context Conditioning**。

#### （2）DiT 到底由哪些层与模块构成？（逐层张量解剖 + 图像 DiT ↔ 具身 Action DiT 对照）

一个完整的 DiT 模型由**五大核心层级模块**自底向上堆叠而成（下表同时给出原论文图像 DiT 与具身 VLA 动作专家 DiT 的逐层精确映射）：

| 层级 | 模块名称 | 原版图像 DiT（$256\times 256\times 3$ 图像，Patch $p=2$） | 具身 VLA 动作专家 DiT（动作块 $H=50, D=32$） | 核心职责 |
|---|---|---|---|---|
| **Layer 0** | **外部压缩器（可选）** | 冻结 SD-VAE Encoder（8×下采样）：$256\times 256\times 3 \to z \in \mathbb{R}^{32\times 32\times 4}$ | **通常省略**（动作维度低，直接在归一化动作空间去噪）；WAM 视频分支用冻结 Wan/Cosmos Video VAE | 降低高维像素计算量；机器人动作直接建模无需压缩 |
| **Layer 1** | **输入嵌入与位置编码（Patchify + PE）** | `Conv2d(4, d, kernel=p, stride=p)` 将 $I\times I\times C$ 切为 $T=(I/p)^2$ 个 Token（$p=2\Rightarrow T=256$），加 **2D 正弦-余弦位置编码** | `Linear(D, d)`（`action_in_proj`）将 $H$ 个带噪动作步投影为 $H\times d$ 序列，加 **1D 时序正弦位置编码 / RoPE / mRoPE** | 把空间网格或动作时序统一转化为 $(B, T, d)$ 的 Transformer Token 序列 |
| **Layer 2** | **时间步与条件嵌入层（Condition Embedder）** | 标量时间步 $t \to$ 正弦频率编码 + 2 层 SiLU MLP $\to e_t \in \mathbb{R}^d$；类别标签 $y \to$ Lookup Table $\to e_y \in \mathbb{R}^d$；**相加 $c = e_t + e_y$** | 连续流时间步 $\tau \to$ 正弦编码 + 2 层 Swish MLP $\to e_\tau$；多视角图像与语言条件由 VLM 编码为 Prefix KV 或 `cognition feature` | 将噪声水平 $t$ 与任务条件统一映射到隐空间调制向量 |
| **Layer 3** | **$N$ 个堆叠 DiT Block（主干核心）** | 每个 Block 含 **6 个子件**：① `LayerNorm`（无仿射参数）② `adaLN-Zero` 缩放平移 $(\gamma_1,\beta_1)$ ③ **Multi-Head Self-Attention (MHSA)** + 门控 $\alpha_1$ 残差 ④ `LayerNorm` + $(\gamma_2,\beta_2)$ ⑤ **Pointwise FFN (2 层 MLP, 4×宽度, GELU)** ⑥ 门控 $\alpha_2$ 残差 | 在标准 Block 上按需扩展：① 独立 DiT 加 **Cross-Attention** 读 VLM（GR00T N1/RDT-1B）；② MoT 改为 **Joint Self-Attention** 共享 VLM KV（$\pi_0/\pi_1$）；③ `LN` 常换为 **`RMSNorm` + `QKNorm`** | 在全局 token 间反复交互并逐层精炼去噪方向或速度场 |
| **Layer 4** | **最终解码层（Final Layer & Unpatchify）** | `adaLN`（由 $c$ 回归 $\gamma,\beta$）→ **零初始化线性层** `Linear(d, p*p*2C)` → Reshape 还原为 $32\times 32\times 4$ 预测噪声 $\epsilon_\theta$ 与对角协方差 $\Sigma_\theta$ | `adaRMSNorm` → 线性输出头 `action_out_proj`: `Linear(d, D)` → 直接输出干净预测速度场 $v_\theta \in \mathbb{R}^{B\times H\times D}$（Flow Matching **无需 $\Sigma_\theta$**） | 将隐空间 Token 映射回与输入同形状的去噪/速度场输出 |

##### DiT 标准规模规格表（Peebles & Xie, Paper Table 1）与 Patch Size 四倍算力律

| 模型配置 | 层数 $N$ | 隐藏维度 $d$ | 注意力头数 | Gflops ($I=32, p=4$) | 备注与具身对应规模 |
|---|---:|---:|---:|---:|---|
| **DiT-S** | 12 | 384 | 6 | 1.4 | 轻量级（接近 VLA-Adapter 97M / SmolVLA 100M 动作专家） |
| **DiT-B** | 12 | 768 | 12 | 5.6 | 中型标准（接近 CogACT-Base / $\pi_0$ 311M Expert） |
| **DiT-L** | 24 | 1024 | 16 | 19.7 | 大型（接近 GR00T N1 ~550M / $\pi_{0.6}$ 860M Expert） |
| **DiT-XL** | 28 | 1152 | 16 | 29.1（$p=2$ 时 118.6） | 旗舰级（接近 RDT-1B 1.2B DiT；DiT-XL/2 在 ImageNet 256×256 达 FID 2.27） |

> **算力关键规律**：把 Patch Size $p$ 减半（如 $p=4 \to 2$），参数量几乎不变，但 Token 长度 $T=(I/p)^2$ 暴涨 **4×**、注意力与总 Gflops 至少暴涨 **4×**，且生成质量大幅跃升——这说明**决定 DiT 能力的核心标尺是计算量（Gflops），而非单纯参数量**！

#### （3）DiT Block 四种条件注入方案对比与 `adaLN-Zero` 数学/代码详解

![DiT 四种条件注入策略 FID-50K 训练收敛对比](../figures/action_experts/fig00b_dit_conditioning_ablation.png)
*原图来源：Peebles & Xie, **DiT**, [`arXiv:2212.09748`](https://arxiv.org/pdf/2212.09748#page=5), Fig. 5, PDF 第 5 页。*

> **原图解读（DiT Fig. 5）**：在完全相同的 DiT-XL/2 规模下，**adaLN-Zero（蓝线）在全部训练步数上全面碾压 adaLN、Cross-Attention 与 In-Context Conditioning**，且新增 Gflops 几乎为零（而 Cross-Attention 额外增加约 15% Gflops）。

1. **In-Context Conditioning**：直接把 $(t, c)$ 当作两个额外 Token 拼在输入序列尾部，用原生 ViT Block 处理，最后丢弃——开销极小，但条件信号容易在深层稀释（FID 最差）；
2. **Cross-Attention Block**：在每层 Self-Attention 后新增一层 Multi-Head Cross-Attention，令图像/动作 Token 作 Query、条件序列作 Key/Value——新增 ~15% Gflops，在**变长复杂多模态条件**（如 VLM 的几百个图像+语言 Token，见 GR00T N1 / RDT-1B）上极其自然；
3. **标准 adaLN Block**：去掉 LayerNorm 自身可学习参数，改为由条件向量 $c = e_t + e_y$ 经 MLP 回归逐维缩放与平移 $(\gamma_1, \beta_1, \gamma_2, \beta_2)$；
4. **`adaLN-Zero` Block（黄金标准）**：在 adaLN 基础上**额外回归两条残差门控缩放向量 $(\alpha_1, \alpha_2)$**，并在初始化时**将回归 MLP 的最后一层权重与偏置全部置零**（同时 Final Layer 输出线性层也全部置零）！数学表达如下：

$$(\gamma_1, \beta_1, \alpha_1, \gamma_2, \beta_2, \alpha_2) = \operatorname{MLP}\!\big(\operatorname{SiLU}(c)\big) \in \mathbb{R}^{6d}$$
$$h' = h + \alpha_1 \odot \operatorname{MHSA}\!\Big(\operatorname{LN}(h) \odot (1 + \gamma_1) + \beta_1\Big)$$
$$h_{\text{out}} = h' + \alpha_2 \odot \operatorname{FFN}\!\Big(\operatorname{LN}(h') \odot (1 + \gamma_2) + \beta_2\Big)$$

- **为何零初始化（Zero-Init）如此神奇？** 训练第 0 步时 $\alpha_1 = \alpha_2 = \mathbf{0}$，每一个 DiT Block 严格退化为**恒等映射（$h_{\text{out}} = h$）**！这使 28 层以上深层 Transformer 在**没有任何 LR Warmup、无 Weight Decay、无复杂正则化**的极简配置下就能稳如泰山、彻底消灭 Transformer 常见的 Loss Spike。

```python
# DiT Block with adaLN-Zero — 核心实现精简版 (可直接对照原论文 & 具身动作 DiT)
class DiTBlock(nn.Module):
    def __init__(self, hidden_size, num_heads, mlp_ratio=4.0):
        super().__init__()
        self.norm1 = nn.LayerNorm(hidden_size, elementwise_affine=False, eps=1e-6)
        self.attn  = MultiHeadSelfAttention(hidden_size, num_heads)
        self.norm2 = nn.LayerNorm(hidden_size, elementwise_affine=False, eps=1e-6)
        self.mlp   = FeedForward(hidden_size, int(hidden_size * mlp_ratio))  # GELU
        # 从条件 c 一次性回归 6 组调制参数: (shift_msa, scale_msa, gate_msa, shift_mlp, scale_mlp, gate_mlp)
        self.adaLN_modulation = nn.Sequential(nn.SiLU(), nn.Linear(hidden_size, 6 * hidden_size))
        # 关键：全零初始化最后一层，令整个 Block 初始为严格恒等映射！
        nn.init.constant_(self.adaLN_modulation[-1].weight, 0)
        nn.init.constant_(self.adaLN_modulation[-1].bias, 0)

    def forward(self, x, c):
        shift_msa, scale_msa, gate_msa, shift_mlp, scale_mlp, gate_mlp = \
            self.adaLN_modulation(c).chunk(6, dim=-1)
        x = x + gate_msa.unsqueeze(1) * self.attn(self.norm1(x) * (1 + scale_msa.unsqueeze(1)) + shift_msa.unsqueeze(1))
        x = x + gate_mlp.unsqueeze(1) * self.mlp(self.norm2(x) * (1 + scale_mlp.unsqueeze(1)) + shift_mlp.unsqueeze(1))
        return x
```

#### （4）DiT 是怎么训练的？完整训练流程、超参与双版本 Training Loss

##### 完整训练单步流程（以原版 Latent DiT 为例）
1. **编码潜表征**：真实样本经冻结 VAE 编码得 $z_0 = E(x)$（在具身动作 DiT 中直接取归一化动作块 $a_0$）；
2. **条件随机丢弃（CFG Dropout）**：以一定概率（通常 10%）将条件标签 $y$（或机器人语言指令）替换为可学习的空嵌入 $\varnothing$，使同一模型同时支持推理期无分类器引导（Classifier-Free Guidance）；
3. **采样时间步与加噪**：随机采样 $t \in \{1, \dots, 1000\}$（线性方差日程 $\beta_t \in [10^{-4}, 2\times 10^{-2}]$）与高斯噪声 $\epsilon \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$，构造带噪输入 $z_t = \sqrt{\bar{\alpha}_t}\, z_0 + \sqrt{1 - \bar{\alpha}_t}\, \epsilon$；
4. **前向预测**：DiT 输入 $(z_t, t, y)$，输出预测噪声 $\epsilon_\theta(z_t, t, y)$ 与对角协方差参数 $\Sigma_\theta(z_t, t, y)$；
5. **计算 Loss 并更新 EMA**：用 **AdamW**（论文全尺寸统一超参：**恒定学习率 `1e-4`、无 Warmup、无 Weight Decay、Batch Size 256**）反向传播，并同步维护衰减率为 **`0.9999`** 的 **EMA（指数移动平均）权重**用于推理！

##### 训练 Loss 精确公式（原版 DDPM-DiT vs 现代 VLA Flow-Matching DiT）

1. **原版 DiT 训练 Loss（遵循 Nichol & Dhariwal Improved DDPM / ADM 混合损失，Paper Sec. 3.1 p. 3）**：
   逆向过程参数化为高斯分布 $p_\theta(z_{t-1}\mid z_t, c) = \mathcal{N}\big(\mu_\theta(z_t, t, c),\, \Sigma_\theta(z_t, t, c)\big)$，其中均值由噪声网络 $\epsilon_\theta$ 重参数化得到。训练同时优化**主噪声 MSE 损失**与**方差变分下界（VLB）损失**：
   $$\mathcal{L}_{\text{DiT-DDPM}}(\theta) = \underbrace{\mathbb{E}_{z_0, t, \epsilon}\!\left[\left\|\epsilon_\theta(z_t, t, c) - \epsilon\right\|_2^2\right]}_{\mathcal{L}_{\text{simple}}(\theta)\text{：仅优化噪声/均值分支 }\epsilon_\theta} \;+\; \lambda_{\text{vlb}}\,\underbrace{\mathbb{E}_{z_0, t}\!\left[D_{\text{KL}}\!\Big(q^*(z_{t-1}\mid z_t, z_0)\;\Big\|\; p_\theta\!\big(z_{t-1}\mid z_t, c;\,\operatorname{sg}(\epsilon_\theta),\,\Sigma_\theta\big)\Big)\right]}_{\mathcal{L}_{\text{vlb}}(\theta)\text{：仅优化学习方差分支 }\Sigma_\theta\text{（对 }\epsilon_\theta\text{ 停梯度！）}}$$
   - **关键工程细节**：计算 $\mathcal{L}_{\text{vlb}}$ 时必须对均值分支 $\epsilon_\theta$ 施加 **`stop_gradient`**，防止变分下界的大方差梯度干扰主损失 $\mathcal{L}_{\text{simple}}$；如此训练出的 $\Sigma_\theta$ 让 DiT 仅需 50–250 步即可获得比固定方差 DDPM 更好的对数似然与画质。

2. **现代具身 VLA / 视频世界模型 DiT 训练 Loss（OT Flow Matching 版，用于 $\pi_0 \sim \pi_1$、GR00T N1、Wan2.2、SD3）**：
   2024–2026 年的现代 DiT 架构完全继承了 `Patchify + N×DiTBlock(adaLN-Zero / adaRMSNorm) + Zero-Init Final Layer` 结构，但把底层训练目标全面替换为**更简洁、免学习协方差 $\Sigma_\theta$ 的最优传输条件流匹配（OT-CFM）**：
   $$x_\tau = \tau\, x_1 + (1 - \tau)\, x_0, \qquad \tau \sim \text{Beta}\!\left(\frac{s-\tau}{s};\, 1.5, 1\right)\;\text{或 Logit-Normal}$$
   $$\mathcal{L}_{\text{DiT-Flow}}(\theta) = \mathbb{E}_{x_0 \sim \mathcal{N}(\mathbf{0}, \mathbf{I}),\, x_1 \sim q,\, \tau}\!\left[\left\|v_\theta(x_\tau, \tau, c) - (x_1 - x_0)\right\|_2^2\right]$$
   - 输出通道减半（只需预测速度 $v_\theta$，不再预测 $\Sigma_\theta$），训练更稳且推理步数从原版 DiT 的 250 步直降至 **4–10 步欧拉积分**！

---

## 2. 第 0–1 代：从纯 VLM 词表、并行回归头到专用视觉运动头

### 2.1 Gen 0 破冰：自回归离散词表 vs OpenVLA-OFT 并行连续头

早期 RT-2 与 OpenVLA 把每维动作映射到 256 个离散词表 Token 逐个预测；**OpenVLA-OFT**（Kim et al., [`arXiv:2502.19645`](https://arxiv.org/pdf/2502.19645)）则展示了一种极其精简的“无重型专家”改造方案：

![OpenVLA-OFT 并行解码与连续动作头](../figures/action_experts/fig01_openvla_oft_parallel.png)
*原图来源：Kim et al., **Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success (OpenVLA-OFT)**, [`arXiv:2502.19645v2`](https://arxiv.org/pdf/2502.19645v2#page=3), Fig. 2, PDF 第 3 页。*

> **原图解读（OpenVLA-OFT Fig. 2）**：左侧对比了串行自回归解码（逐维生成 $K \times D$ 步）与**并行解码（Parallel Decoding）**——把 $K$ 步动作块占位空 Token 一次性喂入双向注意力 VLM，单次前向直接并行吐出全部 $K \times D$ 隐藏状态，再经一个极轻量的 **MLP 动作头 + L1 连续回归损失**（或 FiLM 条件增强）输出连续动作块。相比原版 OpenVLA 提速 **26–50×**，在 LIBERO 上达 **97.1%**。其局限在于：L1 确定性回归缺乏生成式多模态分布建模能力，在人类多路径强多模态真机灵巧操作上弱于扩散/流匹配专家。

### 2.2 Gen 1 奠基：ACT、Diffusion Policy 与 Octo 轻量扩散头

在接入十亿级 VLM 之前，Gen 1 确立了动作生成模块至今沿用的三大工程基石：**Action Chunking（ACT）**、**1D Temporal U-Net + FiLM / Causal Transformer 条件扩散（Diffusion Policy）**，以及 **Readout Token + 轻量扩散头（Octo）**：

![Octo 块因果 Transformer 与 Readout Token 轻量扩散头](../figures/action_experts/fig02_octo_readout_head.png)
*原图来源：Octo Model Team, **Octo: An Open-Source Generalist Robot Policy**, [`arXiv:2405.12213v2`](https://arxiv.org/pdf/2405.12213v2#page=3), Fig. 2, PDF 第 3 页。*

> **原图解读（Octo Fig. 2）**：Octo 用可插拔分词器统一编码任务（文本/目标图）与观测（多视角图像 + 本体），在块因果 Transformer 尾部插入专门的 **Readout Tokens（紫色）**——这些只读 Token 可以 attend 前面所有任务与观测信息，却不被历史观测反向注意。随后 Readout Token 的输出向量只需送入一个极小的 **3 层残差 MLP 扩散动作头**（每步微调无需改动主干即可替换不同自由度机械臂的动作头），首次验证了“通用观测骨干 + 轻量可替换扩散动作头”的跨本体范式。

---

## 3. 第 2 代：解耦式独立 DiT 动作专家（System 2 VLM + System 1 DiT）

进入 2024 年底至 2025 年，研究者发现仅靠 3 层 MLP 扩散头不足以吃透复杂双臂协同与多构型人形控制，由此催生了**第 2 代“解耦式双系统 DiT 动作专家”**：将 **VLM（System 2 认知大脑）**与 **独立 DiT 动作模块（System 1 运动小脑）**明确分离，两者之间通过**单向特征接口（认知 Token / Cross-Attention / 多层 Bridge Attention）**传递信号。

### 3.1 CogACT：确立“认知 VLM + 独立 DiT 动作模块”解耦范式（MSRA, 2024.11）

![CogACT 三段式解耦认知与扩散动作模块架构](../figures/action_experts/fig03_cogact_decoupled_dit.png)
*原图来源：Li et al. (Microsoft Research Asia / Tsinghua), **CogACT: A Foundational Vision-Language-Action Model for Synergizing Cognition and Action**, [`arXiv:2411.19650`](https://arxiv.org/pdf/2411.19650#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（CogACT Fig. 2）**：CogACT 将 VLA 显式切分为三个正交模块：① 视觉模块（DINOv2 + SigLIP）；② 认知 VLM 模块（Llama2-7B），在图像与语言 Token 后追加一个可学习的 **`Cognition Token`**，汇总整帧语义与任务意图输出单一 `cognition feature`；③ **独立 DiT 扩散动作模块**（论文对比了 Small / Base / Large 三档扩展曲线，证明动作专家本身存在清晰的 Scaling Law！），以 `cognition feature` 为条件去噪生成未来 $N$ 步动作块，并在输出端引入**自适应余弦相似度动作集成（Adaptive Action Ensembling）**（详见第 8 章）防多模态平均坍塌。

### 3.2 Isaac GR00T N1 & RDT-1B：面向人形与双臂的 Cross-Attention DiT 专家

![Isaac GR00T N1 双系统架构与 Embodiment Tag 路由](../figures/action_experts/fig04_groot_n1_dual_system.png)
*原图来源：NVIDIA GEAR, **GR00T N1: An Open Foundation Model for Generalist Humanoid Robots**, [`arXiv:2503.14734v2`](https://arxiv.org/pdf/2503.14734v2#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（GR00T N1 Fig. 3）**：GR00T N1 是工业界双系统解耦动作专家的集大成者：
> - **System 2（Eagle-2 VLM）**提取中层/顶层多模态视觉语言特征序列（而非压缩成 1 个 Token，避免空间细节丢失）；
> - **System 1（~550M DiT Action Expert）**由交替的 **Cross-Attention**（直接读取 VLM 完整视觉-语言 Token 序列）与 **Self-Attention** 组成，通过 **`adaLN`** 注入 Flow Matching 时间步；
> - **Embodiment-Specific 路由接口**：不同构型机器人（单臂、双臂、全尺寸人形）依据 **`Embodiment Tag`** 动态路由至专属的 State Encoder MLP 与 Action Decoder MLP，使同一颗 DiT 专家能同时学会异构本体的物理动力学。
> - 同属 Gen 2 巅峰的 **RDT-1B（`2410.07864`）** 则将独立 DiT 动作专家推向 **1.2B 参数**，设计了**128 维物理可解释统一动作空间**、**交替视觉/语言 Cross-Attention**、**QKNorm** 防深层注意力爆炸，并改用 **$x_0$-prediction + 5 步 DPM-Solver++** 实现高精度双臂协同。

### 3.3 VLA-Adapter：用 97M 轻量专家 + Bridge Attention 榨干 VLM 多层特征（2025.09）

如果硬件资源有限，没有几百张 H100 去重训大 VLM 怎么办？**VLA-Adapter**（Wang et al., [`arXiv:2509.09372`](https://arxiv.org/pdf/2509.09372)）系统探究了 **VLM 到动作专家之间的四种桥接条件**（单层 Raw 特征、单层 ActionQuery、全层 Raw 特征、全层 ActionQuery）：

![VLA-Adapter 四种 VLM-to-Action 条件桥接对比框架](../figures/action_experts/fig05_vla_adapter_bridge.png)
*原图来源：Wang et al., **VLA-Adapter: An Effective Paradigm for Tiny-Scale Vision-Language-Action Model**, [`arXiv:2509.09372`](https://arxiv.org/pdf/2509.09372#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（VLA-Adapter Fig. 3）**：作者通过逐层消融（Table 1）发现一个重要架构规律：**全层 ActionQuery 特征（$C_t^{\text{AQ}}$）整体最强，但 VLM 中间层的原始视觉-语言特征（$C_t^{\text{R}}$）在精细空间任务上保留了不可替代的几何线索**。因此 VLA-Adapter 设计了仅 **97M 参数**的轻量化 Policy + **Bridge Attention**，在动作专家的每一层将对应层的 $C_t^{\text{R}}$ 与 $C_t^{\text{AQ}}$ 门控融合，让仅 0.5B 级小 VLM 也能在单消费级 GPU 上快速练出高竞争力 VLA。

---

## 4. 第 3 代：紧耦合共享注意力动作专家（Transfusion → MoT → $\pi_0 / \pi_{0.5}$ → HybridVLA）

Gen 2 的解耦 Cross-Attention 虽然清晰，但动作专家只在“外部”读取 VLM 算完的静态特征。能否让**VLM 骨干与动作专家在 Transformer 的每一层内部深度交融，同时又互不破坏各自参数分布？** Meta 的两篇多模态奠基作 **Transfusion** 与 **MoT** 给出了完美答案，并被 Physical Intelligence 的 $\pi_0 \sim \pi_{0.5}$ 一举确立为现代 VLA 的黄金架构。

### 4.1 理论母版：Transfusion（2024.08）与 Mixture-of-Transformers (MoT, 2024.11)

![Transfusion 单 Transformer 混合自回归与扩散掩码](../figures/action_experts/fig06_transfusion_mask.png)
*原图来源：Zhou et al. (Meta), **Transfusion: Predict the Next Token and Diffuse Images with One Multi-Modal Model**, [`arXiv:2408.11039`](https://arxiv.org/pdf/2408.11039#page=2), Fig. 1, PDF 第 2 页。*

![Mixture-of-Transformers 模态独立参数 + 全局共享自注意力](../figures/action_experts/fig07_mot_architecture.png)
*原图来源：Liang et al. (Stanford & Meta), **Mixture-of-Transformers: A Sparse and Scalable Architecture for Multi-Modal Foundation Models**, [`arXiv:2411.04996`](https://arxiv.org/pdf/2411.04996#page=4), Fig. 1, PDF 第 4 页。*

> **双图联合精讲（从 Transfusion 到 MoT）**：
> 1. **Transfusion Fig. 1** 首创了在**同一个 Transformer** 中处理“离散文本（Next-Token Prediction + 因果掩码）+ 连续向量（Diffusion + 块内全双向掩码）”的混合序列注意力机制；
> 2. **MoT Fig. 1** 进一步发现：让文本、图像、动作硬挤在同一组 FFN 和 QKV 投影权重里会导致严重的**模态竞争与优化冲突**！因此 MoT 将**所有非注意力参数（FFN、Q/K/V/O 投影矩阵、LayerNorm）按模态彻底解耦为独立专家权重**，**仅在 Multi-Head Self-Attention 处将各模态投影出的 $(Q, K, V)$ 沿序列拼接做一次全局联合自注意力**！在保持相同甚至更低 FLOPs 的同时，MoT 仅用约一半的预训练算力就能追平稠密 Transfusion。

### 4.2 具身封神：$\pi_0 / \pi_{0.5}$ MoT、SmolVLA 跳层交替注意与 HybridVLA 协作双头

1. **$\pi_0$ 与 $\pi_{0.5}$ 的 MoT 动作专家（`2410.24164` / `2504.16054` / `2505.23705`）**：
   - **异宽同头拼接秘诀**：VLM 专家（Gemma 2B: `width=2048, mlp=16384`）与动作专家（Gemma 300M: `width=1024, mlp=4096`）保持完全相同的 `depth=18, num_heads=8, num_kv_heads=1, head_dim=256`，每层独立投影后无缝拼接做 Joint MQA；
   - **$\pi_{0.5}$ 的两项终极定型**：① 用 **`adaRMSNorm`** 注入 Flow 时间步；② 引入 **Knowledge Insulation（`stop_gradient`）**——VLM 骨干靠 FAST 离散动作 + Web 图文交叉熵更新，Flow Action Expert 回传进 VLM 的梯度严格截断，从此同时做到**“训得快、跑得快、语义不遗忘”**！
2. **SmolVLA 的极致瘦身变体（`2506.01844`）**：
   - 总参数压至仅 **450M**（动作专家 ~100M）；创新性地**只取 VLM 前半部分层数（Layer Skipping）**输出 KV，并在动作专家内采用**交替 Cross-Attention（读 VLM）与 Causal/Bidirectional Self-Attention（动作内部）**，大幅砍掉一半计算量并配合客户端-服务端异步动作队列实现单消费卡流畅控制。
3. **HybridVLA：单骨干内协作扩散 + 自回归双头（PKU / BAAI / CUHK, 2025.03）**：

![HybridVLA 单 LLM 协作扩散与自回归双动作头](../figures/action_experts/fig08_hybridvla_collab.png)
*原图来源：Liu et al., **HybridVLA: Collaborative Diffusion and Autoregression in a Unified VLA Model**, [`arXiv:2503.10631`](https://arxiv.org/pdf/2503.10631#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（HybridVLA Fig. 2）**：不额外外挂独立大模型，而是在同一个 LLM 嵌入空间内用特殊界标 `<BOD> ... <EOD>` 串联连续扩散动作 Token 与离散自回归动作 Token（4 步 DDIM 采样），并在推理期提出**置信度门控协作集成（Collaborative Action Ensemble）**：当自回归动作置信度 $c_{t+1}^{\text{ar}} > \theta$ 时取均值 $(a^d + a^{\text{ar}})/2$，否则完全信任连续扩散输出 $a^d$，实现两种范式优势互补。

---

## 5. 第 4 代：多模态三专家 MoT 与视频-动作-价值联合专家（2025.12 – 2026.12）

Gen 3 解决了 VLM 与动作专家的融合，但动作专家仍然只能从**有限的带动作机器人轨迹**中学习物理规律，无法直接吸收互联网上数千万小时的**无动作人类操作视频**；同时纯模仿学习缺少价值评估。**第 4 代架构把“视频世界模型专家”与“强化学习价值专家”一并拉入 MoT 大家庭**，演化出四条极具启发性的工业与学术路线：

### 5.1 Motus：三专家 MoT（VLM + Video + Action）与 Tri-Model Joint Attention（清华 TSAIL, 2025.12）

![Motus 三专家 MoT 统一潜动作世界模型架构](../figures/action_experts/fig09_motus_tri_expert.png)
*原图来源：Bi et al. (Tsinghua TSAIL), **Motus: A Unified Latent Action World Model**, [`arXiv:2512.13030`](https://arxiv.org/pdf/2512.13030#page=2), Fig. 1, PDF 第 2 页。*

> **原图解读（Motus Fig. 1）**：Motus 将三个异构预训练巨头焊接进同一套 **Tri-Model Joint Attention** 中：
> - **Understanding Expert**：`Qwen3-VL-2B`（负责 3D 接地、空间推理与指令理解）；
> - **Video Generative Expert**：`Wan 2.2 5B`（继承大规模视频生成物理先验）；
> - **Action Expert**：与 Wan 等深度的独立 Transformer 专家，用 `AdaLN` 注入独立的动作流匹配时间步 $\tau_a$（与视频时间步 $\tau_v$ 按 **UniDiffuser 独立噪声日程**解耦！）；
> - **Action-Dense Video-Sparse 频率配平**：视频帧率下采样为动作频率的 1/6，使视频 Token 与动作 Token 数量均衡，并借助 **Latent Action VAE** 统一吸收海量无动作人类视频。

### 5.2 Fast-WAM：解耦训练期视频监督与推理期零视频开销（清华 IIIS / Galaxea, 2026.03）

Motus 与 DreamZero 推理期都要反复去噪视频，延迟高达 1–4 秒。**Fast-WAM**（Yuan et al., [`arXiv:2603.16666`](https://arxiv.org/pdf/2603.16666)）抛出了改变整个 WAM 领域的核心拷问：**“WAM 的收益究竟来自训练期视频共训（表征更好），还是来自推理期显式想象未来视频？”**

![Fast-WAM 结构化注意力掩码解耦视频训练与动作推理](../figures/action_experts/fig10_fastwam_asym_mask.png)
*原图来源：Yuan et al., **Fast-WAM: Do World Action Models Need Test-time Future Imagination?**, [`arXiv:2603.16666`](https://arxiv.org/pdf/2603.16666#page=5), Fig. 2, PDF 第 5 页。*

> **原图解读（Fast-WAM Fig. 2）**：通过精心设计的**结构化块掩码（Structured Attention Mask）**，训练期让视频专家与动作专家联合吸收未来视频动力学监督；而**动作分支被严格禁止依赖未来生成视频**，从而在部署时完全跳过昂贵的未来视频采样，推理延迟直接砍至 **190 ms 实时**，受控消融证明 WAM 绝大部分收益确实来自训练期视频表征塑形！

### 5.3 FLEX-π：多流（RGB + 3D Pointmap + DINO）弹性计算 MoT（UW & AI2, 2026.08）

![FLEX-π 多流弹性计算 MoT 世界动作模型架构](../figures/action_experts/fig11_flexpi_multistream.png)
*原图来源：Yan et al. (University of Washington & AI2), **FLEX-π: A Multi-Stream World-Action Model with Compute Flexibility**, [`arXiv:2608.10860`](https://arxiv.org/pdf/2608.10860#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（FLEX-π Fig. 2）**：作者发现一个惊人的“免费午餐”——**冻结的视频生成 VAE（Wan-2.2 VAE）无需任何重训就能几乎无损地编码 3D Pointmap（点云图）**！于是 FLEX-π 构造了 **6B 多流 MoT**（5B 共享 Visual Backbone + **1B Action Expert**），输入与预测同时覆盖 **RGB 外观 + 3D 点云几何 + DINOv3 对象语义**三条流；通过 **输入掩码 $\mathbf{m}_{\text{in}}$** 与 **输出生成掩码 $\mathbf{m}_{\text{out}}$** 随机训练，**同一份权重在部署时可按算力预算弹性切换**：只出动作（纯 VLA 极速模式）、预测 3D/DINO+动作、或全流完整世界模型！

### 5.4 $\pi_1$：动作原生三专家 MoT（Action-Native VLM + Action/Video Expert + Parallel Value Expert, 2026.12）

Physical Intelligence 2026 年 12 月发布的旗舰 **$\pi_1$**（详见本目录 [`Pi1_ActionNative_Deep_Dive.md`](./Pi1_ActionNative_Deep_Dive.md)）将 Gen 4 推向当前最高峰：
- **从零训练动作接地 `ViT-g/16` + 纯语言 `Qwen3-8B` 理解骨干**（不再适配现成 VLM）；
- **共享 KV Cache 的两大独立专家（均受 Knowledge Insulation 停梯度保护）**：
  1. **Action & Video Generation Expert**：单序列条件流匹配同时预测连续动作与冻结 VAE 未来视频潜帧 + **非对称掩码**（视频看动作、动作绝不看未来视频 → 推理零视频开销！）+ 解耦噪声日程 + **共享时间投影加每层零初始化偏置** + 多视角 **`mRoPE`**；
  2. **Parallel Value Expert**：与策略同阶段端到端并行学习分布 $V^{\pi_{\text{ref}}}$ 与 $Q^{\pi_{\text{ref}}}$，实时输出**连续优势分位数 $q \in [0, 1]$** 反哺策略条件化。

---

## 6. 第 5 代（2026 前沿）：稀疏路由与原生单步极速动作专家

在 Gen 3–4 将动作专家做大、做全之后，2026 年底的前沿焦点转向**解剖动作 DiT 内部的计算浪费与迭代延迟**：

### 6.1 Progressive Sparse Forcing (PSF)：打破每层稠密视觉注意冗余（2026.12）

Hu et al.（[`arXiv:2612.30683`](https://arxiv.org/pdf/2612.30683)）可视化了主流动作 DiT 的每一层 Action-to-World 注意力图（Fig. 1），发现了两个惊人的普遍病灶：① **跨层注意力同质化**（深层和浅层反复看一模一样的区域）；② **动作无关锚点（Action-Irrelevant Anchors）**（大量注意力浪费在空桌面与无关背景上）。

![PSF 深度感知动作-世界稀疏路由 DiT 架构](../figures/action_experts/fig12_psf_sparse_router.png)
*原图来源：Hu et al., **Do World-Action Models Need Dense World Context? Progressive Sparse Forcing for Action DiTs**, [`arXiv:2612.30683`](https://arxiv.org/pdf/2612.30683#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（PSF Fig. 2）**：PSF 对标准动作 DiT 做了极简但高效的手术：
> - **浅层（$l < l_s$）保留全量稠密视觉可见性**（确保全局场景粗感知）；
> - **深层（$l \ge l_s$）插入轻量端到端学习的 `DAAR`（Depth-Aware Action-World Router）**：基于当前层、当前时间步调制的动作与视觉隐状态计算相关性路由分 $S_{i,j}$，按**随深度递减的稀疏日程**为每个噪声动作 Token 动态裁剪出最关键的紧凑物理视觉子集；
> - **无需任何额外辅助损失**，直接用原始动作流匹配损失端到端训练。实测在 LIBERO 上将 IDM-WAM / JD-WAM / FastWAM 全面推升至 **98.5% / 98.7% / 97.3%**，显著提升 LIBERO-Plus 零样本 OOD 鲁棒性，并使**仅 2 步去噪的 PSF 击败 5 步稠密基线**！

### 6.2 Drift-WAM：每第 4 块聚合 + 逐分量漂移单步动作专家（Meta / KAIST, 2026.12）

**Drift-WAM**（[`arXiv:2612.29867`](https://arxiv.org/pdf/2612.29867)）针对单步极速控制专门改造了视频-动作 MoT 接口：
- **跨分支稀疏聚合**：并非每层拼接全注意力，而是让动作专家的**每第 4 个 Transformer Block** 交叉注意视频分支最后 4 层 Key/Value 的可学习加权平均，视频分支永远不注意动作 Token；
- **视频分支 FVA + 动作分支逐分量漂移损失（Per-Component Drifting Loss）**：推理期视频分支填纯噪声仅前向 1 次、动作专家仅 **1 步前向**，以 **45.5 ms/chunk**（提速 3.9×）在 RoboTwin 2.0 50 项任务上拿下 **92.6%**！

---

## 7. 训练原理总归纳：决定动作专家成败的五大核心机制

跨过六代演进，所有顶级具身动作专家的训练成败都归结于以下**五个核心数学与工程机制**：

### 7.1 注意力掩码矩阵设计（决定信息流与推理延迟的根本）

| 架构类型 | VLM Prefix 内部 | Action → VLM | VLM → Action | Action 内部 | Video → Action / Action → Video | 推理期收益 |
|---|---|---|---|---|---|---|
| **标准 MoT（$\pi_0 / \pi_{0.5}$）** | 双向 (Full) | **允许**（共享 MQA） | **禁止**（Blockwise Causal） | 双向 (Full) | 无视频分支 | **VLM Prefix 只算 1 次 + KV Cache 复用 10 步** |
| **对称联合 WAM（DreamZero / UWM）** | 双向 | 允许 | 禁止或双向 | 双向 | **双向互相依赖** | 推理必须反复同步去噪视频与动作（延迟 1–4s） |
| **非对称联合 MoT（Fast-WAM / $\pi_1$）** | 双向 / 滑动窗口 | **允许** | **禁止** | 双向 | **Video → Action 允许；Action → Video 严禁！** | **训练享稠密视频动力学监督，推理彻底裁掉视频分支（0 开销）** |
| **稀疏路由 DiT（PSF）** | 双向 | 浅层全量 → **深层 DAAR Top-K 稀疏** | 禁止 | 双向 | 兼容任意布局 | 聚焦接触几何、抑制背景分心、支持 2–3 步少步去噪 |

### 7.2 梯度防火墙：Knowledge Insulation（`stop_gradient`）

$$\mathcal{L}_{\text{KI}}(\theta_{\text{VLM}}, \theta_{\text{act}}, \theta_{\text{val}}) = \underbrace{\mathcal{L}_{\text{CE}}\!\left(\theta_{\text{VLM}};\, \text{Text + VQA + FAST}\right)}_{\text{仅此项更新 VLM 骨干}} + \alpha\,\underbrace{\mathcal{L}_{\text{CFM}}\!\left(\theta_{\text{act}};\, \operatorname{sg}(H_{\text{VLM}})\right)}_{\text{仅更新 Generation Expert}} + \beta\,\underbrace{\mathcal{L}_{\text{TD}}\!\left(\theta_{\text{val}};\, \operatorname{sg}(H_{\text{VLM}})\right)}_{\text{仅更新 Value Expert}}$$

> **核心结论**：`stop_grad` 绝不是偷懒“冻结 VLM”（冻结 VLM 在叠衬衫上掉至 0%），而是**用离散跨模态/FAST 交叉熵稳步塑形 VLM 表征，同时隔绝连续扩散/价值专家初期高方差噪声梯度对预训练语义的破坏**。

### 7.3 条件注入与时间步采样日程
- **调制演化**：`FiLM`（1D Conv 逐通道缩放平移）→ `adaLN-Zero`（DiT 零初始化残差门控）→ `adaRMSNorm`（$\pi_{0.5}\sim\pi_{0.7}$）→ **全局共享时间投影 + 每层零初始化偏置**（$\pi_1$，在多模态多噪声水平下极致省参数）；
- **解耦噪声日程**：动作块采用 **偏高噪声 $\text{Beta}(1.5, 1)$**（重注高噪多模态分叉决策区），训练期未来视频采用**极度偏高噪声日程**（逼模型学物理演化而非修补清晰像素纹理）。

### 7.4 跨本体统一空间与位置编码解耦
- **统一动作空间**：零填充统一向量（$\pi_0$ 32D）、物理语义对齐向量（RDT-1B 128D）或按 `Embodiment Tag` 路由专属编解码器（GR00T N1）；
- **位置编码鲁棒性**：$\pi_1$ 的共享时间原点 **`mRoPE` + 可学习视角嵌入**保证部署时增减相机或改变动作块长 $T$ 不偏移其余 Token 坐标。

### 7.5 价值专家与强化学习原生并轨
- 从纯模仿学习（BC）→ 外部无似然在线 RL（**FPO** `2510.09976`）→ 分阶段独立 VLM 价值二值优势（**$\pi^*_{0.6}$ RECAP**）→ **共享 KV Cache 并行 Value Expert 同步学习 $V/Q$ 输出连续分位数 $q \in [0, 1]$（$\pi_1$）**，让海量次优与失败轨迹从“毒药”变为预训练燃料。

---

## 8. 推理原理与实时闭环系统工程总归纳

训练好动作专家只是成功了一半；在 20–200 Hz 物理世界中，**推理调度决定机器人是“丝滑灵巧”还是“顿挫撞桌”**。

### 8.1 标准 MoT Flow Matching 实时推理核心流水线（伪代码）

```python
# ==============================================================================
# Modern Action Expert Real-Time Closed-Loop Inference (MoT + KV Cache + Train-RTC)
# ==============================================================================
def run_action_expert_step(vlm_backbone, action_expert, obs_views, prompt,
                           state_q, prev_chunk_prefix=None, num_steps=10):
    # 1. System 2 前缀编码：整轮去噪仅运行 1 次，输出静态 Prefix KV Cache
    #    (在 π₁ 中，视觉缓存采用 O(1) 滑动窗口滚动更新，且推理期完全不实例化视频预测头!)
    prefix_kv = vlm_backbone.encode_prefix_with_kv_cache(obs_views, prompt, state_q)

    # 2. System 1 动作专家初始化：采样纯高斯噪声 (H=50, D=32)
    x = randn(1, H=50, D=32)
    dt = 1.0 / num_steps  # (注：openpi 源码反向记 t: 1->0, dt=-0.1)

    # 3. 仅轻量级 Action Expert (100M~860M) 循环迭代 N 步 (4~10 步; 单步专家仅 1 步)
    for i in range(num_steps):
        t = i * dt
        # Training-Time RTC：直接将延迟窗口 d 内必然已执行的旧动作前缀作为无噪硬条件
        if prev_chunk_prefix is not None:
            x[:, :d, :] = prev_chunk_prefix
        v = action_expert.forward_with_kv(x, t, prefix_kv)
        x = x + dt * v

    # 4. 按本体专属统计量反归一化，截断至真实 DoF，下发给 500-1000Hz 底层伺服控制器
    return unnormalize(x[0, :, :robot_dof])
```

### 8.2 四大跨动作块平滑与抗延迟机制对比

| 推理平滑机制 | 代表工作 | 核心原理 | 延迟与局限 |
|---|---|---|---|
| **1. 朴素滚动时域执行（RHC）** | Diffusion Policy, $\pi_0$ | 预测 $T_p$ 步、开环执行前 $T_a$ 步，停下重算再继续 | 同步等待导致动作块边界出现机械臂短暂停顿 |
| **2. 自适应余弦动作集成（Adaptive Ensembling）** | **CogACT** (`2411.19650`, Eq. 4–5) | 对历史各步对当前时刻 $t$ 的重叠预测加权求和，权重 $w_k = \exp(\alpha\langle a_{t\mid t}, a_{t\mid t-k}\rangle)$，**只聚合同模态预测、剔除异模态冲突** | 避免 ACT 朴素时间集成在左右绕障时把两模态平均撞墙 |
| **3. 客户端-服务端异步队列** | **SmolVLA** (`2506.01844`) | 服务端异步持续推理，客户端按阈值 $g$ 消耗本地队列并过滤近似重复帧防队列堆积 | 工程轻量，但新旧动作块缺乏显式轨迹几何连续性约束 |
| **4. RTC & Training-Time RTC** | **Physical Intelligence** (`2506.07339`, `2512.05964`, $\pi_{0.7}$) | 推理期 RTC 用软掩码伪逆引导修复已承诺前缀（+21 ms）；**Training-Time RTC** 直接在训练时模拟 0–12 步延迟（≤240 ms）条件化硬前缀，**推理 0 额外开销** | 当前解决大模型高延迟顿挫与跨块模态跳变的事实工业标准 |
| **5. 多频异步推理 + 投机解码** | **$\pi_1$** (`pi1.pdf`, 2026-12) | Task Reasoning（1–2s）∥ Motion Reasoning（250ms）∥ Action Expert（高频）三线程异步解耦 + `Reasoning-Effort Token` + **DFlash 投机解码**（77 ms） | 将 Test-Time Reasoning 首次无缝塞进高频真机闭环 |

### 8.3 工程选型速查决策树

- **极低算力 / 单消费卡小数据快速微调** → **VLA-Adapter（97M Bridge Attention）** 或 **SmolVLA（450M 跳层交替专家）** 或 **Diffusion Policy（1D U-Net + FiLM）**。
- **单机/多机通用 50 Hz 灵巧 VLA（开源可落地）** → **$\pi_0 / \pi_{0.5}$ MoT 架构（PaliGemma/Qwen + 300M `adaRMSNorm` Expert + KI 停梯度 + Training-Time RTC）**。
- **需要严格模块化替换底座 / 多构型异构人形路由** → **Isaac GR00T N1 / CogACT / RDT-1B（独立 Cross-Attention DiT + Embodiment Tag）**。
- **拥有大量无动作人类视频 / 想吸收世界模型物理先验但必须实时部署** → **Fast-WAM / $\pi_1$ 范式（非对称掩码：训练期联合流匹配未来视频潜帧 + 推理期 0 视频开销）**，进阶叠加 **PSF（DAAR 稀疏路由）** 或 **Drift-WAM（单步漂移头）** 压榨极限延迟。

---

## 9. 参考书架、原图溯源与全文方法名/缩略词全称精讲词典

### 9.1 本专题新归档经典论文（`papers/Action_Experts/`，9 篇）

1. Zhou et al. (Meta, 2024). *Transfusion: Predict the Next Token and Diffuse Images with One Multi-Modal Model*. [`arXiv:2408.11039`](https://arxiv.org/abs/2408.11039)
2. Liang et al. (Stanford & Meta, TMLR 2025). *Mixture-of-Transformers (MoT): A Sparse and Scalable Architecture for Multi-Modal Foundation Models*. [`arXiv:2411.04996`](https://arxiv.org/abs/2411.04996)
3. Li et al. (MSRA & Tsinghua, 2024). *CogACT: A Foundational Vision-Language-Action Model for Synergizing Cognition and Action*. [`arXiv:2411.19650`](https://arxiv.org/abs/2411.19650)
4. Liu et al. (PKU / BAAI / CUHK, 2025). *HybridVLA: Collaborative Diffusion and Autoregression in a Unified VLA Model*. [`arXiv:2503.10631`](https://arxiv.org/abs/2503.10631)
5. Wang et al. (OpenHelix, 2025). *VLA-Adapter: An Effective Paradigm for Tiny-Scale Vision-Language-Action Model*. [`arXiv:2509.09372`](https://arxiv.org/abs/2509.09372)
6. Bi et al. (Tsinghua TSAIL, 2025). *Motus: A Unified Latent Action World Model*. [`arXiv:2512.13030`](https://arxiv.org/abs/2512.13030)
7. Yuan et al. (Tsinghua IIIS & Galaxea, 2026). *Fast-WAM: Do World Action Models Need Test-time Future Imagination?*. [`arXiv:2603.16666`](https://arxiv.org/abs/2603.16666)
8. Yan et al. (UW & AI2, 2026). *FLEX-π: A Multi-Stream World-Action Model with Compute Flexibility*. [`arXiv:2608.10860`](https://arxiv.org/abs/2608.10860)
9. Hu et al. (CityU HK & Zhuoyu, 2026). *Do World-Action Models Need Dense World Context? Progressive Sparse Forcing for Action DiTs (PSF)*. [`arXiv:2612.30683`](https://arxiv.org/abs/2612.30683)

### 9.2 正文引用 14 张原论文架构图溯源清单

| 插图文件（`deep-dives/figures/action_experts/`） | 原始论文与 arXiv | 原图位置与所属代际 |
|---|---|---|
| `fig00a_dit_architecture.png` | DiT (`2212.09748`) | Fig. 3, PDF p. 3 · 基础母版 |
| `fig00b_dit_conditioning_ablation.png` | DiT (`2212.09748`) | Fig. 5, PDF p. 5 · 基础母版消融 |
| `fig01_openvla_oft_parallel.png` | OpenVLA-OFT (`2502.19645v2`) | Fig. 2, PDF p. 3 · Gen 0 |
| `fig02_octo_readout_head.png` | Octo (`2405.12213v2`) | Fig. 2, PDF p. 3 · Gen 1 |
| `fig03_cogact_decoupled_dit.png` | CogACT (`2411.19650`) | Fig. 2, PDF p. 4 · Gen 2 |
| `fig04_groot_n1_dual_system.png` | Isaac GR00T N1 (`2503.14734v2`) | Fig. 3, PDF p. 4 · Gen 2 |
| `fig05_vla_adapter_bridge.png` | VLA-Adapter (`2509.09372`) | Fig. 3, PDF p. 4 · Gen 2 |
| `fig06_transfusion_mask.png` | Transfusion (`2408.11039`) | Fig. 1, PDF p. 2 · Gen 3 |
| `fig07_mot_architecture.png` | Mixture-of-Transformers (`2411.04996`) | Fig. 1, PDF p. 4 · Gen 3 |
| `fig08_hybridvla_collab.png` | HybridVLA (`2503.10631`) | Fig. 2, PDF p. 4 · Gen 3 |
| `fig09_motus_tri_expert.png` | Motus (`2512.13030`) | Fig. 1, PDF p. 2 · Gen 4 |
| `fig10_fastwam_asym_mask.png` | Fast-WAM (`2603.16666`) | Fig. 2, PDF p. 5 · Gen 4 |
| `fig11_flexpi_multistream.png` | FLEX-π (`2608.10860`) | Fig. 2, PDF p. 4 · Gen 4 |
| `fig12_psf_sparse_router.png` | Progressive Sparse Forcing (`2612.30683`) | Fig. 2, PDF p. 4 · Gen 5 |

### 9.3 全文方法名与缩略词全称精讲词典

| 缩略词 / 方法名 | 英文全称 | 中文译名与核心说明 |
|---|---|---|
| **VLA / WAM / WM** | Vision-Language-Action / World Action Model / World Model | 视觉-语言-动作策略 / 世界动作模型（预测未来并与动作耦合）/ 世界模型（预测环境演化） |
| **VLM / LLM / ViT** | Vision-Language Model / Large Language Model / Vision Transformer | 视觉-语言大模型 / 大语言模型 / 视觉 Transformer 图像编码器 |
| **MoT** | Mixture-of-Transformers (`2411.04996`) | Transformer 专家混合架构：按模态拆分独立的 FFN/QKV/Norm 参数，仅在每层全局自注意力共享交互 |
| **DiT / LDM** | Diffusion Transformer (`2212.09748`) / Latent Diffusion Model | 扩散 Transformer（纯 Transformer + `adaLN-Zero` 取代 U-Net 的通用生成母版）/ 在冻结 VAE 潜空间运行的潜扩散模型 |
| **VLB / KL / CFG** | Variational Lower Bound / Kullback-Leibler Divergence / Classifier-Free Guidance | 变分下界（DiT 用于学习对角协方差 $\Sigma_\theta$ 的 $\mathcal{L}_{\text{vlb}}$）/ 分布散度 / 无分类器引导（训练随机丢弃条件、推理外推增强条件跟随） |
| **MHSA / FFN / SiLU / GELU** | Multi-Head Self-Attention / Feed-Forward Network / Sigmoid Linear Unit / Gaussian Error Linear Unit | 多头自注意力 / 逐点前馈网络 / DiT 时间步 MLP 激活函数（SiLU/Swish）与 Transformer FFN 激活函数（GELU） |
| **EMA / ADM** | Exponential Moving Average / Ablated Diffusion Model (Dhariwal & Nichol) | 权重指数移动平均（DiT 使用 0.9999 衰减提升推理稳定度）/ DiT 继承方差日程与协方差参数化的经典 U-Net 扩散基线 |
| **CVAE** | Conditional Variational Autoencoder | 条件变分自编码器；ACT 用 CVAE 编码人类示范风格潜变量并解码连续动作块 |
| **FiLM** | Feature-wise Linear Modulation | 逐特征线性调制：用条件回归通道级缩放与平移 $(a, b)$ 注入 1D U-Net 卷积层 |
| **adaLN-Zero / adaRMSNorm** | Adaptive LayerNorm (Zero-Init) / Adaptive RMSNorm | 自适应归一化门控调制：由时间步回归 `(scale, shift, gate)`，零初始化残差门控稳定深层去噪训练 |
| **QKNorm / MQA / KV Cache** | Query-Key Normalization / Multi-Query Attention / Key-Value Cache | QK 归一化防大模型发散 / 多查询共享单 KV 头降显存 / 前缀键值缓存让 VLM 推理仅跑 1 次 |
| **mRoPE** | Multi-View Rotary Position Embedding | 共享时间原点与视角嵌入的多视角旋转位置编码（$\pi_1$），增减相机或变动作块长不扰动位置 |
| **KI** | Knowledge Insulation (`2505.23705`) | 知识绝缘：用 `stop_gradient` 阻断动作/价值专家梯度回传 VLM 骨干，防止洗掉预训练语义 |
| **CFM / OT-CFM** | Conditional Flow Matching / Optimal Transport CFM | 条件流匹配 / 最优传输直线流匹配：直接回归噪声到动作的直线速度场，4–10 步欧拉积分即可推理 |
| **DDPM / DDIM / DPM-Solver++** | Denoising Diffusion Probabilistic / Implicit Models / High-Order ODE Solver | 经典随机扩散 / 确定性跳步扩散 / 5–15 步高阶扩散 ODE 求解器 |
| **RHC / RTC** | Receding-Horizon Control / Real-Time Chunking (`2506.07339`, `2512.05964`) | 滚动时域控制 / 异步实时动作块（训练期条件化已承诺前缀实现 0 开销无缝跨块衔接） |
| **DAAR / PSF** | Depth-Aware Action-World Router / Progressive Sparse Forcing (`2612.30683`) | 深度感知动作-世界路由器 / 渐进稀疏强制：浅层全视觉、深层动态筛选动作相关视觉子集 |
| **FVA** | Future Video Alignment (`2612.29867`) | 未来视频特征对齐（Drift-WAM）：对齐单次前向视频 KV 与 EMA 真实未来特征以支撑单步动作专家 |
| **IDM-WAM / JD-WAM** | Inverse-Dynamics WAM / Joint-Denoising WAM | 逆动力学级联型 WAM / 联合去噪型 WAM（PSF 论文测试的两类主流 WAM 布局） |
| **OOD / BC / RL / TD** | Out-of-Distribution / Behavior Cloning / Reinforcement Learning / Temporal-Difference | 分布外泛化 / 行为克隆模仿学习 / 强化学习 / 时序差分价值学习 |
| **DFlash** | DFlash Speculative Decoding Draft Head | 轻量投机解码草稿头，用于 $\pi_1$ 推理期并行加速多层级具身推理文本生成 |
| **OpenVLA-OFT** | OpenVLA Optimized Fine-Tuning (`2502.19645`) | 并行解码 + Action Chunking + 连续 L1/MLP 头改造 OpenVLA，提速 26–50× |
| **CogACT** | Cognitive Action Model (`2411.19650`) | MSRA 解耦三段式 VLA：VLM 输出 `Cognition Token` 驱动独立 DiT 动作专家 + 自适应余弦集成 |
| **VLA-Adapter** | Tiny-Scale VLA Bridge Attention Paradigm (`2509.09372`) | 97M 轻量动作专家经 Bridge Attention 逐层融合 VLM 原始特征与 ActionQuery |
| **HybridVLA** | Collaborative Diffusion & Autoregression VLA (`2503.10631`) | 单 LLM 内融合连续扩散与离散自回归动作头，并以置信度门控协作集成 |
| **Motus** | Unified Latent Action World Model (`2512.13030`) | 清华 TSAIL 三专家 MoT（Qwen3-VL 2B + Wan2.2 5B Video + Action Expert）+ 独立噪声日程 |
| **FLEX-π** | Multi-Stream WAM with Compute Flexibility (`2608.10860`) | 6B 多流 MoT（RGB + 3D Pointmap + DINOv3），单权重按输入/输出 Mask 弹性切换纯 VLA 或完整 WAM |
| **FPO / RECAP** | Flow Policy Optimization (`2510.09976`) / Advantage-Conditioned RL (`2511.14759`) | 面向流匹配动作专家的无似然在线 RL 与分布价值优势条件离线/在线 RL 框架 |

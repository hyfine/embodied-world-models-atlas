# LeWorldModel (LeWM) 深度解析：仅用两项损失的端到端稳定像素级 JEPA 世界模型

---

## 0. 核心信息卡片

| 字段 | 详情 |
|---|---|
| **论文标题** | *LeWorldModel: Stable End-to-End Joint-Embedding Predictive Architecture from Pixels* |
| **发表与时间** | arXiv:2603.19312（v1: 2026-03-13，v3: 2026-06-03） |
| **作者与机构** | Lucas Maes* (Mila & Université de Montréal), Quentin Le Lidec* (NYU), Damien Scieur (Mila / Samsung SAIL), Yann LeCun (NYU), Randall Balestriero (Brown University) |
| **开源仓库** | [`lucas-maes/le-wm`](https://github.com/lucas-maes/le-wm)（MIT License），**4,690 Stars / 703 Forks**（2026-12） |
| **本地路径** | 源码：`open_repos/WM/le-wm/`；论文：`papers/WM-2/260313_LeWM_...pdf` |
| **范式定位** | **极简端到端像素级 JEPA 世界模型**：无像素重建、无奖励监督、无预训练冻结编码器、无 EMA/Stop-Gradient，理论可证防坍塌 |
| **核心贡献** | ① 首次实现**仅用 2 项损失**（潜预测 MSE + **SIGReg** 各向同性高斯正则）即可从原始像素端到端稳定训练 JEPA 世界模型，将可调损失超参数从唯一端到端前作 PLDM 的 **6 个骤降至 1 个（$\lambda$）**；② 仅 **~15M 参数**、单卡 GPU 数小时可训，每帧仅 1 个 `[CLS]` Token（比 DINO-WM 少 **~200× Token**），CEM 完整规划仅需 **0.98 秒（提速 48×）**；③ 在固定 FLOPs 下 Push-T 达 **90% vs DINO-WM 13%**，常规评估 Push-T **96%**（超越含本体感知的 DINO-WM+prop 92%），并在物理量线性探针与违背预期（VoE）惊奇度检测中涌现清晰物理结构 |

---

## 1. 问题动机与范式定位

### 1.1 现有潜空间世界模型的“三难困境”
正如论文 Fig. 2 总结的范式谱系，此前构建潜空间世界模型被迫在三条各有缺陷的路线中妥协：
1. **任务绑定 / 重建依赖型（Dreamer / TD-MPC）**：依赖像素解码重建或特定任务奖励/本体状态监督，无法在纯离线、无奖励（reward-free）像素数据上学习通用任务无关的动力学；
2. **冻结基础编码器型（DINO-WM / V-JEPA 2-AC）**：通过冻结预训练视觉编码器（如 DINOv2 或 V-JEPA 2）规避表征坍塌，代价是放弃端到端针对环境动力学定制表征，且每帧携带 196–256 个 patch tokens 导致 MPC 滚动规划极其缓慢（DINO-WM 一次完整规划需 **47 秒**）；
3. **启发式防坍塌端到端型（EMA+SG / PLDM）**：I-JEPA/V-JEPA 依赖缺乏明确目标函数对应的 EMA + Stop-Gradient 启发式；而唯一端到端从像素学世界模型的 **PLDM** 依赖源自 VICReg 的 **7 项复合损失（6 个权重超参）**，调参复杂度高达 $O(n^6)$ 且极易训练崩溃。

### 1.2 LeWM 的突破：用统计检验（SIGReg）从理论根源消灭坍塌
基于 Balestriero & LeCun 的 **LeJEPA** 理论（arXiv:2511.08544），LeWM 指出防坍塌只需直接约束潜向量分布匹配**各向同性标准高斯分布 $\mathcal{N}(0, I_d)$**。借助 **Cramér-Wold 定理**，高维高斯检验可等价转化为对 $M$ 条随机单位方向上的一维投影执行经典 **Epps-Pulley 特征函数正态性检验**——即 **SIGReg（Sketched-Isotropic-Gaussian Regularizer）**。

这一数学工具令 LeWM 彻底抛弃 EMA、Stop-Gradient、队列对比、方差/协方差分解项与冻结预训练模型，**全网络梯度自由贯穿，仅凭 2 项损失、1 个有效权重超参 $\lambda$ 即可单卡稳定收敛**。

---

## 2. 整体架构拆解

![LeWorldModel 训练管线与 SIGReg 原理](../figures/lewm/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（LeWM 端到端训练架构：ViT 编码器将原始帧 $o_{1:T}$ 映射为单向量潜状态 $z_{1:T}$，因果预测器基于 $(z_t, a_t)$ 预测 $\hat{z}_{t+1}$；仅用 MSE 预测损失 + 随机一维投影 Epps-Pulley 正态性检验 SIGReg，无 EMA 与 Stop-Gradient）*

![潜空间世界模型范式对比矩阵](../figures/lewm/fig2_p2.png)
*原图来源：Paper Fig. 2, PDF 第 2 页（LeWM 与 PLDM、DINO-WM、Dreamer/TD-MPC 的特征矩阵对比：集端到端、像素输入、无重建、无奖励、单超参与理论可证防坍塌于一体）*

LeWM 整体仅 **~15M 参数**，结构极端紧凑：
1. **Encoder $z_t = \mathrm{enc}_\theta(o_t)$（~5M 参数）**：
   - 采用 **ViT-Tiny**（12 层、3 头、隐藏维 192、patch size 14，输入 $224\times 224$），**只提取最后一个 Transformer 层的 `[CLS]` Token**（单帧仅 **1 个向量**，对比 DINO-WM 每帧 196–256 个 patch tokens 压缩 ~200×！）；
   - **关键细节——BatchNorm Projector**：ViT 末层自带 LayerNorm，会将所有向量强制投影到超球面从而破坏标准高斯分布形态；因此 LeWM 在 `[CLS]` 后接一个带 **Batch Normalization** 的 1 层 MLP Projector，恢复无约束欧氏空间以便 SIGReg 生效。
2. **Action Encoder（`Embedder`）**：
   - `Conv1d(kernel=1)` + 两层 SiLU MLP，将连续动作（含 `frameskip` 拼接帧动作）映射至动作条件嵌入。
3. **Autoregressive Causal Predictor $\hat{z}_{t+1} = \mathrm{pred}_\phi(z_{\le t}, a_{\le t})$**：
   - 基于 **AdaLN-Zero 调制（`ConditionalBlock`，源自 DiT）** 的因果 Transformer，默认看 $N=3$ 帧历史（`history_size=3`），以动作嵌入 $c$ 生成 6 组 `(shift, scale, gate)` 调制自注意力与 FFN（末层零初始化），同样接一个匹配结构的 `pred_proj` 映射到潜空间输出 $\hat{z}_{t+1}$。

```mermaid
flowchart LR
    subgraph Train["端到端训练 (无 EMA / 无 Stop-Gradient / 仅 2 项损失)"]
        Obs["原始像素序列 o_{1:T}<br/>(224×224 RGB)"] --> ViT["ViT-Tiny Encoder (~5M)<br/>仅取 [CLS] Token (192 维)"]
        ViT --> Proj["Projector MLP + BatchNorm<br/>(解除 LayerNorm 球面约束)"]
        Proj --> Z["紧凑潜序列 z_{1:T} (B, T, 192)"]
        Act["连续动作 a_{1:T}"] --> AEnc["Action Embedder (Conv1d + SiLU MLP)"]
        Z & AEnc --> Pred["AR Causal Transformer Predictor<br/>(AdaLN-Zero ConditionalBlock, HS=3)"]
        Pred --> PProj["Pred Projector → ẑ_{2:T+1}"]
        Z & PProj --> MSE["L_pred = ||ẑ_{t+1} - z_{t+1}||_2²"]
        Z --> SIG["SIGReg(Z): 1024 随机单位方向投影<br/>Epps-Pulley 特征函数正态性检验"]
        MSE & SIG --> Total["L_LeWM = L_pred + λ·SIGReg (λ≈0.09~0.1)"]
    end

    subgraph Plan["推理期潜空间 CEM-MPC (<1 秒完成全规划)"]
        O1["初始帧 o_1 & 目标帧 o_g"] --> EncFix["冻结 Encoder → z_1, z_g"]
        EncFix --> Roll["自回归滚动 H 步 (仅单 Token 运算)"]
        Roll --> Cost["终端潜距离 C = ||ẑ_H - z_g||_2²"]
        Cost -->|CEM 迭代更新动作序列| Roll
    end
```

---

## 3. 核心算法与数学公式

### 3.1 仅由两项组成的 LeWM 总损失（无 EMA / 无 Stop-Gradient）
给定从离线无奖励数据集中采样的像素-动作片段 $(o_{1:T}, a_{1:T})$，编码得 $Z = [z_1, \dots, z_T] \in \mathbb{R}^{T\times B\times d}$，LeWM 的完整目标函数为（论文 Eq. 1–3）：
$$
\mathcal{L}_{\text{LeWM}}(\theta, \phi) = \underbrace{\|\hat{z}_{t+1} - z_{t+1}\|_2^2}_{\mathcal{L}_{\text{pred}}\text{ (Teacher-Forcing MSE)}} \;+\; \lambda \cdot \underbrace{\mathrm{SIGReg}(Z)}_{\text{防坍塌各向同性高斯正则}}
$$
**注意**：$\mathcal{L}_{\text{pred}}$ 中对 $z_{t+1}$ **完全不使用 `stop_gradient`**，梯度同时流向编码器与预测器。

### 3.2 SIGReg：基于 Cramér-Wold 定理与 Epps-Pulley 统计量的高斯正则
直接在 $d=192$ 维空间检验多维正态性存在维数灾难。**Cramér-Wold 定理**指出：随机向量 $Z \sim \mathcal{N}(0, I_d)$ 当且仅当对所有单位方向 $u \in \mathbb{S}^{d-1}$，其一维边缘投影 $h = u^\top Z \sim \mathcal{N}(0, 1)$。

SIGReg 在每步随机采样 $M=1024$ 个单位范数向量 $\{u^{(m)}\}_{m=1}^M \subset \mathbb{S}^{d-1}$，计算一维投影 $h^{(m)} = Z u^{(m)}$ 上的 **Epps-Pulley（1983）特征函数检验统计量** $T(h^{(m)})$（论文 Eq. 2 & 源码 `module.py: SIGReg`）：
$$
\mathrm{SIGReg}(Z) = \frac{1}{M}\sum_{m=1}^{M} T\big(h^{(m)}\big), \qquad T(h) = B \int_{0}^{3} \Big[\big(\hat{\psi}_{\text{Re}}(t) - \phi(t)\big)^2 + \hat{\psi}_{\text{Im}}(t)^2\Big] w(t)\, \mathrm{d}t
$$
其中：
- 标准正态分布的理论特征函数为纯实函数 $\phi(t) = \exp(-t^2/2)$；
- 批次经验特征函数的实部与虚部分别为 $\hat{\psi}_{\text{Re}}(t) = \frac{1}{B}\sum_{b=1}^{B}\cos(t h_b)$、$\hat{\psi}_{\text{Im}}(t) = \frac{1}{B}\sum_{b=1}^{B}\sin(t h_b)$；
- 积分在 $t \in [0, 3]$ 上用 `knots=17` 个节点的梯形法则加权窗口 $w(t)=\exp(-t^2/2)$ 数值计算。

**关键理论与工程优势**：
- **唯一有效超参 $\lambda$**：实验证明 $M$（投影数）和积分节点数 `knots` 对性能几乎不敏感，因此整个防坍塌体系只剩 $\lambda$（论文默认 $0.1$，仓库默认 `0.09`）一个标量超参，可用二分查找在 $O(\log n)$ 复杂度内完成调优（对比 PLDM 的 $O(n^6)$）；
- **单 GPU 极速计算**：无协方差矩阵求逆、无 SVD 分解，仅一次矩阵乘 `proj @ A` 与三角函数均值，计算复杂度 $O(B \cdot d \cdot M)$。

### 3.3 潜空间 CEM-MPC 规划与违背预期（VoE）惊奇度
- **目标匹配规划（论文 Eq. 4–5）**：给定初始帧 $o_1$ 与目标帧 $o_g$，编码为 $z_1, z_g$，使用 CEM（或梯度优化器 Adam）在固定视野 $H$ 内最小化终端潜状态 MSE 距离：
  $$a_{1:H}^* = \arg\min_{a_{1:H}} \|\hat{z}_H - z_g\|_2^2$$
  执行前 $K$ 个动作后滚动重规划（MPC）。
- **物理惊奇度（Violation-of-Expectation, VoE）**：定义每步预测误差 $s_t = \|\hat{z}_{t+1} - z_{t+1}\|_2^2$ 为惊奇度信号，用于定量检测违反物理连续性的异常事件（如物体瞬间瞬移 vs 仅表面颜色突变）。

---

## 4. 源码深度剖析

`open_repos/WM/le-wm/` 是全部 8 个开源仓库中**最简洁、可读性最高**的代码库（核心代码仅 **5 个 Python 文件**，基于 PyTorch Lightning + `stable_pretraining` + `stable_worldmodel`）：

```text
open_repos/WM/le-wm/
├── module.py             # 核心构件：SIGReg (25行!), ConditionalBlock (AdaLN-Zero), ARPredictor, Embedder, MLP
├── jepa.py               # JEPA 模型主体：encode(), predict(), rollout(), criterion(), get_cost()
├── train.py              # lejepa_forward() 两项损失前向 + Hydra/Lightning 训练管线
├── eval.py               # 离线世界环境加载 + CEM/Adam 潜空间规划评估主脚本
├── utils.py              # 图像预处理、列归一化器与 SaveCkptCallback
└── config/
    ├── train/lewm.yaml   # 默认配置：img_size=224, embed_dim=192, history_size=3, lr=5e-5, sigreg.weight=0.09
    └── eval/             # pusht.yaml, cube.yaml, reacher.yaml, tworoom.yaml, solver/{cem,adam}.yaml
```

### 核心代码逐行验证
1. **25 行完整实现 SIGReg（`module.py: SIGReg`）**：
   ```python
   class SIGReg(torch.nn.Module):
       def __init__(self, knots=17, num_proj=1024):
           super().__init__()
           self.num_proj = num_proj
           t = torch.linspace(0, 3, knots, dtype=torch.float32)
           dt = 3 / (knots - 1)
           weights = torch.full((knots,), 2 * dt, dtype=torch.float32)
           weights[[0, -1]] = dt
           window = torch.exp(-t.square() / 2.0)
           self.register_buffer("t", t)
           self.register_buffer("phi", window)
           self.register_buffer("weights", weights * window)

       def forward(self, proj):  # proj: (T, B, D)
           A = torch.randn(proj.size(-1), self.num_proj, device=proj.device)
           A = A.div_(A.norm(p=2, dim=0))
           x_t = (proj @ A).unsqueeze(-1) * self.t
           err = (x_t.cos().mean(-3) - self.phi).square() + x_t.sin().mean(-3).square()
           statistic = (err @ self.weights) * proj.size(-2)
           return statistic.mean()
   ```
   清晰可见：在 `train.py` 中传入 `emb.transpose(0, 1)`（即 `(T, B, D)`），`mean(-3)` 实际沿 `B` 维对每个时间步与每条随机投影分别计算批次经验特征函数，再乘以梯形权重与批大小 $B$，最后跨时间步与 1024 条投影取均值。
2. **极简两项损失训练入口（`train.py: lejepa_forward`）**：
   ```python
   output = self.model.encode(batch)
   emb, act_emb = output["emb"], output["act_emb"]
   ctx_emb, ctx_act = emb[:, :ctx_len], act_emb[:, :ctx_len]
   tgt_emb = emb[:, n_preds:]
   pred_emb = self.model.predict(ctx_emb, ctx_act)
   output["pred_loss"] = (pred_emb - tgt_emb).pow(2).mean()
   output["sigreg_loss"] = self.sigreg(emb.transpose(0, 1))
   output["loss"] = output["pred_loss"] + lambd * output["sigreg_loss"]
   ```
   没有任何 target encoder、没有任何 `.detach()`、没有任何队列或负样本——这正是论文声称“零启发式端到端 JEPA”的源码铁证。
3. **AdaLN-Zero 因果预测器与批量并行滚动（`module.py: ConditionalBlock` & `jepa.py: JEPA.rollout`）**：
   - `ConditionalBlock` 将 `adaLN_modulation[-1]` 权重和偏置初始化为 0，确保训练初期残差块等价于恒等映射；`Attention` 直接调用 PyTorch 原生 FlashAttention `F.scaled_dot_product_attention(..., is_causal=True)`。
   - `JEPA.rollout(info, action_sequence, history_size=3)` 将 batch 维 `B` 与 CEM 候选样本维 `S` 展平为 `B*S` 并行展开；由于每帧仅 1 个 192 维向量且滑动窗口 `HS=3`，`B*S` 条候选轨迹在 GPU 上只需一次极小的 `(BS, 3, 192)` 矩阵运算即可推演一步——这就是规划速度比 DINO-WM 快 **48×** 的底层根源！

---

## 5. 实验结果与关键消融

### 5.1 跨 2D/3D 连续控制基准的规划性能与速度（Paper Fig. 3 & Fig. 6）
| 方法 | 范式 | Two-Room (2D 导航) | Reacher (2D 臂) | Push-T (2D 操作) | OGBench-Cube (3D 机械臂) | 完整规划耗时 | Push-T / Cube (同 FLOPs 预算) |
|---|---|---:|---:|---:|---:|---:|---:|
| Random | 随机策略 | 0% | 10% | 2% | 48% | — | — |
| GCBC / GCIQL / GCIVL | 离线目标条件 BC/RL | 100% / 100% / 100% | — | 75% / 20% / 33% | 64% / 56% / 48% | — | — |
| PLDM | 端到端像素 JEPA (7项损失/6超参) | 97% | 78% | 78% | 65% | ~秒级 | — |
| DINO-WM (pixels-only) | 冻结 DINOv2 (200× Token) | 100% | 79% | 74% | **86%** | 47.0 s | 13% / 48% |
| DINO-WM + prop | 冻结 DINOv2 + 本体感知 | **100%** | — | 92% | — | ~47 s | — |
| **LeWM (pixels-only)** | **15M 端到端 SIGReg JEPA (1超参)** | 87% | **86%** | **96%** | 74% | **0.98 s (48×)** | **90% / 74%** |

**结果深读**：
- **纯像素反超本体感知基线**：在经典机器人基准 Push-T 上，纯像素输入的 LeWM 达到 **96%**，不仅远超纯像素 DINO-WM（74%）与 PLDM（78%），甚至超越额外接入本体状态的 DINO-WM+prop（92%）；
- **固定算力预算碾压**：在相同 FLOPs 约束下，因 Token 数量少 ~200×，LeWM 可在同等计算内搜索远更充分的 CEM 计划，Push-T 成功率 **90% vs 13%**，OGBench-Cube **74% vs 48%**；
- **反常低分揭示理论边界**：在最简单的 **Two-Room** 上 LeWM（87%）反而不如 PLDM（97%）与 DINO-WM（100%）。作者坦承这是因为 Two-Room 数据多样性与内禀维数极低，强迫高维潜空间去贴合各向同性高斯先验反而拉散了低维流形结构。

### 5.2 潜空间物理结构探针、轨迹拉直与 VoE 惊奇度（Paper Table 1 & Fig. 8）
- **Push-T 物理量探针（Linear / MLP MSE ↓ & Pearson $r$ ↑）**：
  - **Agent Location**：LeWM 线性探针 MSE **0.052**（远优于 PLDM 0.090 与 DINO-WM 1.888），MLP 达 **0.004 ($r=0.998$)**；
  - **Block Location**：LeWM MLP MSE **0.001 ($r=0.999$)**，超越 DINO-WM（0.002）与 PLDM（0.011）；
  - **Block Angle**：LeWM 线性 0.187 / MLP 0.021（大幅优于 PLDM 的 0.446 / 0.056，接近在 1.24 亿图预训练的 DINOv2）。
- **自发时序轨迹拉直（Temporal Straightening）**：尽管没有任何显式平滑正则项，LeWM 的潜空间轨迹在训练过程中自发变得比显式加入时序平滑损失的 PLDM 更直，这与神经科学中的“感知拉直假说”高度吻合，也是其长视野规划稳定的隐性原因。
- **Violation-of-Expectation（VoE，Paper Fig. 8）**：在 Two-Room、Push-T、OGBench-Cube 上，面对**物体瞬移（物理违规）**，LeWM 预测误差立即爆发显著尖峰（paired t-test, $p < 0.01$）；而面对**物体颜色突变（仅视觉外观扰动）**，误差变化微弱且不显著——证明 LeWM 真正捕获了**物理动力学而非浅层像素外观**。

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 端到端像素训练 | 损失项/超参数量 | 单帧 Token 数 | 防坍塌机制 | 规划耗时与典型场景 |
|---|---|---|---|---|---|---|
| **SIGReg 端到端 JEPA** | **LeWorldModel (LeWM)** | 是（15M, 单卡数小时） | **2 项损失 / 1 个超参 ($\lambda$)** | **1 (`[CLS]`, 192d)** | **SIGReg（理论可证高斯正则）** | **0.98s**；2D/3D 无奖励离线像素控制、物理惊奇度检测 |
| **VICReg 端到端 JEPA** | **PLDM** | 是 | 7 项损失 / 6 个超参 ($O(n^6)$) | 紧凑向量 | 方差+协方差+时序平滑等启发式 | ~秒级；极易因超参敏感而坍塌 |
| **冻结基础模型 JEPA** | **DINO-WM / V-JEPA 2-AC** | 否（冻结预训练编码器） | 1–2 项（仅训预测器） | **196–256 patches** | 冻结外部预训练权重 / EMA+SG | 16s–47s；擅长开放世界零样本真机抓放与复杂 3D 视觉 |
| **Decoder-Free 隐式 MBRL** | **TD-MPC2** | 是（强依赖奖励+TD） | 4 项（潜一致性+奖励+Q+策略） | 1（512d SimNorm） | SimNorm 单纯形 + 奖励/Q 监督 | 毫秒级 MPPI；高维连续控制，但依赖奖励 |
| **生成式隐空间/像素 MBRL** | **DreamerV3 / DIAMOND** | 是（含像素重建/去噪） | 重建/去噪 + KL + RL | 离散状态 / 完整图像 | 像素重建锚定表征 | 依赖奖励与大量像素生成算力 |
| **流式交互视频 WM** | **Dreamer 4 / Cosmos / Matrix-Game 3** | 分阶段（Tokenizer + Diffusion） | 扩散/Shortcut 损失 | 256–数千时空 Token | 像素/VAE 重建与去噪 | 面向高清视觉仿真与复杂交互，难以轻量单卡数小时训练 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **极低内禀维数环境的先验失配**：在 Two-Room 等状态流形维度远小于嵌入维度（192 维）的极简环境中，SIGReg 强行将低维数据撑满各向同性高斯球会轻微损及几何保真度；
2. **复杂 3D 视觉与细粒度姿态瓶颈**：在视觉更复杂的 3D OGBench-Cube 上，仅从单环境数据从零训练的 5M ViT-Tiny 仍略逊于拥有 1.24 亿图预训练先验的 DINO-WM（74% vs 86%），事后解码可视化（Paper Fig. 7）也显示末端执行器精细转角未能完全保留；
3. **尚未在真实物理机器人与多任务互联网视频上验证**：当前实验局限在 4 个中小规模仿真环境（15M 参数），SIGReg 在十亿参数级异构多任务视频与真机带噪相机下的 Scaling 行为仍有待验证；
4. **单 `[CLS]` Token 的多物体表达上限**：面对桌面数十个独立运动物体的复杂场景，单个 192 维向量可能遭遇信息瓶颈，未来需与对象中心表征（如 Causal-JEPA）或适度多 Token 结合。

### 7.2 实践启示
- **SIGReg 是 JEPA 工程落地的重大减负突破**：25 行代码无 EMA、无 Stop-Gradient、无协方差求逆即可保证防坍塌，强烈建议作为新一代自监督潜世界模型与 WAM 隐表征分支的标准正则项；
- **警惕 LayerNorm 与高斯正则的隐性冲突**：源码中专门在 ViT 末层 LayerNorm 后附加 `MLP + BatchNorm` Projector，这是一条极易踩坑的架构细节——若直接对 LayerNorm 输出施加 SIGReg，球面几何约束将与各向同性高斯目标剧烈对抗；
- **Token 预算决定 MPC 实时上限**：从 256 个空间 Patch 压缩到 1 个 `[CLS]` Token 带来 48× 规划提速；在实时具身规划中，“高维稠密特征用于感知理解，极紧凑高斯潜向量用于高速前向滚动”是最具潜力的分层世界模型设计（呼应同期 H-JEPA 路线）。

### 7.3 完整参考文献
1. Maes, L., Le Lidec, Q., Scieur, D., LeCun, Y., & Balestriero, R. (2026). *LeWorldModel: Stable End-to-End Joint-Embedding Predictive Architecture from Pixels*. arXiv:2603.19312. Code: `https://github.com/lucas-maes/le-wm`.
2. Balestriero, R., & LeCun, Y. (2025). *LeJEPA: Provable and Scalable Self-Supervised Learning Without the Heuristics*. arXiv:2511.08544.
3. Epps, T. W., & Pulley, L. B. (1983). *A test for normality based on the empirical characteristic function*. *Biometrika*, 70(3), 723–726.
4. Zhou, G., Pan, H., LeCun, Y., & Pinto, L. (2025). *DINO-WM: World Models on Pre-trained Visual Features Enable Zero-shot Planning*. ICML 2025.
5. Sobal, V., Zhang, W., Cho, K., Balestriero, R., Rudner, T. G. J., & LeCun, Y. (2025). *Learning from Reward-Free Offline Data: A Case for Planning with Latent Dynamics Models* (PLDM). arXiv:2502.14819.
6. Assran, M., et al. (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. arXiv:2506.09985.

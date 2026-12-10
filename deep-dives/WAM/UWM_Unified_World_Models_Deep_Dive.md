# UWM（Unified World Models）深度技术解析：独立双时间步统一视频-动作扩散模型

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *Unified World Models: Coupling Video and Action Diffusion for Pretraining on Large Robotic Datasets*（arXiv:2504.02792，RSS 2025，2025-04-03） |
| **开源仓库** | [`WEIRDLabUW/unified-world-model`](https://github.com/WEIRDLabUW/unified-world-model)（本地：`open_repos/WAM/unified-world-model`） |
| **社区热度（2026-12）** | **259 Stars** / 21 Forks（开源 WAM 奠基性原型代表作） |
| **研发机构** | University of Washington (WEIRD Lab) & Toyota Research Institute (TRI)（Chuning Zhu, Raymond Yu, Siyuan Feng, Benjamin Burchfiel, Paarth Shah, Abhishek Gupta） |
| **模型底座与规模** | **自研统一 AdaLN-DiT（`DualNoisePredictionNet`，12 层，768 维，12 头，8 个可学习 Register Tokens）** + 冻结 SDXL VAE（图像隐空间 28×28×4）+ ResNet-18 观测条件编码器，从头预训练 |
| **范式定位** | **UniDiffuser 风格独立双时间步联合扩散 WAM** —— 通过分别控制动作扩散时间步 $t_a$ 与未来观测扩散时间步 $t_{o'}$，在单一 Transformer 内无缝切换**策略、前向动力学、逆动力学、视频预测、联合采样**五种推理模式 |
| **核心贡献** | 1. **独立模态扩散时间步（Independent Modality Timesteps）**：打破 PAD 等耦合单时间步扩散的局限，将 $p(a \mid o)$、$p(o' \mid o, a)$、$p(a \mid o, o')$ 与 $p(o' \mid o)$ 统一在单一去噪分数网络中；<br>2. **原生兼容无动作视频共训（Action-Free Video Co-training）**：对无动作标注视频只需将动作时间步固定为最大噪声 $t_a = T$（噪声掩码边缘化），无需设计特殊 Mask Token 或两阶段流程即可直接吸收互联网/无标注机器人视频；<br>3. **多模态中介 Register Tokens**：在动作 token 与视频 patch token 之间引入可学习且最终丢弃的 Register Tokens，为异质模态特征交换提供“中转缓冲池”；<br>4. 在 DROID 真机 5 任务、严苛 OOD 场景（光照/背景/杂物干扰）及 LIBERO-90 $\to$ LIBERO-10 迁移评测中全面超越 Diffusion Policy、GR-1 与 PAD。 |

---

## 1. 问题动机与范式定位

### 1.1 模仿学习的“数据墙”与四大模型的长期割裂

在 UWM 提出的 2025 年初，机器人策略学习面临两重割裂：
1. **数据利用效率低**：纯行为克隆（Behavior Cloning / Diffusion Policy）只拟合 $p(a \mid o)$，丢弃了轨迹中蕴含的丰富物理演化信息 $(o, a \to o')$，且完全无法利用互联网或无动作标注的海量视频数据 $\mathcal{D}_{\text{af}} = \{(o_i, o_{i+1})\}$；
2. **四类具身基础模型长期各自为战**：
   - 策略（Policy）：$p(a \mid o)$
   - 前向动力学世界模型（Forward Dynamics）：$p(o' \mid o, a)$
   - 逆动力学模型（Inverse Dynamics）：$p(a \mid o, o')$
   - 视频预测模型（Video Prediction）：$p(o' \mid o)$

即便像 PAD（Prediction with Action Diffusion）尝试做联合扩散，它仍采用**单一共享时间步 $t$** 同步加噪视频与动作，这带来两个致命缺陷：（a）推理期只能联合生成，无法单独把动作设为干净条件去推演前向动力学，也难以直接边缘化未来图像做快速策略采样；（b）必须靠外部可学习 `[MASK]` token 拼接无动作视频，破坏了扩散过程本身的概率一致性。

### 1.2 范式定位：数学最纯粹的“一模型四用”统一扩散 WAM

受多模态图像-文本扩散模型 **UniDiffuser**（Bao et al., 2023）启发，UWM 成为机器人领域**最早将独立双扩散时间步系统引入视频-动作联合建模的里程碑工作**（后续 2025-12 的 Motus、2026-02 的 DreamZero-Flash 解耦噪声调度皆承袭这一思想脉络）：
- **耦合方式**：单 DiT 端到端联合去噪，但通过独立时间步 $(t_a, t_{o'})$ 在概率层面完整覆盖联合、条件与边缘分布；
- **推理期预测策略**：**按需切换！** 在常规策略执行时，UWM 设定 $t_{o'} = T$（输入纯高斯噪声作为未来观测占位）直接采样边缘策略 $p(a \mid o)$，**无需真的去噪未来视频**；当需要仿真推演、轨迹跟踪或可视化验证时，又可瞬间切换为前向动力学 $p(o' \mid o, a)$ 或逆动力学 $p(a \mid o, o')$。

---

## 2. 整体架构拆解

### 2.1 论文原图：一模型四用与训推管线

![UWM Overview](../figures/uwm/fig1_p2.png)
> *原图来源：Paper Fig. 1, PDF 第 2 页 —— UWM 核心理念：在统一 Diffusion Transformer 中用独立时间步 $t_a$ 和 $t_{o'}$ 控制动作扩散与视频扩散，单一模型同时具备策略、前向动力学、逆动力学与视频预测四种能力。*

![UWM Training and Inference Pipeline](../figures/uwm/fig2_p4.png)
> *原图来源：Paper Fig. 2, PDF 第 4 页 —— 左：机器人有动作数据随机独立采样 $(t_a, t_{o'})$，无动作视频数据令 $t_a = T$ 自动边缘化动作；右：推理期令 $t_{o'} = T$ 做边缘策略推理，或令 $t_{o'} = 0$ 输入干净目标帧做逆动力学推理。*

### 2.2 统一 Transformer 与五种推理模式数据流（Mermaid）

```mermaid
flowchart TB
    subgraph Cond["全局条件编码 (Global Condition via AdaLN)"]
        CurrObs["当前多视角历史帧 o<br/>(n_c views x h_o frames)"] --> ResNet["ResNet-18 视觉编码器<br/>(+ 可选语言嵌入)"]
        Ta["动作扩散时间步 t_a"] --> DualT["DualTimestepEncoder<br/>(共享 SinusoidalPosEmb -> Concat -> Mish MLP)"]
        To["未来视频扩散时间步 t_o'"] --> DualT
        ResNet --> ConcatC["拼接条件向量 cond<br/>注入每层 AdaLN (scale, shift, gate)"]
        DualT --> ConcatC
    end

    subgraph Tokens["统一序列 Token (Concat + pos_embed)"]
        ActIn["加噪动作块 a_{t_a}<br/>(B, action_len, action_dim)"] --> ActEnc["Action Encoder MLP (Mish)"]
        NextObs["未来多视角帧 o'"] --> SDXL["冻结 SDXL VAE<br/>(224x224x3 -> 28x28x4)"] --> NoiseO["加噪 o'_{t_o'}"] --> Patch3D["MultiViewVideoPatchifier<br/>(Conv3d patch=(2,4,4))"]
        Reg["8 个可学习 Register Tokens<br/>(跨模态信息交换中介, 输出丢弃)"]
    end

    subgraph DiT["DualNoisePredictionNet (12 Layers AdaLNAttentionBlock)"]
        Blocks["Multi-Head Self-Attn + AdaLN + FFN x 12<br/>+ AdaLNFinalLayer"]
        ActDec["Action Decoder MLP -> ε_a"]
        ObsDec["Linear Unpatchify -> ε_o'"]
    end

    subgraph Modes["通过控制 (t_a, t_o') 瞬时切换 5 种推理模式 (DDIM)"]
        M1["Policy p(a|o): t_o'=T (纯噪), t_a: T->0"]
        M2["Video Pred p(o'|o): t_a=T (纯噪), t_o': T->0"]
        M3["Forward Dyn p(o'|o,a): t_a=0 (干净a), t_o': T->0"]
        M4["Inverse Dyn p(a|o,o'): t_o'=0 (干净o'), t_a: T->0"]
        M5["Joint p(a,o'|o): t_a = t_o' 同步 T->0"]
    end

    ActEnc --> Blocks
    Patch3D --> Blocks
    Reg --> Blocks
    ConcatC --> Blocks
    Blocks --> ActDec --> Modes
    Blocks --> ObsDec --> Modes
```

### 2.3 架构设计亮点剖析

1. **双路视觉路径解耦（ResNet-18 条件 vs SDXL VAE 生成）**：当前观测 $o$ 用轻量可微的 ResNet-18 编码为紧凑全局条件向量（通过 AdaLN 调制全网）；而待预测的未来多视角帧 $o'$ 用冻结 SDXL VAE 压缩至 $(28, 28, 4)$ 隐空间后再经 3D 卷积 `MultiViewVideoPatchifier` 切分为时空 patch，大幅降低了自注意力序列长度。
2. **Register Tokens 作为异质模态“通信总线”**：作者敏锐指出，在普通 DiT 中，动作 token 和图像 patch token 在输出端都要回归各自的噪声，没有冗余自由度用来传递跨模态语义；引入 8 个在最终解码前丢弃的 `self.registers` 后，两类模态可以将中间因果状态暂存其中并在深层按需取回。

---

## 3. 核心算法与数学公式

### 3.1 独立双时间步去噪分数匹配目标（Paper Eq. 1）

给定转移样本 $(o, a, o') \sim \mathcal{D}$，**独立均匀采样**动作扩散时间步 $t_a \sim \mathcal{U}(0, T)$ 与未来观测扩散时间步 $t_{o'} \sim \mathcal{U}(0, T)$，按标准 DDPM 前向过程分别加噪：

$$a_{t_a} = \sqrt{\bar{\alpha}_{t_a}}\, a + \sqrt{1 - \bar{\alpha}_{t_a}}\, \epsilon_a, \qquad o'_{t_{o'}} = \sqrt{\bar{\alpha}_{t_{o'}}}\, o' + \sqrt{1 - \bar{\alpha}_{t_{o'}}}\, \epsilon_{o'}$$

统一去噪网络 $s_\theta(o, a_{t_a}, o'_{t_{o'}}, t_a, t_{o'}) = (\epsilon_\theta^a, \epsilon_\theta^{o'})$ 优化双模态噪声预测损失：

$$\mathcal{L}(\theta) = \mathbb{E}_{(o, a, o') \sim \mathcal{D},\; t_a, t_{o'} \sim \mathcal{U}(0, T),\; \epsilon_a, \epsilon_{o'} \sim \mathcal{N}(0, I)}\Bigl[\, w_a \bigl\|\epsilon_\theta^a - \epsilon_a\bigr\|_2^2 + w_{o'} \bigl\|\epsilon_\theta^{o'} - \epsilon_{o'}\bigr\|_2^2 \,\Bigr]$$

### 3.2 数学统一的四大条件/边缘分布推理（Paper Eq. 2–5）

由于在极限时间步 $t = T$ 时，加噪变量几乎完全退化为与数据无关的各向同性高斯噪声（$\bar{\alpha}_T \approx 0$），因此令某一模态时间步等于 $T$ 等价于在条件期望中将该模态**积分边缘化（Marginalization）**；令时间步等于 $0$ 并喂入干净真值则等价于**精确条件化（Conditioning）**：

| 推理任务 | 目标分布 | 固定时间步与输入 | 反向 DDIM 迭代变量 | 对应源码方法（`uwm.py`） |
|---|---|---|---|---|
| **策略（Policy）** | $p(a \mid o)$ | $t_{o'} = T,\; o'_T \sim \mathcal{N}(0, I)$ | $t_a: T \to 1$ 更新 $a_t$ | `sample_marginal_action()` |
| **视频预测（Video Pred）** | $p(o' \mid o)$ | $t_a = T,\; a_T \sim \mathcal{N}(0, I)$ | $t_{o'}: T \to 1$ 更新 $o'_t$ | `sample_marginal_next_obs()` |
| **前向动力学（Forward Dyn）** | $p(o' \mid o, a)$ | $t_a = 0,\; a_0 = a$（干净动作） | $t_{o'}: T \to 1$ 更新 $o'_t$ | `sample_forward_dynamics()` |
| **逆动力学（Inverse Dyn）** | $p(a \mid o, o')$ | $t_{o'} = 0,\; o'_0 = o'$（干净目标帧） | $t_a: T \to 1$ 更新 $a_t$ | `sample_inverse_dynamics()` |
| **联合采样（Joint）** | $p(a, o' \mid o)$ | 无固定 | $t_a = t_{o'}: T \to 1$ 同步更新 | `sample_joint()` |

### 3.3 无动作视频共训机制（Action-Free Video Co-training）

对于缺少动作标注的视频样本 $(o, o') \in \mathcal{D}_{\text{af}}$（如人类视频或剥离动作的第三方机器人视频），无需引入任何新 token 或改变网络拓扑：只需将缺失动作样本的布尔掩码 `action_mask` 置为 `False`，强行令其动作扩散时间步 $t_a = T - 1$（纯噪声占位），同时随机采样 $t_{o'} \sim \mathcal{U}(0, T)$ 训练视觉动力学分支！这使得动作有标签数据与无动作视频数据在同一个最小化目标与特征空间中无缝共生。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/unified-world-model/`）

```text
open_repos/WAM/unified-world-model/
├── configs/
│   ├── model/{uwm, dp, pad, gr1}.yaml        # UWM 与三大对照基线的统一 Hydra 模型配置
│   ├── dataset/{droid, droid_mixture, droid_webvideo, libero_90, ...}.yaml
│   └── {train, finetune}_{uwm, dp, pad, gr1}*.yaml
├── models/
│   ├── common/
│   │   ├── adaln_attention.py                # AdaLNAttentionBlock / AdaLNFinalLayer (DiT-style)
│   │   ├── vision.py / language.py / utils.py
│   ├── uwm/
│   │   ├── uwm.py                            # [核心] UnifiedWorldModel / DualNoisePredictionNet / DualTimestepEncoder / MultiViewVideoPatchifier
│   │   └── obs_encoder.py                    # UWMObservationEncoder (ResNet-18 + SDXL VAE)
│   ├── dp/ / gr1/ / pad/                     # 公平对照实现 (Diffusion Policy / GR-1 / PAD)
├── datasets/
│   ├── droid/ / robomimic/ / webvideo/       # 多源机器人与无动作 Web 视频数据集
│   └── utils/mixture.py                      # 机器人+无动作视频混合采样器
└── experiments/uwm/
    ├── train.py                              # [核心] DDP 训练循环、process_batch、5 模式联合验证 eval_one_epoch
    ├── train_webvideo.py                     # 含无动作视频混训入口
    ├── eval_droid.py / eval_robomimic.py     # 真机与仿真策略评测
    └── ablate_forward_dynamics.py / ablate_inverse_dynamics.py
```

### 4.2 核心代码链路逐行剖析

#### (1) 双时间步编码与 DiT 前向：`DualNoisePredictionNet.forward()`
位于 `models/uwm/uwm.py`（L79–215）：
- `DualTimestepEncoder` 使用同一个 `SinusoidalPosEmb(512)` 分别编码 `action_t` 和 `next_obs_t`，拼接成 1024 维后经 `Linear -> Mish -> Linear` 压回 512 维 `temb`；
- 将 `action_embed`、`next_obs_embed`（`MultiViewVideoPatchifier` 输出）与扩展后的 `self.registers`（默认 8 个）沿序列维拼接，加上可学习 `self.pos_embed`，并以 `cond = torch.cat((global_cond, temb), dim=-1)` 驱动 12 层零初始化 AdaLN 调制的 `AdaLNAttentionBlock`；
- 输出切片 `self.action_inds` 与 `self.next_obs_inds` 分别解码动作噪声和未来隐帧噪声，自动丢弃尾部 8 个 Register token。

#### (2) 训练与无动作掩码实现：`UnifiedWorldModel.forward()`
位于 `models/uwm/uwm.py`（L278–320）：
```python
action_t = torch.randint(low=0, high=self.num_train_steps, size=(batch_size,), device=device).long()
if action_mask is not None:
    action_t[~action_mask] = self.num_train_steps - 1   # 无动作样本强制设为最大噪声步 T-1！
noisy_action = self.noise_scheduler.add_noise(action, action_noise, action_t)
```
默认 `num_train_steps = 100`，`DDIMScheduler(beta_schedule="squaredcos_cap_v2", clip_sample=True)`，推理步数仅 `num_inference_steps = 10` 步，计算非常轻量。*（代码审读细节：`uwm.py` 第 308 行对所有样本计算 `action_loss = F.mse_loss(action_noise_pred, action_noise)`，对于 `action_t = T-1` 的无动作样本，因 `noisy_action` 几乎就是纯 `action_noise`，其回归目标本身近似恒等映射，而真正驱动表征更新的是同批次的 `dynamics_loss`。）*

#### (3) 五种推理模式一键切换：`UnifiedWorldModel.sample_*()`
位于 `models/uwm/uwm.py`（L322–432）：
- `sample()` 默认调用 `sample_marginal_action()`（策略模式）：设 `next_obs_t = self.noise_scheduler.timesteps[0]`（最大噪声步），仅对 `action_sample` 执行 10 步 DDIM 去噪——**推理期不需要真的去噪出未来视频**；
- `sample_forward_dynamics(obs_dict, action)` 将 `action_t = self.noise_scheduler.timesteps[-1]`（最小时间步）并传入真实动作，仅对 `next_obs_sample` 执行 DDIM；
- `sample_inverse_dynamics(obs_dict, next_obs_dict)` 将 `next_obs_t = self.noise_scheduler.timesteps[-1]` 并传入目标观测隐帧，仅对 `action_sample` 执行 DDIM；
- `experiments/uwm/train.py` 的 `eval_one_epoch()` 在每次验证时同时记录 `action_mse_marginal`、`action_mse_joint`、`action_mse_inv` 与 `image_mse_marginal`、`image_mse_joint`、`image_mse_forward` 六项全维度指标！

---

## 5. 实验结果与关键消融

### 5.1 真机 DROID 五任务（Pretrain vs 无动作视频 Co-train，Paper Table I）

在 2,000 条 DROID 轨迹预训练 + 额外 2,000 条**剥离动作标签的纯视频**共训后，微调至 5 项真机 Franka 任务（含柔性挂毛巾与长程电饭煲煮饭）：

| 方法 | Stack-Bowls (ID / OOD) | Block-Cabinet (ID / OOD) | Paper-Towel (ID / OOD) | Hang-Towel (ID / OOD) | Rice-Cooker (ID) |
|---|---|---|---|---|---|
| Diffusion Policy (Pretrain) | 0.48 / 0.36 | 0.60 / 0.26 | 0.52 / 0.48 | 0.64 / 0.28 | 0.35 |
| PAD (Pretrain / Cotrain) | 0.08→0.20 / 0.08→0.12 | 0.00→0.00 / 0.00→0.00 | 0.42→0.42 / 0.34→0.44 | 0.52→0.54 / 0.30→0.38 | 0.00→0.00 |
| GR-1 (Pretrain / Cotrain) | 0.66→0.62 / 0.48→0.38 | 0.66→0.74 / 0.44→0.64 | 0.60→0.46 / 0.60→0.46 | 0.66→0.66 / 0.48→0.44 | 0.40→0.25 |
| **UWM (Pretrain)** | **0.86 / 0.76** | **0.76 / 0.60** | **0.78 / 0.78** | **0.82 / 0.64** | **0.60** |
| **UWM (+无动作视频 Cotrain)** | **0.92 / 0.84** | **0.84 / 0.72** | **0.86 / 0.84** | **0.86 / 0.76** | **0.65** |

*核心发现*：
- 相比耦合单时间步的 **PAD**（多个任务崩溃至 0.00）和确定性 L2 回归的 **GR-1**（混入无动作视频后在 3 个任务上反而**负迁移掉点**），**UWM 在全部 5 项任务的 ID 与 OOD 场景下均实现一致的正向视频共训增益**（OOD 提升尤为显著，+6% 至 +12%）！

### 5.2 严苛 OOD 鲁棒性、LIBERO 迁移与逆动力学轨迹跟踪（Paper Tables II–IV）

1. **严苛 OOD 分类测试（Paper Table IV，6 类干扰：静态/迪厅灯光 L1/L2、换背景/桌面 B1/B2、大/小杂物 C1/C2，共 30 trials）**：
   - **Stack-Bowls**：DP 12/30 (40%) $\to$ UWM (Pre) 15/30 (50%) $\to$ **UWM (Cotrain) 21/30 (70%)**；
   - **Block-Cabinet**：DP 6/30 (20%) $\to$ UWM (Pre) 8/30 (26.7%) $\to$ **UWM (Cotrain) 15/30 (50%)**（在极端迪厅灯光 L2 下，DP 与纯预训练 UWM 均为 0/5，无动作视频共训 UWM 达到 **4/5**）。
2. **LIBERO-90 预训练 $\to$ LIBERO-10 分布偏移微调（Paper Table II，5 项任务均值）**：
   - **UWM：0.79 ± 0.11**（Book-Caddy 0.91、Soup-Cheese 0.93、Bowl-Drawer 0.80） vs DP 0.71、GR-1 0.58、PAD 0.57。
3. **逆动力学模式轨迹保真度（Paper Table III）**：在严格限定与参考轨迹等长的时间预算下，用 UWM 切换到 **Inverse Dynamics 模式**跟踪参考视频帧的成功率显著高于普通 Policy 模式（Book-Caddy **0.65 vs 0.47**，Soup-Cheese **0.55 vs 0.26**），证明同一权重切实习得了精确的视觉-动作因果逆映射。
4. **缩放性对比（Paper Fig. 10）**：从头在单任务上训练时 UWM 与 DP 持平，但一旦引入大规模多任务预训练，UWM 的缩放收益远高于 DP。

---

## 6. 同类 WAM 横向对比

| 模型 | 核心底座与规模 | 扩散/生成机制 | 无动作视频吸收方式 | 推理期模式灵活性 | 代表性能与历史定位 |
|---|---|---|---|---|---|
| **UWM** (UW/TRI, 2025-04) | 自建 12 层 AdaLN-DiT + ResNet-18 + SDXL VAE | **独立双时间步 DDPM/DDIM $(t_a, t_{o'})$** | 令 $t_a = T$ 噪声掩码边缘化 | **5 模式自由切换**（Policy/FD/IDM/Video/Joint） | 奠定“独立双时间步统一 WAM”范式；DROID OOD 全面超越 DP/GR-1/PAD |
| **Motus** (Tsinghua, 2025-12) | 3-Expert MoT (Qwen3-VL + Wan2.2-5B + Action, 8B) | **UniDiffuser 独立双流匹配时间步** + 潜动作预训练 | 潜动作（Optical Flow）+ 独立视频流 | 联合/策略/世界模型/逆动力学 | 将 UWM 理念与大型预训练 VLM+视频基座结合，RoboTwin 88.7% |
| **Cosmos Policy** (NVlabs, 2026-01) | Cosmos-Predict2-2B（零改造） | 隐帧注入 + EDM 扩散（条件掩码切换） | 可直接训练纯视频预测 | Policy / WM / Value / Best-of-N | 依托 2B 视频先验，RoboCasa 67.1%（UWM 60.8%） |
| **DreamZero** (NVIDIA, 2026-02) | Wan2.1-I2V-14B | 块级 AR 流匹配（Flash 版借鉴独立解耦噪声） | `has_real_action=0` 仅算视频损失 | 块级联合 AR（含真实观测 KV 替换） | 14B 规模零样本未见动词泛化 |
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-5B + ActionDiT-1B (MoT) | 结构化单向隔离掩码流匹配 | 视频专家端正常算 $\mathcal{L}_{\text{vid}}$ | 推理跳过视频，190 ms 直出动作 | 证明“训练期视频监督是主因” |
| **LingBot-VA** (Robbyant, 2026-01) | Wan2.2-5B (5.3B MoT / 5B 共享) | 因果自回归交错扩散 | 预训练纳入海量视频 | 因果闭环 + FDM 异步 | RoboTwin 92.9% / LIBERO 98.5% |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性
1. **未利用大规模预训练视频扩散基座**：UWM 的 12 层 DiT 从零训练，视觉动力学受限于机器人数据集本身规模，因此在 RoboCasa（Cosmos Policy 论文 Table 2 中引用 UWM 在 1000 demos 下为 60.8%，而 Cosmos Policy 仅 50 demos 即达 67.1%）和开放世界未见动作泛化上逊于 2026 年基于 Wan2.2 / Cosmos-Predict2 的新一代 WAM。
2. **马尔可夫短窗口设计**：仅以短历史帧 $o$ 预测下一段 $o'$，缺乏跨块自回归 KV-Cache 记忆；此外默认策略模式（$t_{o'}=T$）虽快，但单步推理未结合长程视觉规划或价值搜索。
3. **无动作视频共训的跨本体鸿沟验证有限**：论文主实验中的无动作视频来自 DROID 机器人数据去除动作标签，尚未在十万小时级第一视角人类视频（如 GR00T 2 的 402k 小时）上验证大跨度形态迁移。

### 7.2 工程实践启示
- **独立时间步优于可学习 `[MASK]` Token**：在扩散/流匹配框架下处理缺失模态（如无动作人类视频），直接把缺失模态时间步置为最大噪声 $t = T$，在数学上严格对应边缘分布积分，避免了 `[MASK]` token 在测试时带来的分布突兀。
- **推理期边缘化（$t_{o'}=T$）是极简提速途径**：UWM 早在 2025-04 就证明，即使训练期联合学了视频与动作，推理期只需把未来视频固定为纯噪声单步占位，就能直接以 10 步轻量 DDIM 采样策略 $p(a \mid o)$，为后续 Fast-WAM 等工作提供了重要先声。

### 7.3 参考文献
1. Zhu, C., Yu, R., Feng, S., Burchfiel, B., Shah, P., & Gupta, A. (2025). *Unified World Models: Coupling Video and Action Diffusion for Pretraining on Large Robotic Datasets*. RSS 2025 / arXiv:2504.02792.
2. Bao, F., Nie, S., Xue, K., Li, C., Pu, S., Wang, Y., Yue, G., Cao, Y., Su, H., & Zhu, J. (2023). *One Transformer Fits All Distributions in Multi-Modal Diffusion at Scale* (UniDiffuser). ICML 2023.
3. Chi, C., et al. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023 / IJRR.
4. Guo, Y., et al. (2024). *Prediction with Action: Visual Policy Learning via Joint Denoising Process* (PAD). NeurIPS 2024.
5. Wu, H., et al. (2024). *Unleashing Large-Scale Video Generative Pre-training for Visual Robot Manipulation* (GR-1). ICLR 2024.
6. Darcet, T., Oquab, M., Mairal, J., & Bojanowski, P. (2024). *Vision Transformers Need Registers*. ICLR 2024.

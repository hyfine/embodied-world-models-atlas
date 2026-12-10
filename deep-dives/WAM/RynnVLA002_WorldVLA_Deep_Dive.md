# WorldVLA → RynnVLA-002 深度技术解析：统一自回归离散视觉-语言-动作世界模型与连续并行动作加速头

---

## 0. 核心信息卡片

| 维度 | WorldVLA（一代，2025-06） | RynnVLA-002（二代演进，2025-11） |
|---|---|---|
| **论文标题** | *WorldVLA: Towards Autoregressive Action World Model*（arXiv:2506.21539） | *RynnVLA-002: A Unified Vision-Language-Action and World Model*（arXiv:2511.17502） |
| **开源仓库** | [`alibaba-damo-academy/WorldVLA`](https://github.com/alibaba-damo-academy/WorldVLA) | [`alibaba-damo-academy/RynnVLA-002`](https://github.com/alibaba-damo-academy/RynnVLA-002)（本地：`open_repos/WAM/RynnVLA-002`） |
| **社区热度（2026-12）** | 同系演进前作 | **1,144 Stars** / 69 Forks（开源 WAM 综合热度排名第 9） |
| **研发机构** | 阿里巴巴达摩院（Alibaba DAMO Academy）/ 湖畔实验室 / 浙江大学（Jun Cen, Siteng Huang, Yuqian Yuan, Kehan Li, Deli Zhao, Hao Chen 等） | 同研发团队持续演进 |
| **模型底座与词表** | **Chameleon-7B** 统一离散多模态自回归模型（65,536 词表 = 文本 BPE + 8,192 VQ-GAN 图像码本 + 256 离散动作 bin） | **Chameleon-7B** 统一离散自回归主干（新增 256 bin 离散本体状态）+ **独立连续 Action Transformer 并行动作头（L1 回归）** |
| **范式定位** | **纯离散自回归统一 VLA + 世界模型**（单模型同时具备图文动作的理解与生成） | **离散统一世界模型主干 + 连续并行动作头双模 WAM**（训练期 1:1 混训 VLA 与世界模型互促，推理期按需直出连续动作块或前向滚动视觉模拟） |
| **核心贡献** | 1. 首次在 Chameleon 统一自回归框架内证明 **VLA 动作模型与动作条件世界模型的双向互促（Mutual Enhancement）**；<br>2. 揭示自回归生成动作块（Action Chunk）时的**前序动作误差累积坍塌**，提出**动作块隔离注意力掩码**扭转 10–50 pp 掉点。 | 1. 揭示纯离散动作块掩码在真机低数据下的“过拟合 + 动作孤立剧烈抖动（真机 0% 成功率）”缺陷；<br>2. 引入轻量 **Action Transformer（2 层 Encoder + MLPResNet L1 头）** 并行解码平滑连续动作块，同时**保留离散动作监督加速收敛**；<br>3. **无机器人预训练**在 LIBERO 达 **97.4%**，在真实 LeRobot SO100 上集成世界模型使成功率相对提升 **+50% 绝对值（30% $\to$ 80%）**。 |

---

## 1. 问题动机与范式定位

### 1.1 与视频扩散 WAM 截然不同的另一条统一路线：全离散自回归（Chameleon）

本书前四篇深度解析（DreamZero、LingBot-VA、Fast-WAM、Cosmos Policy）全部属于**连续隐空间视频扩散/流匹配路线**（以 Wan2.1/2.2 或 Cosmos-Predict2 为底座）。而阿里达摩院的 **WorldVLA $\to$ RynnVLA-002** 开辟了另一条独具特色的**统一多模态自回归语言模型（Unified Autoregressive MLLM）路线**：

1. **突破标准 VLA 的三大短板**：传统基于 VLM 的 VLA（如 OpenVLA）仅把动作当作单向输出，导致（a）无法真正理解动作输入及其物理后果，（b）缺乏视觉想象与反事实推演能力，（c）缺乏显式物理动力学监督。
2. **打破“离散图像+文本+动作统一词表”在动作控制上的两道死关**：
   - **第一关（WorldVLA 解决）**：在自回归 MLLM 中连续自回归解码多步离散动作块（Action Chunk）时，由于预训练 MLLM 从未见过动作模态，动作泛化弱于图文，前一步动作预测偏差会沿因果注意力级联污染后续所有动作，导致成功率暴跌 10%–50%；
   - **第二关（RynnVLA-002 解决）**：即便用动作块隔离掩码截断误差传播，每个离散动作在块内彼此独立生成，在真实低数据机器人（SO100）上会出现**严重过拟合、控制频率慢与相邻动作不连续剧烈抖动**（论文 Table 5 显示纯离散版在真机上成功率为 **0%**！）。因此二代在统一自回归世界模型之上叠加**连续并行 Action Transformer**，同时保留离散动作辅助损失，兼得世界模型物理理解与高速平滑连续控制。

### 1.2 范式定位：双向互促的统一自回归 WAM（训练期联合、推理期解耦查询）

- **双向互促（Mutual Enhancement）**：世界模型学习“给定观测+动作 $\to$ 预测下一帧”，倒逼共享主干理解物理接触与目标物体动态（静止背景易预测、运动物体损失大，从而自动聚焦目标物体）；反过来，VLA 动作预测强化了细粒度视觉语义理解，使世界模型生成的抓握视频更准确且多视角更一致（FVD 降低 10%–23%）。
- **推理期策略与世界模型解耦查询**：控制机械臂时，RynnVLA-002 **不在实时控制环内滚动生成未来图像**（避免 VQ-GAN 自回归图像误差与高延迟拖累控制），而是直接经主干前向 + 并行 Action Transformer 一次输出 $K$ 步连续动作块；当需要仿真评估或前瞻推演时，只需更换文本前缀即可让同一模型自回归滚动未来视频帧。

---

## 2. 整体架构拆解

### 2.1 论文原图：从 WorldVLA 到 RynnVLA-002 的范式演进

![WorldVLA Overview](../figures/worldvla/fig1_p2.png)
> *原图来源：WorldVLA Paper Fig. 1, PDF 第 2 页 —— 三类模型能力矩阵对比：Action Model 缺图像生成与动作理解；World Model 缺动作生成；Action World Model（WorldVLA）统一实现图像与动作的双向理解与生成。*

![WorldVLA Architecture](../figures/worldvla/fig2_p4.png)
> *原图来源：WorldVLA Paper Fig. 2, PDF 第 4 页 —— WorldVLA 架构：基于 Chameleon 统一词表，通过不同任务提示词在同一自回归主干中交替训练 Action Model（历史 $M$ 帧 $\to K$ 步离散动作）与 World Model（当前帧+动作 $\to$ 未来帧滚动 $N$ 轮）。*

![RynnVLA-002 Overview](../figures/rynnvla002/fig1_p2.png)
> *原图来源：RynnVLA-002 Paper Fig. 1, PDF 第 2 页 —— RynnVLA-002 统一视觉-语言-动作与世界模型能力定位。*

![RynnVLA-002 Architecture](../figures/rynnvla002/fig2_p4.png)
> *原图来源：RynnVLA-002 Paper Fig. 2, PDF 第 4 页 —— RynnVLA-002 架构升级：在 WorldVLA 的 Chameleon 统一自回归主干基础上，新增**腕部相机 + 离散本体状态 Tokenizer**，并挂载 **Action Transformer 连续并行动作头**，实现离散/连续双路监督与高速平滑真机控制。*

### 2.2 统一自回归主干 + 动作隔离掩码 + 连续 Action Transformer 架构（Mermaid）

```mermaid
flowchart TB
    subgraph Tokenizers["统一 65,536 词表多模态 Tokenizer (Chameleon)"]
        T_Tok["Text BPE Tokenizer<br/>(任务指令 / 世界模型提示词)"]
        I_Tok["VQ-GAN Image Tokenizer<br/>(16x 下采样, Codebook=8192<br/>256x256->256 tok / 512x512->1024 tok)<br/>双视角: 第三视角 + 腕部相机"]
        S_Tok["State Tokenizer (RynnVLA-002 新增)<br/>256 Bins 离散本体状态"]
        A_Tok["Action Tokenizer<br/>256 Bins 离散 7D 动作<br/>[BOA]=10004 ... [EOA]=15004"]
    end

    subgraph Backbone["Chameleon-7B 统一自回归主干 (ChameleonXLLMXForConditionalGeneration_ck_action_head)"]
        Mask["动态注意力掩码 generate_att_mask_3()<br/>• 世界模型数据: 标准下三角因果掩码<br/>• VLA 动作块数据: 屏蔽块内前序动作块<br/>  (动作仅看文本+状态+图像, 阻断误差传播)"]
        LLM["32 层 Chameleon Transformer (d=4096)"]
        LMHead["离散词表输出头 (65,536 维)<br/>• 世界模型分支 -> VQ-GAN 图像 Token (L_img)<br/>• VLA 离散分支 -> 离散动作 Token (L_dis_action)"]
    end

    subgraph ContHead["RynnVLA-002 连续并行动作头 (ActionHead)"]
        Extract["截取首个 [BOA](10004) 之前的全部上下文隐状态<br/>[Text, State, Front/Wrist Images]"]
        Queries["拼接可学习动作查询向量<br/>action_token_embeddings (K x action_dim)"]
        Proj["Linear 4096 -> 1024 (hidden_size_factor=0.25)"]
        Enc["2 层 4 头 TransformerEncoder<br/>(全双向并行建模块内轨迹平滑性)"]
        L1Head["L1RegressionActionHead (2-Block MLPResNet)<br/>并行输出连续动作块 (K, action_dim)<br/>监督: α · L1 Loss (α=10)"]
    end

    T_Tok & I_Tok & S_Tok & A_Tok --> Mask --> LLM
    LLM --> LMHead
    LLM -->|"末层 hidden_states"| Extract --> Queries --> Proj --> Enc --> L1Head
```

---

## 3. 核心算法与数学公式

### 3.1 统一序列构建与双模式目标函数

WorldVLA 与 RynnVLA-002 在单个 Chameleon-7B 模型 $M_\psi$ 内以 **1:1 比例**混合两类序列数据训练（无需大规模机器人预训练）：

1. **VLA 动作预测序列**（$M=2$ 历史双视角图像帧 + 本体状态 $\to K$ 步动作块，LIBERO-Long/Spatial 取 $K=10$，Object/Goal 取 $K=5$）：
   $$\underbrace{\texttt{[BOS]}\,\{\text{text}\}\,\{\text{state}\}\,\big(\texttt{[BOI]}\{\text{img}_{\text{front+wrist}}\}\texttt{[EOI]}\big)_{\times M}\,\texttt{[EOS]}}_{\text{Condition Context}} \;\; \underbrace{\big(\texttt{[BOA]}\{\text{action}\}\texttt{[EOA]}\big)_{\times K}\,\texttt{[EOS]}}_{\mathcal{L}_{\text{dis\_action}}}$$
   提示词固定为 `"What action should the robot take to <task>?"`。
2. **动作条件世界模型序列**（当前双视角图像 + 动作 $\to$ 下一帧双视角图像，滚动 $N$ 轮，默认 $N=1$）：
   $$\texttt{[BOS]}\,\{\text{text}_{\text{wm}}\}\,\texttt{[BOI]}\{\text{img}_t\}\texttt{[EOI]}\,\texttt{[BOA]}\{\text{action}_t\}\texttt{[EOA]}\,\texttt{[EOS]} \;\; \underbrace{\big(\texttt{[BOI]}\{\text{img}_{t+1}\}\texttt{[EOI]}\,\texttt{[EOS]}\big)_{\times N}}_{\mathcal{L}_{\text{img}}}$$
   提示词统一为 `"Generate the next frame based on the current image and the action."`（不含任务指令，因为已知具体动作已充分决定下一帧物理演化）。

**损失函数演进**：
- **WorldVLA（纯离散，Eq. 4）**：因单帧图像 token 数（256 或 1024）远超单步动作 token 数（7），采用 $\alpha = 0.04$ 平衡交叉熵：
  $$\mathcal{L}_{\text{WorldVLA}} = \mathcal{L}_{\text{action}} + \alpha\,\mathcal{L}_{\text{world}}$$
- **RynnVLA-002（离散+连续混合监督）**：保留离散交叉熵（作者在 Fig. 7 证明离散动作监督能大幅加速连续动作头前期收敛并抬升最终成功率），叠加权重 $\alpha = 10$ 的连续动作 L1 回归损失（以及 Chameleon 稳定的 `z_loss`）：
  $$\mathcal{L}_{\text{RynnVLA-002}} = \mathcal{L}_{\text{dis\_action}} + \mathcal{L}_{\text{img}} + \alpha\,\mathcal{L}_{\text{conti\_action}}, \qquad \mathcal{L}_{\text{conti\_action}} = \frac{1}{K \cdot d_a} \sum_{k=1}^{K} \bigl\| \hat{a}_{t+k}^{\text{conti}} - a_{t+k}^{\text{gt}} \bigr\|_1$$

### 3.2 核心创新解析：动作块隔离注意力掩码（Action-Chunk Attention Mask）

设序列包含文本 $T$、图像 $I$ 以及连续 $K$ 个动作块 $A_1, A_2, \dots, A_K$：
- **标准自回归因果掩码（Default Causal Mask）**：生成 $A_k$ 时可见 $T, I, A_1, \dots, A_{k-1}$。由于 MLLM 动作表征弱，$A_1$ 的微小误差会逐级放大至 $A_K$，导致 LIBERO 均值从 **62.8% 暴跌至 54.0%**（LIBERO-Spatial 更是从 77.8% 腰斩至 **36.7%**！）。
- **WorldVLA / RynnVLA-002 动作隔离掩码**：凡是出现在**最后一个图像块之后**的动作块 $A_k$，强行将其对所有前序动作块 $A_1, \dots, A_{k-1}$ 的注意力权重置 0：
  $$M_{\text{attn}}(q \in A_k,\; kv \in A_j) = 0, \qquad \forall\, 1 \le j < k \le K$$
  使得每个离散动作仅直接锚定在文本与视觉上下文之上（同一动作内部的 7 个维度之间保持因果），一举将 LIBERO 均值从 54.0% 拉升至 **76.6%（+22.6 pp）**，叠加世界模型达 **78.1%**！
- **世界模型数据则保持完整因果掩码**：因为世界模型中动作出现在目标图像块**之前**，目标图像必须 attend 到历史图像与动作以预测物理后继状态。

### 3.3 从隔离离散块到连续 Action Transformer 并行头

动作隔离掩码虽根除了误差传播，但带来了一个隐蔽副作用：**块内相邻动作 $A_1, \dots, A_K$ 彼此盲视、无法协调轨迹连续性**，在真机 SO100 上表现为剧烈高频抖动。RynnVLA-002 的 `ActionHead` 完美化解了这一矛盾：它先从主干抽取首个 `[BOA]` 之前的全部视觉-语言-状态隐状态，再拼接 $K \times d_a$ 个可学习动作查询 token 送入一个 **2 层双向 `TransformerEncoder`**——在这里，所有 $K$ 步动作既直接读取无污染的多模态上下文，又能在紧凑的连续特征空间内**双向协同平滑整条轨迹**，单次前向并行输出完整连续动作块！

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/RynnVLA-002/`）

```text
open_repos/WAM/RynnVLA-002/rynnvla-002/
├── model/
│   ├── modeling_xllmx_chameleon.py                       # 基础 Chameleon 封装
│   ├── modeling_xllmx_chameleon_ck.py                    # WorldVLA 离散 Action Chunk + 掩码版
│   ├── modeling_xllmx_chameleon_ck_action_head.py        # [核心] RynnVLA-002 离散+连续 ActionHead 完整版
│   ├── modeling_xllmx_chameleon_ck_action_head_conti_only.py # 消融: 纯连续动作头 (无离散损失)
│   ├── chameleon/modeling_chameleon.py                   # 修改支持 3D 自定义注意力掩码的 Chameleon 主干
│   └── chameleon_vae_ori/{vqgan.py, image_tokenizer.py}  # Chameleon 16x VQ-GAN (8192 Codebook)
├── data/
│   ├── pre_tokenize_action_state.py                      # 离线预分词 (图像 VQ + 256-bin 动作/状态)
│   ├── concate_action_world_model_data_libero.py         # 1:1 混合拼接 VLA 与世界模型训练数据
│   └── item_processor.py / dataset.py
├── pretrain_solver_awm_w_ck_action_head.py               # [核心] 训练入口 (联合离散 CE + 连续 L1)
├── eval_solver_libero_continous_w_state.py               # LIBERO 连续头评测
├── eval_solver_libero_discrete_w_state.py                # LIBERO 离散头评测
├── eval_solver_libero_g_video_512_third_wrist.py         # 世界模型双视角 512px 视频滚动生成评测
├── eval_solver_lerobot_action_head_state.py              # LeRobot SO100 真机推理服务
└── configs/{libero_*, lerobot}/                          # 完整 YAML 实验配置
```

### 4.2 核心代码链路逐行剖析

#### (1) 动态识别动作块并屏蔽前序动作：`generate_att_mask_3()`
位于 `rynnvla-002/model/modeling_xllmx_chameleon_ck_action_head.py`（L399–475）：
- 先构造标准因果下三角矩阵 `mask = torch.tril(torch.ones(seq_len, seq_len))`；
- 利用 Chameleon 扩展词表中的 4 个特殊分隔符 ID 扫描每条样本：
  - 图像块起止：`8197`（`[BOI]`）与 `8196`（`[EOI]`）；
  - 动作块起止：`10004`（`[BOA]`）与 `15004`（`[EOA]`）；
- 定位样本中最后一个图像块结束位置 `last_image_end`：
  - 若某动作块 `block_start > last_image_end`（即属于 **VLA 动作预测段**），则遍历其之前的所有动作块 `(prev_start, prev_end)`，执行 `mask[batch_idx, block_start:block_end+1, prev_start:prev_end+1] = 0`；
  - 若动作块在 `last_image_end` 之前（即属于 **World Model 动作条件图像生成段**），则保留因果注意力为 `1`，使后续待生成图像能完整看见动作条件。

#### (2) 连续并行动作头前向：`ActionHead.forward()` & `L1RegressionActionHead`
位于 `modeling_xllmx_chameleon_ck_action_head.py`（L93–296）：
1. **精准截断防动作泄露**：遍历 batch 中每条样本，定位第一个 `target_token_id=10004`（`[BOA]`）的位置 `end_pos`，仅提取 `hidden_states[i, :end_pos, :]`——因此**世界模型样本（不含动作预测或不足双标记）自动被跳过，且动作头完全不依赖离散动作 token 的隐状态**；
2. **动作查询拼接与降维**：在每个上下文序列末尾拼接形状为 `(time_horizon * action_dim, 4096)` 的可学习 `self.action_token_embeddings`，经 `self.hidden_projection` 从 `4096` 压缩至 `1024`（`hidden_size_factor = 0.25`）；
3. **2 层双向 Transformer 协同**：通过 2 层 4 头 `nn.TransformerEncoder`（带 padding mask）联合交互上下文与所有动作查询；
4. **ResNet MLP L1 回归**：切片取出尾部 `time_horizon * action_dim` 个输出，送入 `L1RegressionActionHead`（`MLPResNet`, 2 个 Pre-LN 残差块）reshape 并行输出 `(batch * time_horizon, action_dim)` 连续动作；
5. **从离散标签反解码连续真值计算 L1**：在 `ChameleonXLLMXForConditionalGeneration_ck_action_head.forward()`（L360–380）中，通过 `find_sequences()` 提取 `10004...15004` 之间的离散动作真值 ID，调用 `decode_token_ids_to_actions()` 反量化回连续空间后计算 `loss_ct = F.l1_loss(predicted_actions, labels_action_ct)`，与交叉熵损失 `c_loss` 及可选 `z_loss` 一并返回给求解器加权优化。

---

## 5. 实验结果与关键消融

### 5.1 LIBERO 全景演进：WorldVLA（一代）$\to$ RynnVLA-002（二代）

| 模型与配置 | 具身预训练 | 动作形式 | Spatial | Object | Goal | Long | **Average SR (%)** |
|---|:---:|---|---:|---:|---:|---:|---:|
| OpenVLA | ✓ | Discrete | 84.7 | 88.4 | 79.2 | 53.7 | 76.5 |
| $\pi_0$ | ✓ | Continuous | 90.0 | 86.0 | 95.0 | 73.0 | 86.0 |
| $\pi_{0.5}$ | ✓ | Continuous | 98.8 | 98.2 | 98.0 | 92.4 | 96.9 |
| OpenVLA-OFT | ✓ | Continuous | 97.6 | 98.4 | 97.9 | 94.5 | 97.1 |
| WorldVLA (256×256, 仅第三视角) | ✗ | Discrete | 85.6 | 89.0 | 82.6 | 59.0 | 79.1 |
| WorldVLA (512×512, 仅第三视角) | ✗ | Discrete | 87.6 | 96.2 | 83.4 | 60.0 | 81.8 |
| **RynnVLA-002-Discrete** (+腕部+状态) | **✗** | Discrete | 94.2 | 96.8 | 94.6 | 87.6 | **93.3** |
| **RynnVLA-002-Continuous** (+ActionHead) | **✗** | Continuous | **99.0** | **99.8** | 96.4 | **94.4** | **97.4** |

### 5.2 LeRobot SO100 真机评测（无预训练 vs 预训练强基线，Paper Table 2）

在两项真机任务（各 ~248 条遥操作示教，每场景 10 trials）的 3 种难度下：

| 方法 | 具身预训练 | Block→Circle (Single / Multi / Distractor) | Strawberries→Cup (Single / Multi / Distractor) |
|---|:---:|---|---|
| GR00T N1.5 | ✓ | 90.0 / 60.0 / 50.0 | 50.0 / 50.0 / **70.0** |
| $\pi_0$ | ✓ | **100.0** / 70.0 / 50.0 | **80.0** / 70.0 / 40.0 |
| $\pi_{0.5}$ | ✓ | 90.0 / 60.0 / **80.0** | 70.0 / 70.0 / 50.0 |
| **RynnVLA-002 (Ours)** | **✗** | 90.0 / **90.0** / **80.0** | **80.0** / **80.0** / 50.0 |

### 5.3 核心消融实验：揭开每个设计的真实贡献

1. **动作块隔离掩码 + 世界模型在离散模式下消融（WorldVLA / RynnVLA-002 Table 3，LIBERO 90% 训练集）**：
   - 纯离散 VLA（单步）：**62.8%** $\to$ +世界模型：**67.2%（+4.4 pp）**；
   - 纯离散 VLA + 动作块（默认因果掩码）：**暴跌至 54.0%（-8.8 pp，Spatial 掉 41.1 pp！）**；
   - 纯离散 VLA + 动作块 + **动作隔离掩码**：**跃升至 76.6%（+22.6 pp）** $\to$ 再 +世界模型：**78.1%**。
2. **连续头逐步叠加消融（RynnVLA-002 Table 4，LIBERO）**：
   - 纯连续 VLA（无 WM、无腕部、无状态）：**84.5%**
   - +腕部相机：**91.6%（+7.1 pp）**
   - **+世界模型联合训练**：**94.6%（+3.0 pp，Long 提升 +4.4 pp）**
   - +离散本体状态：**97.4%（+2.8 pp，Long 再跃升 +8.6 pp 至 94.4%）**
3. **真机 SO100 致命消融（RynnVLA-002 Table 5，Strawberries→Cup）**：
   - 纯离散动作（即使全配 WM+腕部+状态）：**0% / 0% / 0%**（过拟合+孤立抖动完全不可用）；
   - 连续头去掉腕部相机或本体状态：**0% / 0% / 0%**；
   - **连续头去掉世界模型**：**30.0% / 10.0% / 0.0%**；
   - **完整 RynnVLA-002（连续头 + 世界模型 + 腕部 + 状态）**：**80.0% / 80.0% / 50.0%**（单靠世界模型联合训练即在真机带来 **+50 pp / +70 pp / +50 pp** 的决定性飞跃！）。
4. **双向互促证据：VLA 显著提升世界模型视频质量（RynnVLA-002 Table 6，LIBERO 验证集）**：
   - Object 套件 FVD：**1141.6 $\to$ 877.2**（PSNR 20.31 $\to$ 22.18，SSIM 59.59 $\to$ 65.03）；
   - Long 套件 FVD：**557.73 $\to$ 427.86**；Goal（370.0 $\to$ 336.8）、Spatial（405.4 $\to$ 373.1）全面下降，且消除了纯世界模型前视与腕视抓握状态不一致的幻觉。
5. **WorldVLA 额外洞见（Paper §4.2 & Table 6）**：**动作条件世界模型（World Model）**稳定优于**无动作视频预测（Video Prediction）**（后者因未来多解性在部分任务上负迁移）；且用世界模型做预训练权重初始化动作模型可使 LIBERO 均值从 62.8% 提升至 66.8%。

---

## 6. 同类 WAM 横向对比

| 模型 | 核心底座与表征形态 | 视觉生成机制 | 动作生成机制 | 推理期是否生成未来图像 | 是否需大规模具身预训练 | LIBERO 均值 |
|---|---|---|---|---|---|---:|
| **WorldVLA** (DAMO, 2025-06) | Chameleon-7B（全离散） | VQ-GAN 自回归 | 离散 256-bin + 隔离掩码 | 策略模式否 / WM 模式是 | 否 | 81.8% (512px) |
| **RynnVLA-002** (DAMO, 2025-11) | Chameleon-7B（离散+连续混合） | VQ-GAN 自回归 | **2层 Action Transformer + L1 并行头**（辅以离散监督） | 策略模式**否** / WM 模式是 | **否** | **97.4%** |
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-5B + ActionDiT-1B（连续） | 连续流匹配视频扩散 | 1B Flow Matching MoT 专家 | **否**（190 ms） | 否 | 97.6% |
| **Cosmos Policy** (NVlabs, 2026-01) | Cosmos-Predict2-2B（连续） | 隐帧注入 EDM 视频扩散 | 隐帧平铺覆写 + 可 Best-of-N | 是（可单步 160 ms） | 否 | 98.5% |
| **LingBot-VA** (Robbyant, 2026-01) | Wan2.2-5B（连续因果 AR） | 因果交错流匹配 | 交错动作流匹配 | 是（3 步部分去噪） | 是（16K h） | 98.5% |
| **UWM** (UW/TRI, 2025-04) | 自建 12L AdaLN-DiT（连续） | SDXL VAE 独立时间步扩散 | 独立时间步 DDIM | 按需切换（Policy 跳过） | 多任务预训练 | 79% (OOD 偏移) |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性
1. **VQ-GAN 离散视觉分词器的感知天花板**：Chameleon 继承的 VQ-GAN（8192 码本、16× 空间压缩）在细粒度语义感知上弱于 CLIP/SigLIP 等判别式视觉编码器，因此需要输入多帧历史（$M=2$）并重度依赖腕部相机弥补空间细节；视频生成画质（FVD 336–877）也远不如连续视频扩散模型（Wan2.2 / Cosmos）。
2. **L1 回归连续头的强多模态表达受限**：`L1RegressionActionHead` 在单模高频控制上极快且稳健，但在面对强双峰/多模态动作分布（如对称左右抓取选择）时不如扩散/流匹配动作头，可能出现平均化倾向。
3. **尚未释放大规模跨本体预训练与世界模型闭环规划潜能**：RynnVLA-002 目前仅验证了单任务/单套件微调下的训练期互促，尚未像 Cosmos Policy 那样在推理期用内置世界模型做 Best-of-N 滚动搜索，也未在跨本体万小时数据上预训练。

### 7.2 工程实践启示
- **离散自回归 MLLM 做动作块必加“动作隔离掩码”，但真机落地必加“连续并行动作头”**：WorldVLA $\to$ RynnVLA-002 的真实踩坑轨迹极具参考价值——离散自回归适合承接统一多模态世界模型语义，而真机平滑控制必须交给紧凑的并行连续头（如 Action Transformer / Flow Head）。
- **保留离散动作交叉熵作为辅助损失是“免费午餐”**：即便推理完全走连续头，训练期保留离散动作 token 监督不仅让主干具备理解输入动作（用于世界模型）的能力，还能显著加快连续动作头的收敛速度。
- **在低数据真机上，动作条件世界模型共训是最强的防过拟合正则器**：当真机仅有 ~250 条示教时，单靠 VLA 极易盲目走向目标区而不关注物体接触，加入 1:1 动作条件下一帧预测能强迫模型盯紧被操作物体，带来质变级收益。

### 7.3 参考文献
1. Cen, J., Yu, C., Yuan, H., Jiang, Y., Huang, S., Guo, J., Li, X., Song, Y., Luo, H., Wang, F., Zhao, D., & Chen, H. (2025). *WorldVLA: Towards Autoregressive Action World Model*. arXiv:2506.21539.
2. Cen, J., Huang, S., Yuan, Y., Li, K., Yuan, H., Yu, C., Hou, B., Jiang, Y., Guo, J., Li, X., Luo, H., Wang, F., Zhao, D., & Chen, H. (2025/2026). *RynnVLA-002: A Unified Vision-Language-Action and World Model*. arXiv:2511.17502.
3. Chameleon Team (2024). *Chameleon: Mixed-Modal Early-Fusion Foundation Models*. arXiv:2405.09818.
4. Esser, P., Rombach, R., & Ommer, B. (2021). *Taming Transformers for High-Resolution Image Synthesis* (VQ-GAN). CVPR 2021.
5. Kim, M. J., Finn, C., & Liang, P. (2025). *Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success* (OpenVLA-OFT). arXiv:2502.19645.
6. Zhao, T. Z., Kumar, V., Levine, S., & Finn, C. (2023). *Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware* (ACT). RSS 2023.

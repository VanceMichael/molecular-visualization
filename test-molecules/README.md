# 测试分子文件

本目录包含用于测试三维分子结构可视化系统的 PDB 文件。

## 文件列表

| 文件 | 分子 | 化学式 | 测试功能 |
|------|------|--------|----------|
| `water.pdb` | 水 | H₂O | 基础渲染、简单单键 |
| `ethylene.pdb` | 乙烯 | C₂H₄ | 双键显示 |
| `acetylene.pdb` | 乙炔 | C₂H₂ | 三键显示 |
| `benzene.pdb` | 苯 | C₆H₆ | 芳香环、交替双键 |
| `caffeine.pdb` | 咖啡因 | C₈H₁₀N₄O₂ | 多元素(C,H,N,O)、复杂环结构 |
| `aspirin.pdb` | 阿司匹林 | C₉H₈O₄ | 综合测试、酯基、羧酸基 |

## 测试覆盖

### 1. 原子渲染测试
- **元素类型**: C (碳-灰色), H (氢-白色), N (氮-蓝色), O (氧-红色)
- **推荐文件**: `caffeine.pdb`, `aspirin.pdb`

### 2. 化学键测试
- **单键**: 所有文件
- **双键**: `ethylene.pdb`, `benzene.pdb`, `aspirin.pdb`
- **三键**: `acetylene.pdb`

### 3. 显示模式测试
- **球棍模型**: 所有文件
- **空间填充**: 推荐 `water.pdb`, `benzene.pdb`
- **骨架模式**: 推荐 `caffeine.pdb`, `aspirin.pdb`

### 4. 交互测试
- **旋转/缩放/平移**: 推荐使用 `benzene.pdb` (平面分子易于观察)
- **悬浮提示**: 推荐 `caffeine.pdb` (多种元素和键类型)

## 使用方法

在应用中加载这些 PDB 文件进行测试：

```javascript
// 示例：加载咖啡因分子
const response = await fetch('/test-molecules/caffeine.pdb');
const pdbContent = await response.text();
// 解析并渲染...
```

## PDB 文件格式说明

- `ATOM` 记录：原子坐标和元素信息
- `CONECT` 记录：原子间的化学键连接
- 重复的 CONECT 索引表示多重键（双键=2次，三键=3次）

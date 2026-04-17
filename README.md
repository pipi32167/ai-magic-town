# 魔法小镇 (Magic Town)

模仿斯坦福 AI Town 构建的哈利波特风格魔法小镇模拟器。AI 角色（巫师、教授、幽灵等）在霍格沃茨风格的城堡中自主生活、移动、对话，并产生 emergent social behaviors。

![Magic Town Screenshot](https://via.placeholder.com/800x450?text=Magic+Town)

## 核心特性

- 🧙 **魔法世界观**：6 位各具特色的魔法居民，深度融入哈利波特设定
- 🗺️ **2D 像素风地图**：大厅、图书馆、魔药课教室、公共休息室、禁林边缘
- 🤖 **AI 驱动行为**：角色自主制定计划、移动、交谈（基于 OpenAI gpt-4o-mini）
- 💬 **玩家互动**：点击角色即可与他们聊天
- 📝 **记忆与反思**：角色会记住经历，并定期进行反思
- 🎮 **开箱即用**：单仓库、无 Convex 账号依赖、本地一键运行

## 技术栈

- **框架**：Next.js 15 + TypeScript
- **渲染**：PixiJS 7.x (2D Canvas)
- **样式**：TailwindCSS
- **AI**：OpenAI API (兼容 Mock 模式)

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量（可选）

```bash
cp .env.local.example .env.local
# 编辑 .env.local，填入你的 OpenAI API Key
```

> 如果不填 OpenAI API Key，系统会自动进入 **Mock 模式**，角色会输出预置的魔法风格对话和随机计划，依然可以完整体验小镇运转。

### 3. 启动开发服务器

```bash
npm run dev
```

打开浏览器访问 http://localhost:3000

## 操作指南

- **左侧面板**：点击居民列表或地图上的角色选中他们
- **右下角**：与选中的角色聊天
- **右侧面板**：查看世界事件日志、角色详情
- **顶部按钮**：暂停/继续模拟、调整时间流速

## 角色介绍

| 姓名 | 学院 | 性格 | 目标 |
|------|------|------|------|
| 艾琳娜 | 拉文克劳 | 好奇的炼金术爱好者 | 找到失传古籍 |
| 塞德里克 | 赫奇帕奇 | 友善的草药学学生 | 培育发光植物 |
| 马尔科姆 | 斯莱特林 | 傲慢的魔药天才 | 调制完美复方汤剂 |
| 莉莉丝 | 格兰芬多 | 勇敢的决斗者 | 组织午夜决斗 |
| 麦格教授 | 教职工 | 严厉但公正 | 维护城堡秩序 |
| 皮皮鬼 | 幽灵 | 调皮捣蛋 | 恶作剧吓人 |

## 项目结构

```
app/
  page.tsx              # 主页面与状态管理
  layout.tsx            # 根布局
  api/                  # Next.js API Routes
    chat/route.ts       # 角色对话 API
    plan/route.ts       # 行动计划 API
    reflect/route.ts    # 记忆反思 API
components/
  GameCanvas.tsx        # PixiJS 游戏画布
  ChatPanel.tsx         # 聊天面板
  EventLog.tsx          # 事件日志
  CharacterCard.tsx     # 角色信息卡片
engine/
  GameLoop.ts           # 模拟主循环
  Agent.ts              # Agent 工具函数
  Pathfinder.ts         # BFS 寻路
  MapLoader.ts          # (预留) 地图加载
data/
  characters.ts         # 角色定义
  map.ts                # 地图数据
lib/
  openai.ts             # OpenAI 客户端
  prompt.ts             # Prompt 模板
```

## 自定义你的小镇

### 添加新角色

编辑 `data/characters.ts`，添加新的 `AgentConfig` 对象即可。

### 修改地图

编辑 `data/map.ts`，调整 `bgtiles`（背景层）和 `objmap`（碰撞层）的二维数组，以及 `zones`（区域定义）。

### 更换 AI 模型

在 `.env.local` 中设置 `OPENAI_CHAT_MODEL`，例如：

```env
OPENAI_CHAT_MODEL=gpt-4o
```

## 许可证

MIT

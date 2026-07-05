# 知味鉴评 - 食堂菜谱管理小程序

> 知味品三餐，鉴评好食谱 —— 一款基于 uni-app 的食堂菜谱管理小程序。

## 项目简介

本项目是一款面向食堂场景的食谱管理与点评应用，支持菜品展示、菜单管理、用户点赞互动等功能。采用 uniCloud 云开发架构，前端基于 uni-app 开发，可同时编译为 H5 和微信小程序。

## 功能特性

- **食谱浏览**：按日期查看当日食谱，支持早餐/中餐/晚餐切换，菜品按类别有序展示
- **菜单管理**：支持菜品的增删改查、分类筛选、分页加载（首次500条）、点赞互动
- **用户系统**：账号密码注册登录、登录状态 5 小时过期管理、游客模式
- **个人中心**：用户信息查看、编辑资料、编辑食谱、点赞管理、修改密码
- **欢迎弹窗**：首次进入或超过5小时再次进入显示欢迎消息
- **多端支持**：一套代码，支持 H5 和微信小程序

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | uni-app (Vue 3) + Vite 5.2.8 |
| 样式 | SCSS |
| 后端 | uniCloud (阿里云) 云函数 |
| 数据库 | uniCloud 云数据库 |
| 认证 | MD5 密码加密 |

## 项目结构

```
my-uni-app/
├── src/                        # 前端源码
│   ├── pages/                  # 页面（9个）
│   │   ├── index/              # 食谱首页（TabBar）- 日期选择、分类筛选、点赞
│   │   ├── login/              # 登录/注册页 - 表单切换、记住密码、游客模式
│   │   ├── menu/               # 菜单管理
│   │   │   ├── menu.vue        # 菜品列表页（分页、分类、编辑删除）
│   │   │   ├── add-menu.vue    # 添加菜品页
│   │   │   └── edit-menu.vue   # 编辑菜品页
│   │   ├── profile/            # 个人中心
│   │   │   ├── profile.vue     # 个人信息、功能入口
│   │   │   └── like-manage.vue # 点赞管理页
│   │   └── recipe/
│   │       └── edit-recipe.vue # 编辑每日食谱页
│   ├── utils/                  # 工具函数
│   │   ├── cloud.js            # 云函数调用封装（缓存、重试、去重、取消）
│   │   └── like.js             # 点赞管理工具（游客/用户支持）
│   ├── static/                 # 静态资源（图标、Logo）
│   │   └── tab/                # TabBar 图标
│   ├── uni_modules/            # uni-app 模块（uni-config-center、uni-id-common）
│   ├── App.vue                 # 应用入口（欢迎弹窗、登录过期检查）
│   ├── main.js                 # 主入口
│   ├── pages.json              # 页面路由配置
│   ├── manifest.json           # 应用配置
│   └── uni.scss                # 全局样式变量
├── uniCloud-aliyun/            # 云函数（12个）
│   └── cloudfunctions/
│       ├── login/              # 用户登录（MD5验证、token生成）
│       ├── register/           # 用户注册
│       ├── getMenu/            # 获取菜品列表（分页、分类筛选）
│       ├── addMenu/            # 添加菜品
│       ├── updateMenu/         # 更新菜品
│       ├── deleteMenu/         # 删除菜品
│       ├── getRecipe/          # 获取每日食谱（关联 recipes 表）
│       ├── addRecipe/          # 添加菜品到每日食谱
│       ├── removeRecipe/       # 从每日食谱移除菜品
│       ├── likeMenu/           # 点赞菜品
│       ├── resetLikes/         # 重置所有点赞
│       └── updateUser/         # 更新用户信息/密码
├── dist/                       # 构建产物
├── package.json
├── vite.config.js
└── README.md
```

## 快速开始

### 环境要求

- Node.js >= 16
- HBuilderX 或 VSCode（推荐安装 uni-app 插件）
- 微信开发者工具（用于小程序调试）

### 1. 克隆项目

```bash
git clone <仓库地址>
cd my-uni-app
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置云开发

1. 在 HBuilderX 中打开项目
2. 右键 `uniCloud-aliyun` 目录，选择「关联云服务空间或项目」
3. 关联已创建的阿里云 uniCloud 服务空间

### 4. 运行前端

**H5 模式：**

```bash
npm run dev:h5
```

**微信小程序模式：**

```bash
npm run dev:mp-weixin
```

然后在微信开发者工具中导入 `dist/dev/mp-weixin` 目录。

### 5. 部署云函数

在 HBuilderX 中右键云函数目录，选择「上传并部署：云端安装依赖」。

## 默认账号

- **管理员**：`admin` / `123456`

## 云函数列表

| 云函数 | 功能 | 所属集合 |
|--------|------|----------|
| `login` | 用户登录验证（MD5加密） | users |
| `register` | 用户注册 | users |
| `getMenu` | 获取菜品列表（分页、分类筛选） | recipes |
| `addMenu` | 添加菜品 | recipes |
| `updateMenu` | 更新菜品信息 | recipes |
| `deleteMenu` | 删除菜品 | recipes |
| `getRecipe` | 获取每日食谱（关联查询） | daily_recipes + recipes |
| `addRecipe` | 添加菜品到每日食谱 | daily_recipes |
| `removeRecipe` | 从每日食谱移除菜品 | daily_recipes |
| `likeMenu` | 点赞菜品 | recipes |
| `resetLikes` | 重置菜品点赞数 | recipes |
| `updateUser` | 更新用户信息/密码 | users |

## 数据模型

### users（用户表）

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| username | String | 用户名，唯一 |
| password | String | MD5 加密密码 |
| role | String | 角色：admin / user |
| avatar | String | 头像 URL |
| created_at | Date | 注册时间 |

### recipes（菜品表）

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| name | String | 菜品名称 |
| image | String | 图片 URL |
| category | String | 分类名称 |
| categoryId | Number | 分类ID |
| meal_type | String | 餐次：breakfast / lunch / dinner |
| description | String | 菜品描述 |
| likes | Number | 点赞数 |
| created_at | Date | 创建时间 |

### daily_recipes（每日食谱表）

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| date | String | 日期（格式：YYYY-MM-DD） |
| meal_type | String | 餐次 |
| recipe_id | String | 菜品ID |
| created_at | Date | 创建时间 |

## 核心功能说明

### 1. 登录状态管理

- 登录状态保存在本地存储（`token`、`currentUser`、`loginTime`），有效期5小时
- 超过5小时自动清除登录状态，无需提示用户
- 登录状态检查在 `App.vue` 的 `checkLoginExpire` 方法中执行（每次 `onLaunch` 和 `onShow`）

### 2. 欢迎弹窗

- 首次进入小程序或超过5小时再次进入时显示
- 弹窗内容：项目介绍文案
- 用户点击关闭后保存标记（`welcomeShown`、`welcomeShownTime`），5小时内不再显示

### 3. 点赞功能

- 点赞状态保存在本地存储，支持游客点赞（`guest`标识）
- 登录后合并游客与用户点赞记录
- 点赞操作采用「本地优先」策略：先更新UI和本地存储，再调用云函数，失败时回滚

### 4. 权限控制

- 管理员角色支持：`admin`、`管理员`、包含 `admin`/`管理员`/`super` 的角色名
- 管理员可执行：添加/编辑/删除菜品、编辑食谱、点赞管理
- 普通用户/游客可执行：浏览菜品、点赞

### 5. 云函数调用优化

- **缓存机制**：内存缓存 + 本地存储持久化，TTL 默认60秒
- **LRU限制**：最多100条缓存，超出自动清理
- **请求去重**：相同请求复用 Promise，防止并发重复调用
- **超时重试**：默认15秒超时，自动重试2次
- **请求取消**：支持 `cancelRequest(name, data)` 取消进行中的请求

### 6. 分页加载

- 菜单页首次加载500条，滚动到底部加载更多
- 支持分类筛选后重新加载

## 构建命令

| 命令 | 用途 |
|------|------|
| `npm run dev:h5` | H5 开发模式 |
| `npm run build:h5` | H5 生产构建 |
| `npm run dev:mp-weixin` | 微信小程序开发模式 |
| `npm run build:mp-weixin` | 微信小程序生产构建 |

## 许可证

MIT
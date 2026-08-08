# 知味鉴评 — 食堂菜谱管理小程序 项目分析报告

> 生成时间：2026-08-08  
> 项目路径：E:\app\my-uni-app  
> AppID: `__UNI__9491CC0` / 微信 AppID: `wxd87845485f8050eb`

---

## 一、项目概览

**知味鉴评**（Zz食堂管理）是一个基于 uni-app Vue 3 + Vite 开发的微信小程序，后端采用 uniCloud 阿里云 Serverless 架构。主要功能包括食堂菜谱浏览、每日食谱管理、菜品点赞互动、用户管理等。

| 维度 | 详情 |
|------|------|
| 框架 | uni-app 3.x (Vue 3 + Vite) |
| 后端 | uniCloud 阿里云 (Serverless) |
| 样式 | SCSS (modern API) |
| 目标平台 | 微信小程序 (主要), H5, App |
| 品牌标语 | "知味品三餐，鉴评好食谱" |

---

## 二、技术栈与依赖

### 运行时依赖
- **Vue**: ^3.4.21
- **uni-app**: 3.0.0-5000720260410001 (全平台支持)
- **vue-i18n**: ^9.1.9

### 开发依赖
- **Vite**: 5.2.8
- **sass**: ^1.100.0
- **@dcloudio/vite-plugin-uni**: 3.0.0-5000720260410001

### 构建配置
- SCSS 使用 modern API，静默了 legacy-js-api 和 import 弃用警告
- 微信小程序开启了 `lazyCodeLoading` 和隐私检查 (`__usePrivacyCheck__`)

---

## 三、项目结构

```
src/
├── App.vue                    # 应用入口（隐私弹窗、欢迎弹窗、登录检查）
├── main.js                    # 主入口（createSSRApp）
├── manifest.json              # 应用配置
├── pages.json                 # 页面路由配置
├── uni.scss                   # 全局 SCSS 变量
│
├── components/                # 组件层 (2个)
│   ├── DishDetailModal.vue    # 菜品详情弹窗
│   └── PrivacyPopup.vue       # 隐私协议弹窗
│
├── pages/                     # 页面层 (10个页面)
│   ├── index/index.vue        # 食谱首页 (TabBar)
│   ├── login/login.vue        # 登录页
│   ├── menu/menu.vue          # 菜品列表 (TabBar)
│   ├── menu/add-menu.vue      # 添加菜品
│   ├── menu/edit-menu.vue     # 编辑菜品
│   ├── profile/profile.vue    # 个人中心 (TabBar)
│   ├── profile/like-manage.vue# 点赞管理
│   ├── recipe/edit-recipe.vue # 编辑每日食谱
│   ├── agreement/agreement.vue# 用户协议
│   └── privacy/privacy.vue    # 隐私政策
│
├── utils/                     # 工具层 (4个模块)
│   ├── auth.js                # 统一登录凭证管理
│   ├── cloud.js               # 云函数调用封装（缓存+重试+去重）
│   ├── categories.js          # 餐品分类 & 餐次类型常量
│   └── like.js                # 点赞本地缓存管理
│
└── static/                    # 静态资源（logo、TabBar图标等）

uniCloud-aliyun/
└── cloudfunctions/
    ├── login/                 # 账号密码登录
    ├── register/              # 用户注册
    ├── wx-login/              # 微信登录
    ├── updateUser/            # 更新用户信息
    ├── getMenu/               # 获取菜品列表
    ├── addMenu/               # 添加菜品
    ├── updateMenu/            # 更新菜品
    ├── deleteMenu/            # 删除菜品
    ├── getRecipe/             # 获取每日食谱
    ├── addRecipe/             # 添加到食谱
    ├── removeRecipe/          # 从食谱移除
    ├── likeMenu/              # 点赞/取消
    ├── resetLikes/            # 重置点赞
    ├── getLikedUsers/         # 获取点赞用户
    └── common/
        ├── check-auth/        # 公共鉴权模块
        ├── security-check/    # 内容安全检测模块
        └── config/            # 微信配置
```

**统计**: 10个页面 + 2个组件 + 4个工具模块 + 15个云函数(含3个公共模块) + 4个数据库集合

---

## 四、数据库设计

### 4.1 users (用户表)
| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| username | String | 用户名（唯一） |
| password | String | MD5 加密密码 |
| role | String | 角色：admin / user |
| avatar | String | 头像 URL |
| wx_openid | String | 微信 openid |
| token | String | 登录 token |
| token_expiry | Number | token 过期时间戳 |
| created_at | Number | 注册时间 |
| last_login_at | Number | 最后登录时间 |

### 4.2 recipes (菜品表)
| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| name | String | 菜品名称 |
| image | String | 图片 URL (cloud:// 格式) |
| category | String | 分类名称 |
| likes | Number | 点赞数 |
| created_at | Number | 创建时间 |

### 4.3 daily_recipes (每日食谱表)
| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| date | String | 日期 (YYYY-MM-DD) |
| meal_type | String | 餐次 (breakfast/lunch/dinner) |
| recipe_id | String | 菜品ID (关联 recipes) |
| created_at | Number | 创建时间 |

### 4.4 user_likes (用户点赞表)
| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 主键 |
| user_id | String | 用户ID |
| recipe_id | String | 菜品ID |
| created_at | Number | 点赞时间 |

---

## 五、核心功能详解

### 5.1 用户系统
- **微信登录（主要）**: `uni.login` 获取 code → `wx-login` 云函数 → jscode2session 换 openid → 内容安全检测（头像+昵称）→ 注册/更新用户 → 生成 token
- **账号密码登录（次要）**: 用户名 + MD5 密码验证 → 生成 token
- **Token 管理**: 5小时有效期，auth.js 统一管理，过期自动清除并跳转登录页
- **权限控制**: check-auth 公共模块提供 `requireAuth` (401) 和 `requireAdmin` (403) 两级鉴权

### 5.2 菜谱管理
- **食谱首页**: 左侧分类侧边栏 (9分类) + 右侧菜品列表，支持日期选择（明天到7天后）和餐次切换（早/中/晚）
- **菜品列表**: 分页加载（首次20条，滚动加载更多），管理员可编辑/删除
- **添加/编辑菜品**: 表单提交 + 图片上传到云存储，含内容安全检测
- **每日食谱**: 管理员将菜品添加到指定日期和餐次，支持移除

### 5.3 点赞系统
- **乐观更新**: 前端先更新 UI，失败后回滚
- **原子操作**: 云函数使用 `db.command.inc(1/-1)` 保证并发安全
- **双表记录**: 同时更新 `recipes.likes` 和 `user_likes` 集合
- **本地缓存**: like.js 按用户 ID 隔离存储，减少网络请求
- **点赞管理**: 管理员可查看统计、单个重置、全部重置

### 5.4 内容安全体系
- **图片审核**: 调用微信 `imgSecCheck` API，手动构建 multipart form-data
- **文本审核**: 调用微信 `msgSecCheck` API，支持 v1/v2 接口
- **access_token 缓存**: 提前5分钟刷新，避免过期
- **覆盖场景**: 用户头像、昵称、菜品名称、菜品图片
- **异常放行**: API 调用失败时不阻塞用户操作
- **403 拦截**: 前端 cloud.js 统一拦截，页面弹 Modal 提示"含违规信息"

### 5.5 云函数调用封装 (cloud.js)
- **双层缓存**: 内存 Map + 本地 Storage 持久化
- **TTL**: 默认 60 秒
- **LRU 限制**: 最大 100 条缓存
- **请求去重**: 相同请求复用 Promise
- **超时重试**: 默认 15 秒超时，最多重试 2 次
- **请求取消**: 支持 cancelRequest
- **错误处理**: 401 自动清理登录状态，403 特殊处理

---

## 六、问题分析

### P0 级 — 安全隐患（需立即处理）

| # | 问题 | 位置 | 风险 |
|---|------|------|------|
| 1 | **微信 Secret 硬编码** | `config/index.js` | Secret 明文暴露在代码中，可被反编译获取，攻击者可冒用小程序身份 |
| 2 | **密码 MD5 无盐哈希** | `check-auth/index.js`, `login/index.js`, `register/index.js` | MD5 已不安全，无盐哈希容易被彩虹表破解 |

**建议**:
- Secret 迁移到 uniCloud 环境变量（`cloudfunctions_config` 或 `process.env`）
- 密码改用 bcrypt 或 scrypt 加盐哈希

### P1 级 — 功能缺陷

| # | 问题 | 说明 |
|---|------|------|
| 1 | 点赞无防重复 | 用户可短时间内多次点赞，无频率限制 |
| 2 | likeMenu 未校验 action | 未严格校验 action 参数为 "like"/"unlike" |
| 3 | register.vue 为死代码 | 注册功能已迁移到 login.vue，但 register 云函数和页面仍保留 |
| 4 | 图片检测时机不当 | 安全检测在"上传成功后"才执行，违规图片已消耗云存储 |
| 5 | manifest.json 声明了未使用的地理位置权限 | 不必要的权限声明可能导致审核问题 |
| 6 | wx-login 返回 code:0，其他云函数用 code:200 | 响应格式不统一 |

### P2 级 — 工程规范

| # | 问题 | 说明 |
|---|------|------|
| 1 | 缺少请求日志 | 云函数无统一日志记录，排障困难 |
| 2 | 分页名存实亡 | getMenu 的 pageSize 默认 500/1000，未真正分页 |
| 3 | cloud.js 缓存 key 无用户隔离 | 不同用户可能读到相同缓存 |
| 4 | auth.js 与 check-auth 各维护一份 TOKEN_EXPIRE_MS | 前后端常量应统一 |
| 5 | 前端代码复用率低 | 食谱页和菜品列表页的侧边栏逻辑重复 |

### P3 级 — 待优化

| # | 问题 | 说明 |
|---|------|------|
| 1 | 无 ESLint / Prettier | 代码风格无强制约束 |
| 2 | 无单元测试 | 关键逻辑无测试覆盖 |
| 3 | 无状态管理库 | 使用本地存储替代，复杂状态管理困难 |
| 4 | 无分享配置 | 未配置小程序分享功能 |
| 5 | 根目录存在 `nul` 异常文件 | Windows 重定向产生的垃圾文件 |

---

## 七、已修复问题（历史记录）

以下 P0 级问题已在 2026-06-28 修复：
- ~~`src/pages/index/index.vue` 点赞函数使用未导入的 `addLike`/`removeLike`~~
- ~~修改密码流程 Bug：数据库 MD5 与明文比较、新密码明文存储、未校验 token~~
- ~~`resetLikes` 云函数忽略 `id`，单菜重置会清空全部点赞~~
- ~~`DishDetailModal` 点赞后 `update:menu` 事件无父组件绑定~~

以下 P1 级问题已修复：
- ~~分类数据硬编码~~ → 已修复（categories.js 统一管理）
- ~~登录凭证管理脆弱~~ → 已修复（auth.js 重构）
- ~~多个云函数复制粘贴 checkAdmin~~ → 已修复（check-auth 公共模块）

---

## 八、架构亮点

1. **Serverless 架构**: 纯 uniCloud 后端，无需管理服务器，按需扩缩
2. **公共模块复用**: check-auth 和 security-check 被多个云函数引用，避免代码重复
3. **企业级云函数封装**: cloud.js 提供缓存、去重、重试、取消等高级功能
4. **乐观更新**: 点赞功能先更新 UI 再请求服务器，提升用户体验
5. **内容安全全覆盖**: 头像、昵称、菜品名、菜品图片全链路安全检测
6. **统一的分类常量管理**: categories.js 消除了硬编码，前后端一致

---

## 九、改进建议优先级

| 优先级 | 建议 | 预期收益 |
|--------|------|----------|
| 紧急 | 微信 Secret 迁移到环境变量 | 消除最大安全隐患 |
| 紧急 | 密码哈希改用 bcrypt | 防止密码泄露 |
| 高 | 点赞防重复（频率限制 + 唯一索引） | 防止刷赞 |
| 高 | 统一云函数响应格式 | 提升代码一致性 |
| 高 | 图片检测前置到上传前 | 减少存储浪费 |
| 中 | 添加 ESLint + Prettier | 提升代码质量 |
| 中 | 实现真正的分页 | 优化性能 |
| 中 | cloud.js 缓存 key 加用户隔离 | 防止数据串 |
| 低 | 引入 Pinia 状态管理 | 改善状态管理 |
| 低 | 删除死代码 (register.vue) | 减少维护负担 |
| 低 | 添加单元测试 | 提升可靠性 |

---

*报告完*

# 「知味鉴评」小程序项目分析报告

> 分析时间：2026-07-04 | 版本：1.0.2 | 状态：更新（含已修复项回溯）

---

## 一、项目概览

| 项目 | 内容 |
|------|------|
| **项目名称** | 知味鉴评 / Zz食堂管理 |
| **技术栈** | UniApp (Vue 3 + Vite) + uniCloud (阿里云) |
| **支持平台** | 微信小程序、H5 等 |
| **主要功能** | 食堂菜谱管理、每日食谱编排、用户点赞点评 |
| **AppID** | wxd87845485f8050eb |

---

## 二、项目架构

### 2.1 前端架构 (10 个页面)

```
src/
├── App.vue                      # 应用根组件（隐私协议、欢迎弹窗、登录检查）
├── pages/
│   ├── index/index.vue           # Tab1 - 今日食谱主页
│   ├── menu/menu.vue             # Tab2 - 菜品库（分类筛选、无限滚动）
│   ├── menu/add-menu.vue         # 添加菜品
│   ├── menu/edit-menu.vue        # 编辑菜品
│   ├── profile/profile.vue       # Tab3 - 个人中心
│   ├── profile/like-manage.vue   # 点赞管理（管理员）
│   ├── recipe/edit-recipe.vue    # 编辑食谱（管理员）
│   ├── login/login.vue           # 登录/注册/微信授权
│   ├── agreement/agreement.vue   # 用户协议
│   └── privacy/privacy.vue       # 隐私政策
├── components/
│   ├── DishDetailModal.vue       # 菜品详情弹窗（含点赞、用户列表）
│   └── PrivacyPopup.vue          # 隐私弹窗组件
└── utils/
    ├── auth.js                   # 统一登录凭证管理
    ├── cloud.js                  # 云函数请求封装（缓存/重试/超时/去重）
    ├── categories.js             # 分类/餐次常量
    └── like.js                   # 点赞本地缓存
```

### 2.2 后端架构 (14 个云函数)

```
uniCloud-aliyun/cloudfunctions/
├── 认证模块:  login / register / wx-login
├── 用户模块:  updateUser
├── 菜品模块:  getMenu / addMenu / updateMenu / deleteMenu
├── 食谱模块:  getRecipe / addRecipe / removeRecipe
├── 互动模块:  likeMenu / getLikedUsers / resetLikes
└── 公共模块:  check-auth / security-check / config
```

### 2.3 数据集合

| 集合 | 用途 | 核心字段 |
|------|------|----------|
| `users` | 用户表 | username, password(MD5), token, token_expiry, role, avatar, wx_openid |
| `recipes` | 菜品表 | name, image, category, likes, description |
| `daily_recipes` | 每日食谱 | date, recipe_id, meal_type |
| `user_likes` | 点赞记录 | user_id, recipe_id, created_at |

---

## 三、内容安全检测系统

### 3.1 整体流程

```
用户上传内容 → 前端预处理 → 调用云函数 → security-check 检测 → 微信 API
                                                                  ↓
                                             前端 cloud.js (403拦截) ← 违规
                                             前端 showModal 提示 ← 违规
```

### 3.2 核心模块：`security-check`

| 方法 | 功能 | API | 容错策略 |
|------|------|-----|----------|
| `checkImage(fileID)` | 图片安全检测 | img_sec_check | API异常 → 放行 |
| `checkText(content, openid)` | 文本安全检测 | msg_sec_check v1/v2 | API异常 → 放行 |

### 3.3 已接入安全检测的接口

| 场景 | 云函数 | 检测内容 | 状态 |
|------|--------|----------|:--:|
| 账号注册 | `register` | 用户名文本 | ✅ |
| 账号登录/更新 | `updateUser` | 头像图片 + 昵称文本 | ✅ |
| 微信登录 | `wx-login` | 头像图片 + 昵称文本 | ✅ |
| 添加菜品 | `addMenu` | 菜品图片 + 菜名文本 | ✅ |
| 编辑菜品 | `updateMenu` | 菜品图片 + 菜名文本 | ✅ |
| 添加食谱 | `addRecipe` | 无（仅内部引用ID） | N/A |
| 删除菜品 | `deleteMenu` | 无 | ✅ |
| 点赞互动 | `likeMenu` | N/A | ✅ |

---

## 四、已修复问题（本轮迭代）

| # | 问题 | 修复方案 | 状态 |
|:--:|------|----------|:--:|
| 1 | App.vue `navigateTo` 竞态条件 — `complete` 回调在跳转时立即执行，不从协议页返回时就重置了隐私状态 | 用 `pendingAgreementReturn` 标记 + `onShow` 检测返回 | ✅ |
| 2 | `like.js` 游客分支为死代码 — 所有点赞入口已做登录前置检查 | 删除 guest 分支，精简代码 108→54 行 | ✅ |
| 3 | `index.vue:164` `likedItemsKey` 计算属性无引用 | 已删除 | ✅ |
| 4 | `addRecipe` 无安全检测误报 — 输入全是 `date`/`recipe_id`/`meal_type` 内部引用 | 确认无 UGC，无需处理 | 关闭 |

---

## 五、现存问题

### 🔴 严重 — 安全底线

| # | 问题 | 位置 | 详情 |
|:--:|------|------|------|
| **1** | **WX_SECRET 硬编码** | `common/config/index.js:11` | `7856c50604a9da66d43ab65d103e10df` 明文写在代码中。仓库泄露即可伪造登录态。应迁移到 uniCloud 环境变量或云函数 URL 参数 |
| **2** | **密码使用 MD5** | `check-auth/index.js:80-82` | MD5 是不安全哈希算法，彩虹表可秒破。应改用 bcrypt/scrypt/argon2 或至少 SHA-256 + salt |
| **3** | **likeMenu 无后端鉴权** | `likeMenu/index.js:14-18` | `verifyToken` 只查找用户，token 为空/null 时 `userId=null`，`likes` 计数器依然递增。前端有登录拦截，但通过直接调用云函数可绕过 |
| **4** | **getLikedUsers 无鉴权** | `getLikedUsers/index.js` | 任何人可通过 `recipe_id` 查询任意菜品的点赞用户列表（含昵称、头像），有隐私风险 |
| **5** | **deleteMenu 未级联删除** | `deleteMenu/index.js:16-19` | 删除菜品后 `daily_recipes` 和 `user_likes` 中的关联数据成为孤立数据，查询时可能报错 |

### 🟠 高 — 影响功能正确性和体验

| # | 问题 | 位置 | 详情 |
|:--:|------|------|------|
| **6** | **点赞按钮无防抖** | `index.vue:281`、`DishDetailModal.vue:136` | 快速双击触发两次 `likeMenu` + 乐观更新，导致并发状态错乱。建议加 `disabled` 状态或防抖锁 |
| **7** | **watch 无防抖** | `index.vue:167-173`、`edit-recipe.vue:254-257` | 快速切换餐别/分类会连续发起多次请求前一次还未完成。建议加 `debounce` |
| **8** | **头像上传与资料更新非原子操作** | `profile.vue:359-381` | `saveProfile()` 先上传头像再调 `updateUserInfo`。上传成功但 `updateUser` 失败时头像已占用云空间且数据不一致 |
| **9** | **loginTimestamp hack** | `profile.vue:213,217` | `const _ = this.loginTimestamp` 仅用于触发 `isLoggedIn`/`isAdmin` 重新求值，是副作用依赖模式。建议直接用方法调用代替 computed |
| **10** | **resetLikes 全量操作风险** | `resetLikes/index.js:17-18` | `recipes.where({})` 和 `user_likes.where({})` 全量更新/删除，数据量大时可能超时或触达限制，且影响所有菜品 |

### 🟡 中 — 建议优化

| # | 问题 | 位置 | 详情 |
|:--:|------|------|------|
| **11** | **图片无懒加载** | `index.vue:79-84`、`menu.vue:39-44`、`like-manage.vue:60` 等 | 所有 `<image>` 未加 `lazy-load` 属性，列表页图片较多影响首屏 |
| **12** | **v-for key fallback 用 index** | `index.vue:74`、`menu.vue:34` | `:key="item.id \|\| index"` 在 id 为空时退化到 index，列表重排会导致渲染异常 |
| **13** | **弹窗用 v-if 而非 v-show** | `profile.vue:91-92,137-138` | 编辑/密码弹窗每次打开都重建 DOM，表单输入状态丢失。改用 `v-show` |
| **14** | **getMenu 返回格式不统一** | `getMenu/index.js` | 单条查询返回 `data: { id, name... }`，列表查询返回 `data: { list, total... }`，前端需要多分支判断 |
| **15** | **cloud.js cacheKey 和 pendingKey 重复** | `cloud.js:44,59` | 两者生成逻辑完全一致（`${name}:${JSON.stringify(data)}`），可合并为一个变量 |
| **16** | **sidebar 硬编码 px** | `index.vue:373`、`menu.vue:342` | `top: 12px` 在不同屏幕/自定义导航栏下定位不一致，应使用 rpx 或计算 |
| **17** | **navigateTo 方法名误导** | `profile.vue:314-326` | 命名为 `navigateTo(page)` 暗示页面跳转，实际只弹 toast "功能开发中"，建议改名或添加注释 |
| **18** | **wx-login 返回 code 格式不一致** | `wx-login/index.js:108` | 返回 `code: 0`，其他云函数统一返回 `code: 200`。目前 `cloud.js:122` 兼容了两种，但不够整洁 |
| **19** | **saveLikeStatus 空方法** | `index.vue:338-340` | `onHide` 中调用的空方法，无实际作用。like 状态已通过 `addLike/removeLike` 实时持久化 |

### 🟢 低 — 可后续改善

| # | 问题 | 位置 | 详情 |
|:--:|------|------|------|
| **20** | 密码无复杂度校验 | `profile.vue:422-429` | 仅检查 `>= 6` 位，可增加字母+数字要求 |
| **21** | 表单输入无长度/特殊字符过滤 | `add-menu.vue`、`edit-menu.vue`、`profile.vue` | 菜名/用户名无 maxlength 限制 |
| **22** | `index.vue` 与 `data()` 内 `formatDate` 重复 | `index.vue:135-139,208-212` | `data()` 内和 `methods` 各有一个 `formatDate`，功能相同但作用域不同 |

---

## 六、安全评分

| 维度 | 评分 | 说明 |
|------|:--:|------|
| UGC 内容安全 | ⭐⭐⭐⭐⭐ | 所有 UGC 入口（注册/登录/修改资料/菜品CRUD）均已接入 `security-check`，检测→拦截→提示链路完整 |
| 密码安全 | ⭐⭐ | MD5 加密，无 salt，彩虹表可破 |
| 凭证安全 | ⭐⭐ | WX_SECRET 硬编码在源码中 |
| 接口鉴权 | ⭐⭐⭐ | `login`/`register` 无鉴权（合理），`likeMenu`/`getLikedUsers` 鉴权缺失 |
| 权限控制 | ⭐⭐⭐⭐ | admin/user 角色分离，`check-auth` 公共模块统一管理 |
| 数据完整性 | ⭐⭐⭐ | `deleteMenu` 未级联删除关联数据 |

---

## 七、修复优先级建议

| 优先级 | 修复项 | 预计耗时 | 风险 |
|:--:|------|:--:|:--:|
| P0 | WX_SECRET 入环境变量、MD5 换 bcrypt（安全底线） | 2h | 低 |
| P1 | likeMenu/getLikedUsers 加鉴权、deleteMenu 级联删除 | 1.5h | 低 |
| P2 | 点赞防抖、watch 防抖、头像上传事务性 | 1.5h | 低 |
| P3 | 图片懒加载、v-show 替换 v-if、loginTimestamp hack 重构 | 1h | 低 |
| P4 | 密码复杂度、输入长度限制、code 格式统一、其他低优先级 | 按需 | 极低 |

---

## 八、值得肯定的设计

- ✅ **security-check 模块**：图片+文本双检测，access_token 缓存，异常时 fail-open 不阻塞用户
- ✅ **cloud.js 封装**：缓存+重试+超时+并发去重+取消机制，403/401 错误码特殊处理
- ✅ **auth.js 统一管理**：所有 token/登录状态操作集中管理，页面不直接读写 Storage
- ✅ **categories.js 常量化**：分类/餐次数据集中定义，`getCategoryName/getMealTypeName` 统一入口
- ✅ **前端鉴权前置检查**：所有敏感操作（点赞、编辑、删除）在前端先检查登录/管理员状态
- ✅ **403 错误统一处理链**：`security-check` → 云函数 → `cloud.js` reject 带 code → 页面 `showModal`
- ✅ **微信授权合规**：正确使用 `chooseAvatar` + `type="nickname"`，未使用已废弃的 `getUserProfile`
- ✅ **UI 统一**：紫/蓝色渐变主题，rpx 自适应布局

# 项目记忆

## 项目概要
- **名称**: Zz食堂管理（知味鉴评）— 食堂菜谱管理小程序
- **技术栈**: uni-app Vue 3 + Vite + SCSS（前端），uniCloud 阿里云（云函数后端）
- **架构特征**: 纯 uniCloud 后端，Express 本地服务已于 2026-06-27 删除（已弃用）
- **AppID**: __UNI__9491CC0，微信 AppID: wxd87845485f8050eb
- **最新完整分析报告**: project-analysis-report-2026-07-04.md

## 新增功能（2026-07-04）

### 内容安全检测体系 ✨
- **公共模块 `security-check`**: 微信图片审核(checkImage) + 文本审核(checkText)，access_token 带缓存
- **微信登录 `wx-login`**: 完整的微信登录流程（code换openid → 图片/文本审核 → 新用户注册/老用户更新 → 生成token）
- **用户信息修改 `updateUser`**: 修改头像/昵称时自动触发安全检测，违规返回 403
- **前端 403 处理**: cloud.js 统一拦截 403，login.vue 和 profile.vue 弹 Modal 提示"含违规信息"

### 内容安全调用链
- 微信登录: `上传头像到云存储 → wx-login → checkImage(头像) + checkText(昵称) → 不通过返回403`
- 修改资料: `上传头像到云存储 → updateUser → checkImage(头像) + checkText(昵称) → 不通过返回403`
- 前端: `403 → cloud.js 特殊处理(err.code=403) → 页面捕获 → uni.showModal 提示`

## 关键问题（需关注）

### P0 级 — 待处理 🚨
- **微信 Secret 硬编码**: `security-check/index.js` 和 `wx-login/index.js` 明文存储 `SECRET`，需迁移到环境变量
- **密码 MD5 无盐哈希**: 需改为 bcrypt 或 scrypt

### P0 级 — 已全部修复（2026-06-28）
- ~~`src/pages/index/index.vue` 点赞函数使用未导入的 `addLike`/`removeLike`~~ → 已修复
- ~~修改密码流程 Bug：数据库 MD5 与明文比较、新密码明文存储、未校验 token~~ → 已修复
- ~~`resetLikes` 云函数忽略 `id`，单菜重置会清空全部点赞~~ → 已修复
- ~~`DishDetailModal` 点赞后 `update:menu` 事件无父组件绑定~~ → 已修复

### P1 级 — 部分修复
- 点赞无防重复；`likeMenu` 未校验 `action`
- ~~分类数据硬编码~~ → 已修复（categories.js 统一管理）
- ~~登录凭证管理脆弱~~ → 已修复（auth.js 重构）
- ~~多个云函数复制粘贴 checkAdmin~~ → 已修复（check-auth 公共模块）
- `manifest.json` 声明了未使用的地理位置权限
- `register.vue` 为死代码
- `wx-login` 返回值 `code: 0`，其他云函数用 `code: 200`，不够统一
- 图片检测在"上传成功后"才执行，违规图片已消耗存储

### P2 级 — 待处理
- 缺少请求日志；缺少完整 DB Schema 文档
- 前端代码复用率低
- `cloud.js` 缓存 key 未做用户隔离
- 分页逻辑名存实亡（pageSize 500/1000）
- auth.js 与 check-auth 各维护一份 TOKEN_EXPIRE_MS，应统一

### P3 级 — 待处理
- 缺少 ESLint/Prettier、单元测试、分享配置、状态管理库
- 根目录存在 `nul` 异常文件

## 项目结构
- src/pages/: 10个页面（3 TabBar + 7 子页面）
- uniCloud-aliyun/: 14个云函数（含 2 个公共模块: check-auth + security-check）
- src/utils/: 4 个工具模块（auth / cloud / categories / like）
- src/components/: 2 个组件（DishDetailModal / PrivacyPopup）
- 数据库集合: users / recipes / daily_recipes / user_likes
- 无状态管理库（用本地存储替代）

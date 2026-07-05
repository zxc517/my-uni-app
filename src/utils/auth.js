/**
 * 统一登录凭证管理模块
 * --------------------------------------
 * 所有页面/组件统一从此模块导入鉴权方法，
 * 禁止在页面中直接读写 token / currentUser / loginTime。
 */

const TOKEN_EXPIRE_MS = 5 * 60 * 60 * 1000   // 5 小时（token 过期）
const WELCOME_RESHOW_MS = 5 * 60 * 60 * 1000   // 5 小时（欢迎弹窗重显间隔）
const STORAGE_KEYS = {
  TOKEN: 'token',
  CURRENT_USER: 'currentUser',
  LOGIN_TIME: 'loginTime',
  WELCOME_SHOWN: 'welcomeShown',
  WELCOME_SHOWN_TIME: 'welcomeShownTime'
}

// ========== 内部工具 ==========

function getStorageJSON(key) {
  try {
    const v = uni.getStorageSync(key)
    if (!v) return null
    return typeof v === 'string' ? JSON.parse(v) : v
  } catch (e) {
    return null
  }
}

function setStorageJSON(key, value) {
  try {
    uni.setStorageSync(key, JSON.stringify(value))
  } catch (e) {}
}

// ========== 公开 API ==========

/**
 * 获取原始 token 字符串（不做过期检查）
 */
export function getToken() {
  try {
    return uni.getStorageSync(STORAGE_KEYS.TOKEN) || ''
  } catch (e) {
    return ''
  }
}

/**
 * 获取当前登录用户信息（对象）
 */
export function getCurrentUser() {
  return getStorageJSON(STORAGE_KEYS.CURRENT_USER)
}

/**
 * 判断 token 是否仍然存在且未过期
 * —— 唯一权威的登录状态判断方法
 */
export function isLoggedIn() {
  const token = getToken()
  if (!token) return false
  return isTokenValid()
}

/**
 * 判断 token 是否未过期（需与 getToken() 配合使用）
 */
export function isTokenValid() {
  const loginTime = parseInt(uni.getStorageSync(STORAGE_KEYS.LOGIN_TIME) || '0', 10)
  if (!loginTime) return false
  return Date.now() - loginTime <= TOKEN_EXPIRE_MS
}

/**
 * 设置登录状态（登录成功后调用）
 * @param {string} token
 * @param {object} user - { id, username, role, avatar }
 */
export function setLoginState(token, user) {
  try {
    uni.setStorageSync(STORAGE_KEYS.TOKEN, token)
    uni.setStorageSync(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user))
    uni.setStorageSync(STORAGE_KEYS.LOGIN_TIME, Date.now())
  } catch (e) {}
}

/**
 * 清除登录状态（登出 或 过期时调用）
 * @param {object} options
 * @param {boolean} options.silent - 是否静默清除（不弹提示）
 * @param {boolean} options.redirect - 是否跳转到登录页
 */
export function clearLoginState(options = {}) {
  const { silent = false, redirect = false } = options
  try {
    uni.removeStorageSync(STORAGE_KEYS.TOKEN)
    uni.removeStorageSync(STORAGE_KEYS.CURRENT_USER)
    uni.removeStorageSync(STORAGE_KEYS.LOGIN_TIME)
  } catch (e) {}

  if (!silent) {
    uni.showToast({ title: '登录已过期，请重新登录', icon: 'none', duration: 2000 })
  }
  if (redirect) {
    setTimeout(() => {
      uni.reLaunch({ url: '/pages/login/login' })
    }, 1500)
  }
}

/**
 * 检查 token 是否过期，若过期则清除登录状态并提示
 * —— 在 App.onShow / 页面.onShow 中调用
 * @param {object} options
 * @param {boolean} options.redirect - 过期后是否跳转登录页
 * @returns {boolean} 当前是否有有效登录
 */
export function checkTokenValidity(options = {}) {
  const { redirect = false } = options
  const token = getToken()
  if (!token) return false

  if (!isTokenValid()) {
    clearLoginState({ silent: false, redirect })
    return false
  }
  return true
}

/**
 * 判断当前用户是否为管理员
 */
export function isAdmin() {
  const user = getCurrentUser()
  if (!user || !user.id) return false
  const role = (user.role || '').toLowerCase()
  const adminRoles = ['admin', '管理员', 'super', 'superadmin', 'super_admin']
  return adminRoles.some(r => role === r || role.includes('admin') || role.includes('管理员'))
}

/**
 * 获取当前用户角色
 */
export function getUserRole() {
  const user = getCurrentUser()
  return user ? (user.role || 'user') : 'guest'
}

/**
 * 退出登录（用户主动操作）
 */
export function logout() {
  clearLoginState({ silent: false, redirect: true })
}

// ========== 欢迎弹窗控制 ==========

/**
 * 检查是否需要显示欢迎弹窗
 *（在 App.vue 的 tryShowWelcome 中调用）
 * @returns {boolean} true 表示需要显示
 */
export function shouldShowWelcome() {
  try {
    const shown = uni.getStorageSync(STORAGE_KEYS.WELCOME_SHOWN)
    console.log('[shouldShowWelcome] WELCOME_SHOWN =', shown, typeof shown)
    // 兼容历史数据：如果是字符串 'true' 也视为已显示
    if (shown === true || shown === 'true') {
      // 已显示过，检查是否需要重新显示（每 5 小时一次）
      const shownTime = parseInt(uni.getStorageSync(STORAGE_KEYS.WELCOME_SHOWN_TIME) || '0', 10)
      console.log('[shouldShowWelcome] shownTime =', shownTime, 'now =', Date.now(), 'diff(h)=', (Date.now() - shownTime) / 3600000)
      if (shownTime && Date.now() - shownTime > WELCOME_RESHOW_MS) {
        // 超过 5 小时，清除标记，允许重新显示
        console.log('[shouldShowWelcome] 超过5小时，清除标记，允许重新显示')
        try {
          uni.removeStorageSync(STORAGE_KEYS.WELCOME_SHOWN)
          uni.removeStorageSync(STORAGE_KEYS.WELCOME_SHOWN_TIME)
        } catch (e) {}
        return true
      }
      console.log('[shouldShowWelcome] 未超过5小时，不显示')
      return false
    }
    console.log('[shouldShowWelcome] 从未显示过，允许显示')
    return true
  } catch (e) {
    console.error('[shouldShowWelcome] 异常：', e)
    return true
  }
}

/**
 * 标记欢迎弹窗已显示
 */
export function markWelcomeShown() {
  try {
    uni.setStorageSync(STORAGE_KEYS.WELCOME_SHOWN, true)
    uni.setStorageSync(STORAGE_KEYS.WELCOME_SHOWN_TIME, Date.now())
  } catch (e) {}
}

export { TOKEN_EXPIRE_MS, WELCOME_RESHOW_MS }

/**
 * 云函数统一鉴权公共模块
 * -----------------------------------
 * 使用方法：
 *   const { verifyToken, requireAdmin } = require('check-auth')
 *
 * 所有云函数统一从此模块鉴权，
 * 禁止在各云函数中手写 token / admin 校验逻辑。
 */

'use strict'

const crypto = require('crypto')

const TOKEN_EXPIRE_MS = 5 * 60 * 60 * 1000   // 5 小时

/**
 * 通过 token 查找用户
 * @param {object} db   - uniCloud.database() 实例
 * @param {string} token - 请求中的 token
 * @returns {object|null} user 对象，不存在或已过期返回 null
 */
async function verifyToken(db, token) {
  if (!token) return null

  const res = await db.collection('users').where({ token }).get()
  if (res.data.length === 0) return null

  const user = res.data[0]
  // 检查 token_expiry 是否过期（与 login/index.js 的字段名保持一致）
  if (user.token_expiry && user.token_expiry < Date.now()) {
    // 清除过期 token
    await db.collection('users').doc(user._id).update({
      token: db.command.remove(),
      token_expiry: db.command.remove()
    })
    return null
  }
  return user
}

/**
 * 要求 token 有效，否则抛出 401 错误
 * @returns {object} user 对象
 * @throws 返回 { code: 401, message: '...' }
 */
async function requireAuth(db, token) {
  const user = await verifyToken(db, token)
  if (!user) {
    throw { code: 401, message: '登录已过期，请重新登录' }
  }
  return user
}

/**
 * 要求管理员权限，否则抛出 403 错误
 * @returns {object} user 对象（已是管理员）
 * @throws 返回 { code: 403, message: '...' } 或 401
 */
async function requireAdmin(db, token) {
  const user = await requireAuth(db, token)
  const role = (user.role || '').toLowerCase()
  const isAdmin =
     role === 'admin' ||
     role === '管理员' ||
     role.includes('admin') ||
     role.includes('管理员') ||
     role === 'super' ||
     role === 'superadmin'

  if (!isAdmin) {
    throw { code: 403, message: '权限不足，需要管理员身份' }
  }
  return user
}

/**
 * 生成密码 MD5（与 login/register 保持一致）
 */
function md5(password) {
  return crypto.createHash('md5').update(password).digest('hex')
}

module.exports = {
  verifyToken,
  requireAuth,
  requireAdmin,
  md5,
  TOKEN_EXPIRE_MS
}

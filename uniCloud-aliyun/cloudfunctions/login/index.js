'use strict';

const { md5, TOKEN_EXPIRE_MS } = require('check-auth')
const crypto = require('crypto')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { username, password } = event

  try {
    if (!username || !password) {
      return {
        code: 400,
        message: '用户名或密码不能为空'
      }
    }

    const encryptedPassword = md5(password)

    const userRes = await db.collection('users').where({
      username: username,
      password: encryptedPassword
    }).get()

    if (userRes.data.length > 0) {
      const user = userRes.data[0]
      const token = crypto.randomBytes(16).toString('hex')

      await db.collection('users').doc(user._id).update({
        token: token,
        token_expiry: Date.now() + TOKEN_EXPIRE_MS,
        last_login_at: Date.now()
      })

      return {
        code: 200,
        message: '登录成功',
        data: {
          token,
          user: {
            id: user._id,
            username: user.username,
            role: user.role || 'user',
            avatar: user.avatar || '',
            createdAt: user.created_at
          }
        }
      }
    }

    return {
      code: 401,
      message: '用户名或密码错误'
    }
  } catch (e) {
    console.error('login error:', e)
    return {
      code: 500,
      message: e.message || '登录失败'
    }
  }
}

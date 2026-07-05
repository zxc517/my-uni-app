'use strict';
const crypto = require('crypto')
const { checkText } = require('security-check')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { username, password } = event
  
  try {
    if (!username || !password) {
      return {
        code: 400,
        message: '用户名和密码不能为空'
      }
    }
    
    if (username.length < 3 || username.length > 20) {
      return {
        code: 400,
        message: '用户名长度必须在3-20个字符之间'
      }
    }
    
    if (password.length < 6) {
      return {
        code: 400,
        message: '密码长度至少6位'
      }
    }

    // 内容安全检测：用户名文本检测
    const textResult = await checkText(username)
    if (!textResult.pass) {
      return { code: 403, message: textResult.errmsg || '用户名含有违规信息，请更换' }
    }
    
    const existUser = await db.collection('users').where({
      username: username
    }).get()
    
    if (existUser.data.length > 0) {
      return {
        code: 400,
        message: '用户名已存在'
      }
    }
    
    const encryptedPassword = crypto.createHash('md5').update(password).digest('hex')
    
    const res = await db.collection('users').add({
      username: username,
      password: encryptedPassword,
      role: 'user',
      avatar: '',
      created_at: Date.now()
    })
    
    if (res.id) {
      return {
        code: 201,
        message: '注册成功'
      }
    }
    
    return {
      code: 500,
      message: '注册失败'
    }
  } catch (e) {
    console.error('register error:', e)
    return {
      code: 500,
      message: e.message || '注册失败'
    }
  }
}
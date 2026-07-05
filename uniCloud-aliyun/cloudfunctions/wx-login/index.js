/**
 * 微信登录云函数
 * 
 * 功能：
 * 1. 接收前端传来的 code、avatar、nickname
 * 2. 用 code 调用微信接口换取 openid
 * 3. 对头像图片和昵称文本进行内容安全检测
 * 4. 根据 openid 查找用户，不存在则创建
 * 5. 更新用户的头像和昵称
 * 6. 生成 token 并返回
 */

const { WX_APPID, WX_SECRET } = require('config')

exports.main = async (event, context) => {
  const { code, avatar, nickname } = event

  // 参数校验
  if (!code) {
    return { code: 400, message: '缺少 code 参数' }
  }

  try {
    // 1. 用 code 换取 openid
    const res = await uniCloud.httpclient.request('https://api.weixin.qq.com/sns/jscode2session', {
      method: 'GET',
      data: {
        appid: WX_APPID,
        secret: WX_SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    })

    const data = JSON.parse(res.data.toString())
    if (!data.openid) {
      return { code: 500, message: '获取 openid 失败：' + (data.errmsg || '未知错误') }
    }

    const openid = data.openid

    // 2. 内容安全检测
    const { checkImage, checkText } = require('security-check')

    // 检测头像图片
    if (avatar) {
      const imgResult = await checkImage(avatar)
      if (!imgResult.pass) {
        return { code: 403, message: imgResult.errmsg || '头像含有违规信息，请更换' }
      }
    }

    // 检测昵称文本
    if (nickname) {
      const textResult = await checkText(nickname, openid)
      if (!textResult.pass) {
        return { code: 403, message: textResult.errmsg || '昵称含有违规信息，请修改' }
      }
    }

    // 3. 根据 openid 查找用户
    const db = uniCloud.database()
    const userCollection = db.collection('users')
    const userResult = await userCollection.where({ wx_openid: openid }).get()

    let user

    if (userResult.data.length === 0) {
      // 4. 用户不存在，创建新用户
      const now = Date.now()
      const result = await userCollection.add({
        username: nickname || '微信用户',
        avatar: avatar || '',
        wx_openid: openid,
        role: 'user',
        created_at: now,
        updated_at: now
      })

      const newUserResult = await userCollection.doc(result.id).get()
      user = newUserResult.data[0]
    } else {
      // 5. 用户已存在，更新头像和昵称
      user = userResult.data[0]
      const updateData = { updated_at: Date.now() }
      if (nickname) updateData.username = nickname
      if (avatar) updateData.avatar = avatar

      await userCollection.doc(user._id).update(updateData)

      const updatedUserResult = await userCollection.doc(user._id).get()
      user = updatedUserResult.data[0]
    }

    // 6. 生成 token
    const { md5, TOKEN_EXPIRE_MS } = require('check-auth')
    const token = md5(openid + Date.now() + Math.random())
    const token_expiry = Date.now() + TOKEN_EXPIRE_MS

    // 7. 将 token 和 token_expiry 存储到用户记录中
    await userCollection.doc(user._id).update({
      token: token,
      token_expiry: token_expiry
    })

    // 8. 返回 token 和用户信息
    return {
      code: 0,
      token: token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        avatar: user.avatar
      }
    }

  } catch (e) {
    console.error('微信登录失败：', e)
    return { code: 500, message: '微信登录失败：' + e.message }
  }
}

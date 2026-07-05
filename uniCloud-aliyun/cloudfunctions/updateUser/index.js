'use strict'

const { requireAuth, md5 } = require('check-auth')
const { checkImage, checkText } = require('security-check')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { username, avatar, oldPassword, newPassword, token } = event

  try {
    const user = await requireAuth(db, token)

    // 内容安全检测：如果更新了头像，检测图片
    if (avatar && avatar !== user.avatar) {
      const imgResult = await checkImage(avatar)
      if (!imgResult.pass) {
        return { code: 403, message: imgResult.errmsg || '头像含有违规信息，请更换' }
      }
    }

    // 内容安全检测：如果更新了昵称，检测文本
    if (username && typeof username === 'string' && username !== user.username) {
      const textResult = await checkText(username, user.wx_openid || '')
      if (!textResult.pass) {
        return { code: 403, message: textResult.errmsg || '昵称含有违规信息，请修改' }
      }
    }

    const updateData = {}

    if (oldPassword && newPassword) {
      if (!user.password || user.password !== md5(oldPassword)) {
        return { code: 400, message: '原密码不正确' }
      }
      if (newPassword.length < 6) {
        return { code: 400, message: '新密码至少6位' }
      }
      updateData.password = md5(newPassword)
    }

    if (username) updateData.username = username
    if (avatar) updateData.avatar = avatar

    await db.collection('users').doc(user._id).update(updateData)

    return { code: 200, message: '更新成功' }
  } catch (e) {
    console.error('updateUser error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '更新失败' }
  }
}

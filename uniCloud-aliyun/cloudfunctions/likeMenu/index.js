'use strict';

const { verifyToken } = require('check-auth')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, action = 'like', token } = event

  if (!id) {
    return { code: 400, message: '菜品ID不能为空' }
  }

  try {
    let userId = null
    if (token) {
      const user = await verifyToken(db, token)
      if (user) userId = user._id
    }

    const value = action === 'like' ? 1 : -1
    await db.collection('recipes').doc(id).update({
      likes: db.command.inc(value)
    })

    if (userId) {
      if (action === 'like') {
        const existRes = await db.collection('user_likes').where({
          user_id: userId,
          recipe_id: id
        }).get()

        if (existRes.data.length === 0) {
          await db.collection('user_likes').add({
            user_id: userId,
            recipe_id: id,
            created_at: Date.now()
          })
        }
      } else {
        await db.collection('user_likes').where({
          user_id: userId,
          recipe_id: id
        }).remove()
      }
    }

    return {
      code: 200,
      message: action === 'like' ? '点赞成功' : '取消点赞成功'
    }
  } catch (e) {
    console.error('likeMenu error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '操作失败' }
  }
}

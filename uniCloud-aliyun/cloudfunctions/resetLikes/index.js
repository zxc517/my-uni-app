'use strict';

const { requireAdmin } = require('check-auth')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, token } = event

  try {
    await requireAdmin(db, token)

    if (id) {
      await db.collection('recipes').doc(id).update({ likes: 0 })
      await db.collection('user_likes').where({ recipe_id: id }).remove()
      return { code: 200, message: '重置成功' }
    } else {
      await db.collection('recipes').where({}).update({ likes: 0 })
      await db.collection('user_likes').where({}).remove()
      return { code: 200, message: '全部重置成功' }
    }
  } catch (e) {
    console.error('resetLikes error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '重置失败' }
  }
}

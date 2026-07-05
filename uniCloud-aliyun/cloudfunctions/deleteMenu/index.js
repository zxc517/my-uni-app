'use strict';

const { requireAdmin } = require('check-auth')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, token } = event

  try {
    await requireAdmin(db, token)

    if (!id) {
      return { code: 400, message: '菜品ID不能为空' }
    }

    const res = await db.collection('recipes').doc(id).remove()

    if (res.deleted > 0) {
      return { code: 200, message: '删除成功' }
    }

    return { code: 500, message: '删除失败' }
  } catch (e) {
    console.error('deleteMenu error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '删除失败' }
  }
}

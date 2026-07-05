'use strict';

const { requireAdmin } = require('check-auth')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { date, recipe_id, meal_type = 'lunch', token } = event

  try {
    await requireAdmin(db, token)

    if (!date) {
      return { code: 400, message: '日期不能为空' }
    }

    if (!recipe_id) {
      return { code: 400, message: '菜品ID不能为空' }
    }

    const existRes = await db.collection('daily_recipes').where({
      date: date,
      recipe_id: recipe_id,
      meal_type: meal_type
    }).get()

    if (existRes.data.length === 0) {
      return { code: 404, message: '该菜品不在该餐次食谱中' }
    }

    const res = await db.collection('daily_recipes').doc(existRes.data[0]._id).remove()

    if (res.deleted > 0) {
      return { code: 200, message: '移除成功' }
    }

    return { code: 500, message: '移除失败' }
  } catch (e) {
    console.error('removeRecipe error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '移除失败' }
  }
}

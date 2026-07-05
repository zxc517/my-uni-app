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

    if (existRes.data.length > 0) {
      return { code: 400, message: '该菜品已在该餐次食谱中' }
    }

    const res = await db.collection('daily_recipes').add({
      date: date,
      recipe_id: recipe_id,
      meal_type: meal_type,
      created_at: Date.now()
    })

    if (res.id) {
      return { code: 201, message: '添加成功', data: { id: res.id } }
    }

    return { code: 500, message: '添加失败' }
  } catch (e) {
    console.error('addRecipe error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '添加失败' }
  }
}

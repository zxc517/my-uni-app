'use strict';

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { date, meal_type } = event

  let queryDate = date
  if (!queryDate) {
    const today = new Date()
    queryDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  }

  const recipeQuery = { date: queryDate }
  if (meal_type) {
    recipeQuery.meal_type = meal_type
  }

  try {
    const recipeRes = await db.collection('daily_recipes').where(recipeQuery).get()

    if (!recipeRes.data || recipeRes.data.length === 0) {
      return {
        code: 200,
        data: { date: queryDate, list: [] }
      }
    }

    const dailyItems = recipeRes.data
    const recipeIds = dailyItems.map(item => item.recipe_id).filter(Boolean)

    if (recipeIds.length === 0) {
      return {
        code: 200,
        data: { date: queryDate, list: [] }
      }
    }

    const menuRes = await db.collection('recipes')
      .where({ _id: db.command.in(recipeIds) })
      .get()

    const mealTypeMap = {}
    for (const d of dailyItems) {
      if (d.recipe_id) {
        mealTypeMap[d.recipe_id] = d.meal_type || meal_type || 'lunch'
      }
    }

    const list = (menuRes.data || []).map(item => {
      return {
        id: item._id,
        name: item.name || '',
        image: item.image || '',
        category: item.category || '其他',
        likes: item.likes || 0,
        meal_type: mealTypeMap[item._id] || meal_type || 'lunch'
      }
    })

    return {
      code: 200,
      data: { date: queryDate, list }
    }
  } catch (e) {
    console.error('getRecipe error:', e)
    return {
      code: 500,
      message: e.message || '查询失败',
      data: { date: queryDate, list: [] }
    }
  }
}
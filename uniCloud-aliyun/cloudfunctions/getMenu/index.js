'use strict';

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, category } = event

  if (id) {
    try {
      const one = await db.collection('recipes').doc(id).get()
      if (!one.data || one.data.length === 0) {
        return { code: 404, message: '菜品不存在' }
      }
      const item = Array.isArray(one.data) ? one.data[0] : one.data
      return {
        code: 200,
        data: {
          id: item._id,
          name: item.name || '',
          image: item.image || '',
          category: item.category || '其他',
          categoryId: item.categoryId || 0,
          likes: item.likes || 0,
          description: item.description || '',
          meal_type: item.meal_type || '',
          createdAt: item.created_at
        }
      }
    } catch (e) {
      console.error('getMenu by id error:', e)
      return { code: 500, message: e.message || '查询失败' }
    }
  }

  try {
    const page = parseInt(event.page) || 1
    const pageSize = parseInt(event.pageSize) || 20
    const skip = (page - 1) * pageSize
    const sortBy = event.sortBy || 'created_at'
    const sortOrder = event.sortOrder || 'asc'

    let baseQuery = db.collection('recipes')
    if (category && category !== '全部') {
      baseQuery = baseQuery.where({ category: category })
    }

    const countResult = await baseQuery.count()
    const total = countResult.total || 0

    const result = await baseQuery
      .orderBy(sortBy, sortOrder)
      .skip(skip)
      .limit(pageSize)
      .get()

    const list = (result.data || []).map(item => {
      return {
        id: item._id,
        _id: item._id,
        name: item.name || '',
        image: item.image || '',
        category: item.category || '其他',
        categoryId: item.categoryId || 0,
        likes: item.likes || 0,
        description: item.description || '',
        meal_type: item.meal_type || '',
        createdAt: item.created_at
      }
    })

    return {
      code: 200,
      data: { list, total, page, pageSize, hasMore: skip + list.length < total }
    }
  } catch (e) {
    console.error('getMenu error:', e)
    return {
      code: 500,
      message: e.message || '查询失败',
      data: { list: [], total: 0, hasMore: false }
    }
  }
}
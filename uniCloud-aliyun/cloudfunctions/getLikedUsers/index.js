'use strict';

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { recipe_id } = event
  
  if (!recipe_id) {
    return { code: 400, message: '菜品ID不能为空' }
  }
  
  try {
    const likesRes = await db.collection('user_likes').where({
      recipe_id: recipe_id
    }).get()
    
    const userIds = likesRes.data.map(item => item.user_id)
    
    if (userIds.length === 0) {
      return {
        code: 200,
        data: {
          list: [],
          total: 0
        }
      }
    }
    
    const usersRes = await db.collection('users').where({
      _id: db.command.in(userIds)
    }).get()
    
    const users = usersRes.data.map(user => ({
      id: user._id,
      username: user.username,
      nickname: user.nickname || user.username,  // 优先返回昵称
      avatar: user.avatar || ''  // 返回头像URL，如果有的话
    }))
    
    return {
      code: 200,
      data: {
        list: users,
        total: users.length
      }
    }
  } catch (e) {
    console.error('getLikedUsers error:', e)
    return {
      code: 500,
      message: e.message || '查询失败',
      data: { list: [], total: 0 }
    }
  }
}
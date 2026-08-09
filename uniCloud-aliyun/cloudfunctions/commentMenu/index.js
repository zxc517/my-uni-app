'use strict';

const { verifyToken, requireAuth, requireAdmin } = require('check-auth')
const { checkText } = require('security-check')

/**
 * 菜品评论云函数
 * -----------------------------------
 * action: 'add'    — 添加评论（需登录 + 文本安全检测）
 * action: 'list'   — 获取评论列表（无需登录）
 * action: 'delete' — 删除评论（仅管理员）
 */

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { action = 'list', recipe_id, content, token, comment_id } = event

  // ========== 获取评论列表 ==========
  if (action === 'list') {
    if (!recipe_id) {
      return { code: 400, message: '菜品ID不能为空' }
    }

    try {
      const commentsRes = await db.collection('dish_comments')
        .where({ recipe_id })
        .orderBy('created_at', 'desc')
        .limit(100)
        .get()

      if (commentsRes.data.length === 0) {
        return { code: 200, data: { list: [], total: 0 } }
      }

      // 批量查询评论用户信息
      const userIds = [...new Set(commentsRes.data.map(c => c.user_id))]
      const usersRes = await db.collection('users')
        .where({ _id: db.command.in(userIds) })
        .get()

      const userMap = {}
      usersRes.data.forEach(u => {
        userMap[u._id] = {
          id: u._id,
          username: u.username,
          nickname: u.nickname || u.username,
          avatar: u.avatar || ''
        }
      })

      const list = commentsRes.data.map(c => ({
        id: c._id,
        content: c.content,
        created_at: c.created_at,
        user: userMap[c.user_id] || { id: c.user_id, username: '未知用户', nickname: '未知用户', avatar: '' }
      }))

      return { code: 200, data: { list, total: list.length } }
    } catch (e) {
      console.error('commentMenu list error:', e)
      return { code: 500, message: e.message || '查询失败', data: { list: [], total: 0 } }
    }
  }

  // ========== 添加评论 ==========
  if (action === 'add') {
    if (!recipe_id) {
      return { code: 400, message: '菜品ID不能为空' }
    }
    if (!content || !content.trim()) {
      return { code: 400, message: '评论内容不能为空' }
    }
    if (content.length > 500) {
      return { code: 400, message: '评论内容不能超过500字' }
    }

    try {
      const user = await requireAuth(db, token)

      // 文本安全检测
      const textCheck = await checkText(content.trim(), user.wx_openid || '')
      if (!textCheck.pass) {
        return { code: 403, message: textCheck.errmsg || '评论内容含违规信息' }
      }

      // 写入评论
      const addRes = await db.collection('dish_comments').add({
        recipe_id,
        user_id: user._id,
        content: content.trim(),
        created_at: Date.now()
      })

      return {
        code: 200,
        message: '评论成功',
        data: {
          id: addRes.id,
          content: content.trim(),
          created_at: Date.now(),
          user: {
            id: user._id,
            username: user.username,
            nickname: user.nickname || user.username,
            avatar: user.avatar || ''
          }
        }
      }
    } catch (e) {
      console.error('commentMenu add error:', e)
      if (e && e.code) return e
      return { code: 500, message: e.message || '评论失败' }
    }
  }

  // ========== 删除评论（仅管理员） ==========
  if (action === 'delete') {
    if (!comment_id) {
      return { code: 400, message: '评论ID不能为空' }
    }

    try {
      const admin = await requireAdmin(db, token)

      const delRes = await db.collection('dish_comments').doc(comment_id).remove()

      return {
        code: 200,
        message: '删除成功',
        data: { id: comment_id }
      }
    } catch (e) {
      console.error('commentMenu delete error:', e)
      if (e && e.code) return e
      return { code: 500, message: e.message || '删除失败' }
    }
  }

  return { code: 400, message: '未知的 action' }
}

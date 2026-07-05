'use strict';

const { requireAdmin } = require('check-auth')
const { checkImage, checkText } = require('security-check')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, name, image, category, token } = event

  try {
    await requireAdmin(db, token)

    if (!id) {
      return { code: 400, message: '菜品ID不能为空' }
    }

    // 内容安全检测：菜品名称变更时检测文本
    if (name && typeof name === 'string' && name.trim()) {
      const textResult = await checkText(name.trim())
      if (!textResult.pass) {
        return { code: 403, message: textResult.errmsg || '菜品名称含有违规信息，请修改' }
      }
    }

    // 内容安全检测：菜品图片变更时检测图片
    if (image) {
      const imgResult = await checkImage(image)
      if (!imgResult.pass) {
        return { code: 403, message: imgResult.errmsg || '菜品图片含有违规信息，请更换' }
      }
    }

    const updateData = {}
    if (name) updateData.name = name.trim()
    if (image !== undefined) updateData.image = image
    if (category) updateData.category = category
    updateData.updated_at = Date.now()

    if (Object.keys(updateData).length === 1 && updateData.updated_at) {
      return { code: 400, message: '请提供要更新的内容' }
    }

    const res = await db.collection('recipes').doc(id).update(updateData)

    if (res.updated > 0) {
      return { code: 200, message: '修改成功' }
    }

    return { code: 404, message: '菜品不存在或未修改' }
  } catch (e) {
    console.error('updateMenu error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '修改失败' }
  }
}

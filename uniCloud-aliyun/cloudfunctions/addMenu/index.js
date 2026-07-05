'use strict';

const { requireAdmin } = require('check-auth')
const { checkImage, checkText } = require('security-check')

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { name, image, category, token } = event

  try {
    await requireAdmin(db, token)

    if (!name) {
      return { code: 400, message: '菜品名称不能为空' }
    }

    if (!category) {
      return { code: 400, message: '请选择菜品分类' }
    }

    // 内容安全检测：菜品名称文本检测
    const textResult = await checkText(name.trim())
    if (!textResult.pass) {
      return { code: 403, message: textResult.errmsg || '菜品名称含有违规信息，请修改' }
    }

    // 内容安全检测：菜品图片检测
    if (image) {
      const imgResult = await checkImage(image)
      if (!imgResult.pass) {
        return { code: 403, message: imgResult.errmsg || '菜品图片含有违规信息，请更换' }
      }
    }

    const res = await db.collection('recipes').add({
      name: name.trim(),
      image: image || '',
      category: category,
      likes: 0,
      created_at: Date.now()
    })

    if (res.id) {
      return { code: 201, message: '添加成功', data: { id: res.id } }
    }

    return { code: 500, message: '添加失败' }
  } catch (e) {
    console.error('addMenu error:', e)
    if (e && e.code) return e
    return { code: 500, message: e.message || '添加失败' }
  }
}

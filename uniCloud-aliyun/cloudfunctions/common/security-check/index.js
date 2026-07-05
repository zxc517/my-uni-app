'use strict'

/**
 * 微信内容安全检测公共模块
 * -----------------------------------
 * 接入微信 security.imgSecCheck 和 security.msgSecCheck
 * 用于检测用户上传的头像图片和昵称文本是否含有违规内容
 *
 * 参考文档：
 *   https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/sec-check/security.imgSecCheck.html
 *   https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/sec-check/security.msgSecCheck.html
 */

const { WX_APPID, WX_SECRET } = require('config')

// 内存缓存 access_token（同一云函数实例可复用）
let cachedAccessToken = null
let cachedTokenExpiry = 0

/**
 * 获取微信 access_token（带缓存）
 * access_token 有效期 2 小时，提前 5 分钟刷新
 */
async function getAccessToken() {
  if (cachedAccessToken && Date.now() < cachedTokenExpiry) {
    return cachedAccessToken
  }

  const res = await uniCloud.httpclient.request(
    'https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=' + WX_APPID + '&secret=' + WX_SECRET,
    { method: 'GET', dataType: 'json' }
  )

  const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
  if (!data.access_token) {
    throw new Error('获取access_token失败: ' + (data.errmsg || '未知错误'))
  }

  cachedAccessToken = data.access_token
  cachedTokenExpiry = Date.now() + (data.expires_in - 300) * 1000
  return cachedAccessToken
}

/**
 * 图片安全检测（security.imgSecCheck）
 * @param {string} fileID - 云存储文件 ID
 * @returns {Promise<{pass: boolean, errmsg?: string}>}
 */
async function checkImage(fileID) {
  if (!fileID) return { pass: true }

  try {
    const accessToken = await getAccessToken()

    // 确定图片 URL
    let fileUrl = fileID

    // 如果是 cloud:// 开头，需要先获取临时访问 URL
    // 如果已经是 https:// 开头的 CDN URL，直接使用
    if (fileID.indexOf('cloud://') === 0) {
      const tempUrlRes = await uniCloud.getTempFileURL({ fileList: [fileID] })
      fileUrl = tempUrlRes.fileList && tempUrlRes.fileList[0] && tempUrlRes.fileList[0].tempFileURL
      if (!fileUrl) {
        console.warn('[security-check] 获取临时URL失败，跳过图片检测:', fileID)
        return { pass: true }
      }
    }

    console.log('[security-check] 开始下载图片:', fileUrl.substring(0, 80))

    // 下载图片二进制数据
    const downloadRes = await uniCloud.httpclient.request(fileUrl, {
      method: 'GET'
    })

    if (!downloadRes.data) {
      console.warn('[security-check] 图片下载失败(空数据)，跳过检测')
      return { pass: true }
    }

    // 确保是真正的 Node.js Buffer（urllib 的 files 参数需要 Buffer 类型）
    let imageBuffer = downloadRes.data
    if (!Buffer.isBuffer(imageBuffer)) {
      imageBuffer = Buffer.from(imageBuffer)
    }

    console.log('[security-check] 图片下载成功，isBuffer:', Buffer.isBuffer(imageBuffer), '大小:', imageBuffer.length)

    // 手动构建 multipart/form-data（绕开 urllib files 参数的 bug）
    // 从 URL 路径推断文件扩展名和 MIME 类型
    var urlPath = (fileUrl || '').split('?')[0].toLowerCase()
    var ext = 'jpg'
    var mime = 'image/jpeg'
    if (urlPath.endsWith('.png'))  { ext = 'png';  mime = 'image/png' }
    else if (urlPath.endsWith('.webp')) { ext = 'webp'; mime = 'image/webp' }
    else if (urlPath.endsWith('.gif'))  { ext = 'gif';  mime = 'image/gif' }
    else if (urlPath.endsWith('.bmp'))  { ext = 'bmp';  mime = 'image/bmp' }

    var boundary = '----FormBoundary' + Date.now() + Math.random().toString(16).substring(2)
    var headerPart = Buffer.from(
      '--' + boundary + '\r\n' +
      'Content-Disposition: form-data; name="media"; filename="avatar.' + ext + '"\r\n' +
      'Content-Type: ' + mime + '\r\n\r\n'
    )
    var footerPart = Buffer.from('\r\n--' + boundary + '--\r\n')
    var multipartBody = Buffer.concat([headerPart, imageBuffer, footerPart])

    console.log('[security-check] multipart body 大小:', multipartBody.length)

    // 调用 imgSecCheck
    const res = await uniCloud.httpclient.request(
      'https://api.weixin.qq.com/wxa/img_sec_check?access_token=' + accessToken,
      {
        method: 'POST',
        data: multipartBody,
        headers: {
          'Content-Type': 'multipart/form-data; boundary=' + boundary
        },
        dataType: 'json'
      }
    )

    const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data

    console.log('[security-check] imgSecCheck 返回:', JSON.stringify(data))

    // 只有 87014 才是明确的违规内容
    if (data.errcode === 87014) {
      console.warn('[security-check] ❌ 图片检测不通过: 违规内容')
      return { pass: false, errmsg: '图片含有违规信息，请更换头像' }
    }

    // errcode === 0 表示通过
    if (data.errcode === 0) {
      console.log('[security-check] ✅ 图片检测通过')
      return { pass: true }
    }

    // 其他错误码（40001 access_token无效、41001 缺少access_token 等）属于 API 调用失败，不阻塞用户
    console.warn('[security-check] ⚠️ 图片检测API异常(errcode=' + data.errcode + ')，放行:', data.errmsg)
    return { pass: true }
  } catch (e) {
    console.error('[security-check] 图片安全检测异常:', e.message)
    // API 调用本身失败（非内容违规），放行避免阻塞用户
    return { pass: true }
  }
}

/**
 * 文本安全检测（security.msgSecCheck）
 * @param {string} content - 待检测文本
 * @param {string} [openid] - 用户 openid（有则用 v2 接口，无则用 v1）
 * @returns {Promise<{pass: boolean, errmsg?: string}>}
 */
async function checkText(content, openid) {
  if (!content || typeof content !== 'string' || !content.trim()) return { pass: true }

  try {
    const accessToken = await getAccessToken()

    // 构建请求体
    var requestBody
    if (openid) {
      // v2 接口（更精准，需要 openid）
      requestBody = {
        content: content,
        version: 2,
        scene: 1,   // 1=资料
        openid: openid
      }
    } else {
      // v1 接口（兼容无 openid 场景）
      requestBody = {
        content: content
      }
    }

    console.log('[security-check] msgSecCheck 请求体:', JSON.stringify(requestBody))

    // 显式 JSON.stringify，确保 body 是 JSON 字符串
    const res = await uniCloud.httpclient.request(
      'https://api.weixin.qq.com/wxa/msg_sec_check?access_token=' + accessToken,
      {
        method: 'POST',
        data: JSON.stringify(requestBody),
        headers: { 'Content-Type': 'application/json' },
        dataType: 'json'
      }
    )

    const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data

    console.log('[security-check] msgSecCheck 返回:', JSON.stringify(data))

    // API 调用本身出错（access_token 无效、格式错误等），不阻塞用户
    if (data.errcode !== 0) {
      // 87014 = 内容含违规信息（v1 接口的违规码）
      if (data.errcode === 87014) {
        console.warn('[security-check] ❌ 文本检测不通过: 违规内容')
        return { pass: false, errmsg: '昵称含有违规信息，请修改' }
      }
      // 其他错误码都是 API 调用问题，不是内容违规
      console.warn('[security-check] ⚠️ 文本检测API异常(errcode=' + data.errcode + ')，放行:', data.errmsg)
      return { pass: true }
    }

    // v2 接口需要检查 result.suggest
    if (data.result && data.result.suggest) {
      console.log('[security-check] v2 suggest:', data.result.suggest, 'label:', data.result.label)
      if (data.result.suggest === 'risky') {
        console.warn('[security-check] ❌ 文本检测不通过(v2): 违规内容')
        return { pass: false, errmsg: '昵称含有违规信息，请修改' }
      }
      if (data.result.suggest === 'review') {
        // 需要人工审核，暂时放行
        console.warn('[security-check] ⚠️ 文本需要人工审核，暂时放行')
      }
    }

    console.log('[security-check] ✅ 文本检测通过')
    return { pass: true }
  } catch (e) {
    console.error('[security-check] 文本安全检测异常:', e.message)
    return { pass: true }
  }
}

module.exports = { getAccessToken, checkImage, checkText }

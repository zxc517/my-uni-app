import { clearLoginState } from './auth.js'

const cache = new Map()
const pendingRequests = new Map()
const ABORT_CONTROLLERS = new Map()

const DEFAULT_TTL = 60 * 1000
const DEFAULT_TIMEOUT = 15000
const MAX_CACHE_SIZE = 100

function getStorageCache() {
  try {
    const data = uni.getStorageSync('cloud_cache')
    return data ? JSON.parse(data) : {}
  } catch (e) {
    return {}
  }
}

function setStorageCache(data) {
  try {
    uni.setStorageSync('cloud_cache', JSON.stringify(data))
  } catch (e) {}
}

function cleanupCache() {
  if (cache.size > MAX_CACHE_SIZE) {
    const keys = Array.from(cache.keys()).slice(0, cache.size - MAX_CACHE_SIZE)
    keys.forEach(key => cache.delete(key))
  }
}

async function call(name, data = {}, options = {}) {
  const {
    ttl = DEFAULT_TTL,
    useCache = true,
    silent = false,
    loading = false,
    loadingTitle = '加载中...',
    timeout = DEFAULT_TIMEOUT,
    retries = 2
  } = options

  const cacheKey = `${name}:${JSON.stringify(data)}`

  if (useCache) {
    const cached = cache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data
    }

    const storageCache = getStorageCache()
    if (storageCache[cacheKey] && Date.now() - storageCache[cacheKey].timestamp < ttl) {
      cache.set(cacheKey, storageCache[cacheKey])
      return storageCache[cacheKey].data
    }
  }

  const pendingKey = `${name}:${JSON.stringify(data)}`
  if (pendingRequests.has(pendingKey)) {
    return pendingRequests.get(pendingKey)
  }

  let retryCount = 0

  const requestPromise = new Promise((resolve, reject) => {
    const abortController = { aborted: false }
    ABORT_CONTROLLERS.set(pendingKey, abortController)

    const doCall = () => {
      if (abortController.aborted) {
        reject(new Error('请求已取消'))
        return
      }

      if (loading) {
        uni.showLoading({ title: loadingTitle, mask: true })
      }

      let timeoutTimer = setTimeout(() => {
        if (loading) uni.hideLoading()
        
        if (retryCount < retries) {
          retryCount++
          setTimeout(() => doCall(), 1000 * retryCount)
        } else {
          const msg = `[${name}] 加载失败，请稍后重试`
          if (!silent) uni.showToast({ title: msg, icon: 'none' })
          reject(new Error(msg))
        }
      }, timeout)

      const token = uni.getStorageSync('token') || ''
      const requestData = { ...data }
      if (token) {
        requestData.token = token
      }

      uniCloud.callFunction({
        name,
        data: requestData,
        success: (res) => {
          if (abortController.aborted) return
          clearTimeout(timeoutTimer)
          if (loading) uni.hideLoading()

          // 401: token 过期或无效，触发统一提示
          if (res.result && res.result.code === 401) {
            clearLoginState({ redirect: true })
            reject(new Error(res.result.message || '登录已过期'))
            return
          }

          // 403: 内容安全检测不通过，前端用弹窗提示（不走 toast）
          if (res.result && res.result.code === 403) {
            const err = new Error(res.result.message || '内容含违规信息')
            err.code = 403
            reject(err)
            return
          }

          if (res.result && (res.result.code === 200 || res.result.code === 0 || res.result.code === 201)) {
            const payload = res.result.data !== undefined ? res.result.data : res.result

            if (useCache) {
              const cacheData = { data: payload, timestamp: Date.now() }
              cache.set(cacheKey, cacheData)
              cleanupCache()

              const storageCache = getStorageCache()
              storageCache[cacheKey] = cacheData
              setStorageCache(storageCache)
            }

            resolve(payload)
          } else {
            const msg = (res.result && (res.result.message || res.result.msg)) || `[${name}] 操作失败`
            if (!silent) uni.showToast({ title: msg, icon: 'none' })
            reject(new Error(msg))
          }
        },
        fail: (err) => {
          if (abortController.aborted) return
          clearTimeout(timeoutTimer)
          if (loading) uni.hideLoading()
          
          if (retryCount < retries) {
            retryCount++
            setTimeout(() => doCall(), 1000 * retryCount)
          } else {
            const msg = (err && err.errMsg) || `[${name}] 网络错误`
            if (!silent) uni.showToast({ title: msg.includes('network') ? '网络错误，请稍后重试' : msg, icon: 'none' })
            reject(err)
          }
        }
      })
    }

    doCall()
  })

  pendingRequests.set(pendingKey, requestPromise)
  
  requestPromise.finally(() => {
    pendingRequests.delete(pendingKey)
    ABORT_CONTROLLERS.delete(pendingKey)
  })

  return requestPromise
}

function clearCache(name) {
  if (!name) {
    cache.clear()
    try {
      uni.removeStorageSync('cloud_cache')
    } catch (e) {}
    return
  }
  for (const key of cache.keys()) {
    if (key.startsWith(name + ':')) {
      cache.delete(key)
    }
  }
  const storageCache = getStorageCache()
  for (const key of Object.keys(storageCache)) {
    if (key.startsWith(name + ':')) {
      delete storageCache[key]
    }
  }
  setStorageCache(storageCache)
}

function cancelRequest(name, data = {}) {
  const pendingKey = `${name}:${JSON.stringify(data)}`
  const controller = ABORT_CONTROLLERS.get(pendingKey)
  if (controller) {
    controller.aborted = true
  }
}

function prefetch(name, data = {}, ttl = DEFAULT_TTL) {
  return call(name, data, { useCache: true, ttl, silent: true, loading: false })
}

function getCacheStats() {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
    storageSize: Object.keys(getStorageCache()).length
  }
}

export default {
  call,
  clearCache,
  cancelRequest,
  prefetch,
  getCacheStats
}

export { call, clearCache, cancelRequest, prefetch, getCacheStats }
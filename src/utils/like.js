// 点赞本地缓存（登录用户专用）
// 所有点赞入口已做登录前置检查，游客不会走到这里，无需 guest 分支

const STORAGE_KEY = 'likedItems'

let _cacheIds = null

function getUserId() {
  const user = uni.getStorageSync('currentUser')
  return user && user.id ? String(user.id) : null
}

function getStorageKey() {
  const uid = getUserId()
  return uid ? `${STORAGE_KEY}:${uid}` : STORAGE_KEY
}

function invalidateCache() {
  _cacheIds = null
}

function getAllLikedIds() {
  if (_cacheIds) return _cacheIds
  const key = getStorageKey()
  _cacheIds = uni.getStorageSync(key) || []
  return _cacheIds
}

function isLiked(id) {
  return getAllLikedIds().includes(String(id))
}

function addLike(id) {
  const key = getStorageKey()
  const liked = uni.getStorageSync(key) || []
  if (!liked.includes(String(id))) {
    liked.push(String(id))
    uni.setStorageSync(key, liked)
    invalidateCache()
  }
}

function removeLike(id) {
  const key = getStorageKey()
  const liked = uni.getStorageSync(key) || []
  const idx = liked.indexOf(String(id))
  if (idx > -1) {
    liked.splice(idx, 1)
    uni.setStorageSync(key, liked)
    invalidateCache()
  }
}

function clearLikes() {
  uni.removeStorageSync(getStorageKey())
  invalidateCache()
}

export default { getAllLikedIds, isLiked, addLike, removeLike, clearLikes }
export { getAllLikedIds, isLiked, addLike, removeLike, clearLikes }

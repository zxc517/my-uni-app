/**
 * 餐品分类 & 餐次类型 统一常量
 * ------------------------------------
 * 所有页面和组件统一从此模块导入分类数据，
 * 避免硬编码导致的分类不一致问题。
 */

/** 餐品分类列表（不含"全部"） */
export const CATEGORIES = [
  { id: 1, name: '荤菜' },
  { id: 2, name: '小荤' },
  { id: 3, name: '素菜' },
  { id: 4, name: '小菜' },
  { id: 5, name: '主食' },
  { id: 6, name: '汤品' },
  { id: 7, name: '水果' },
  { id: 8, name: '饮料' },
  { id: 9, name: '其他' }
]

/** 带"全部"选项的分类列表（用于筛选栏） */
export const CATEGORIES_WITH_ALL = [
  { id: 0, name: '全部' },
  ...CATEGORIES
]

/** 餐次类型 */
export const MEAL_TYPES = [
  { id: 'breakfast', name: '早餐', icon: '🌅' },
  { id: 'lunch', name: '中餐', icon: '☀️' },
  { id: 'dinner', name: '晚餐', icon: '🌙' }
]

/** 分类 ID → 名称 映射 */
export const CATEGORY_ID_TO_NAME = CATEGORIES.reduce((map, c) => {
  map[c.id] = c.name
  return map
}, {})

/** 分类名称 → ID 映射 */
export const CATEGORY_NAME_TO_ID = CATEGORIES.reduce((map, c) => {
  map[c.name] = c.id
  return map
}, {})

/** 默认分类 ID（"其他"） */
export const DEFAULT_CATEGORY_ID = 9

/** 默认分类名称 */
export const DEFAULT_CATEGORY_NAME = '其他'

/**
 * 根据分类 ID 获取名称
 * @param {number|string} id - 分类 ID，若传入字符串则原样返回
 * @returns {string} 分类名称
 */
export function getCategoryName(id) {
  if (typeof id === 'number') {
    return CATEGORY_ID_TO_NAME[id] || DEFAULT_CATEGORY_NAME
  }
  return id || DEFAULT_CATEGORY_NAME
}

/**
 * 根据分类名称获取 ID
 * @param {string} name - 分类名称
 * @returns {number} 分类 ID
 */
export function getCategoryId(name) {
  return CATEGORY_NAME_TO_ID[name] || DEFAULT_CATEGORY_ID
}

/**
 * 根据餐次 ID 获取名称
 * @param {string} id - 餐次 ID（breakfast / lunch / dinner）
 * @returns {string} 餐次名称
 */
export function getMealTypeName(id) {
  if (!id) return ''
  const m = MEAL_TYPES.find(x => x.id === id)
  return m ? m.name : id
}

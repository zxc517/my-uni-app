﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿<template>
  <view class="recipe-container">
    <view class="sidebar">
      <image class="sidebar-logo" src="/static/tuibiao.png" mode="aspectFit" />
      <view 
        v-for="category in categories" 
        :key="category.id"
        class="sidebar-item"
        :class="{ active: activeCategory === category.id }"
        @click="activeCategory = category.id"
      >
        <text class="item-text">{{ category.name }}</text>
      </view>
    </view>

    <view class="content-area">
      <view class="content-header">
        <view class="header-title">
          <text class="main-title">今日食谱</text>
          <text class="sub-title">{{ todayDate }}</text>
        </view>
        <view class="date-picker" @click="toggleDatePanel">
          <text class="date-icon">📅</text>
          <text class="date-text">{{ formatDisplayDate }}</text>
          <text class="date-arrow">{{ showDatePanel ? '▲' : '▼' }}</text>     
        </view>
      </view>

      <view class="meal-section">
        <view
          v-for="meal in mealTypes"
          :key="meal.id"
          class="meal-item"
          :class="{ active: activeMeal === meal.id }"
          @click="activeMeal = meal.id"
        >
          <text class="meal-icon">{{ meal.icon }}</text>
          <text class="meal-name">{{ meal.name }}</text>
        </view>
      </view>

      <view v-if="showDatePanel" class="date-panel-mask" @click="toggleDatePanel"></view>
      <view v-if="showDatePanel" class="date-panel">
        <view class="panel-header">
          <text class="panel-title">选择日期</text>
          <text class="panel-close" @click="toggleDatePanel">✕</text>
        </view>
        <view class="date-grid">
          <view
            v-for="(dateInfo, index) in dateOptions"
            :key="index"
            class="date-item"
            :class="{ active: dateInfo.date === selectedDate, today: dateInfo.isToday }"
            @click="selectDate(dateInfo)"
          >
            <text class="date-week">{{ dateInfo.week }}</text>
            <text class="date-day">{{ dateInfo.day }}</text>
          </view>
        </view>
      </view>

      <scroll-view scroll-y class="recipe-list">
        <view v-if="loading" class="loading-tip">
          <view class="loading-spinner"></view>
          <text class="loading-text">加载中...</text>
        </view>
        <view v-else-if="todayRecipes.length === 0" class="empty-tip">
          <text class="empty-icon">🍽️</text>
          <text class="empty-title">暂无菜品</text>
          <text class="empty-hint">点击下方 + 添加菜品</text>
        </view>
        <view
          v-for="(item, index) in todayRecipes"
          :key="item.id || index"
          class="recipe-card"
          @click="goDetail(item)"
        >
          <view class="recipe-image-wrap">
            <image
              v-if="item.image"
              :src="item.image"
              mode="aspectFill"
              class="recipe-image"
            />
            <view v-else class="recipe-image-placeholder">
              <text class="placeholder-icon">🍲</text>
            </view>
          </view>
          <view class="recipe-info">
            <text class="recipe-name">{{ item.name }}</text>
            <view class="recipe-tags">
              <text class="meal-tag">{{ getMealTypeName(item.meal_type) }}</text>
              <text class="category-tag">{{ getCategoryName(item.category) }}</text>
            </view>
            <text class="recipe-desc">{{ item.description || '' }}</text>
          </view>
          <view class="recipe-action">
            <view
              class="like-btn"
              :class="{ liked: item.isLiked }"
              @click.stop="toggleLike(item)"
            >
              <text class="like-icon">{{ item.isLiked ? '❤️' : '🤍' }}</text>
              <text class="like-count">{{ item.likes || 0 }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <DishDetailModal
        :visible="showDetail"
        :menu="detailMenu"
        :category-name="getCategoryName(detailMenu.category)"
        :meal-type-name="getMealTypeName(detailMenu.meal_type)"
        @close="closeDetail"
        @liked="handleLiked"
      />
  </view>
</template>

<script>
import { call, clearCache } from '@/utils/cloud.js'
import { getAllLikedIds, addLike, removeLike } from '@/utils/like.js'
import { checkTokenValidity, isLoggedIn } from '@/utils/auth'
import { CATEGORIES_WITH_ALL, MEAL_TYPES, getCategoryName, getMealTypeName } from '@/utils/categories.js'
import DishDetailModal from '@/components/DishDetailModal.vue'

export default {
  components: {
    DishDetailModal
  },
  data() {
    const now = new Date()
    const formatDate = (date) => {
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }
    return {
      categories: CATEGORIES_WITH_ALL,
      mealTypes: MEAL_TYPES,
      activeCategory: 0,
      activeMeal: 'breakfast',
      todayRecipes: [],
      loading: false,
      selectedDate: formatDate(now),
      todayDate: formatDate(now),
      showDatePanel: false,
      dateOptions: [],
      showDetail: false,
      detailMenu: {}
    }
  },

  computed: {
    formatDisplayDate() {
      const d = this.selectedDate
      if (!d) return ''
      const parts = d.split('-')
      return `${parts[1]}月${parts[2]}日`
    },
  },

  watch: {
    activeMeal() {
      this.fetchRecipeList()
    },
    activeCategory() {
      this.fetchRecipeList()
    }
  },

  onLoad() {
    this.generateDateOptions()
    this.fetchRecipeList()
  },

  onShow() {
    checkTokenValidity({ redirect: true })
    this.loadLikeStatus()
    this.fetchRecipeList({ useCache: false })
  },

  onHide() {
    this.saveLikeStatus()
  },

  methods: {
    generateDateOptions() {
      const options = []
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      const today = new Date()
      for (let i = -1; i <= 6; i++) {
        const d = new Date(today.getTime() + i * 86400000)
        const dateStr = this.formatDate(d)
        options.push({
          date: dateStr,
          day: d.getDate(),
          week: i === 0 ? '今天' : (i === -1 ? '昨天' : weekdays[d.getDay()]),
          isToday: i === 0
        })
      }
      this.dateOptions = options
    },

    formatDate(date) {
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    },

    toggleDatePanel() {
      this.showDatePanel = !this.showDatePanel
    },

    selectDate(dateInfo) {
      this.selectedDate = dateInfo.date
      this.showDatePanel = false
      this.fetchRecipeList()
    },

    getCategoryName,
    getMealTypeName,
    categoryIdToName(id) {
      return getCategoryName(id)
    },

    async fetchRecipeList(options = {}) {
      if (this.loading) return
      this.loading = true
      try {
        if (!options.useCache) {
          clearCache('getRecipe')
        }
        const res = await call('getRecipe', {
          date: this.selectedDate,
          meal_type: this.activeMeal
        }, { useCache: options.useCache !== false })

        let recipes = []
        let list = []
        if (Array.isArray(res)) list = res
        else if (res) {
          if (Array.isArray(res.list)) list = res.list
          else if (Array.isArray(res.data)) list = res.data
        }

        const liked = getAllLikedIds()
        recipes = list.map(r => ({
          ...r,
          id: r._id || r.id,
          isLiked: liked.includes(String(r._id || r.id))
        }))

        recipes.sort((a, b) => {
          const getSortValue = (item) => {
            if (item.categoryId) return item.categoryId
            const cat = this.categories.find(c => c.name === item.category)
            return cat ? cat.id : 9
          }
          return getSortValue(a) - getSortValue(b)
        })

        if (this.activeCategory !== 0) {
          const catName = this.categoryIdToName(this.activeCategory)
          recipes = recipes.filter(r => r.category === catName || r.categoryId === this.activeCategory)
        }

        this.todayRecipes = recipes
      } catch (e) {
        console.error(e)
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },

    async toggleLike(item) {
      const id = item.id || item._id
      if (!id) return

      if (!isLoggedIn()) {
        uni.showModal({
          title: '提示',
          content: '登录后即可点赞，是否前往登录？',
          confirmText: '去登录',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              uni.navigateTo({ url: '/pages/login/login' })
            }
          }
        })
        return
      }

      const action = item.isLiked ? 'unlike' : 'like'
      
      if (action === 'like') {
        item.isLiked = true
        item.likes = (item.likes || 0) + 1
        addLike(String(id))
      } else {
        item.isLiked = false
        item.likes = Math.max(0, (item.likes || 1) - 1)
        removeLike(String(id))
      }

      try {
        await call('likeMenu', { id, action })
        clearCache('getMenu')
        clearCache('getRecipe')
      } catch (e) {
        if (action === 'like') {
          item.isLiked = false
          item.likes = Math.max(0, (item.likes || 1) - 1)
          removeLike(String(id))
        } else {
          item.isLiked = true
          item.likes = (item.likes || 0) + 1
          addLike(String(id))
        }
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    },

    loadLikeStatus() {
      const liked = getAllLikedIds()
      this.todayRecipes = this.todayRecipes.map(r => ({
        ...r,
        isLiked: liked.includes(String(r.id || r._id))
      }))
    },

    saveLikeStatus() {
      // 状态已通过 addLike/removeLike 保存
    },
    goDetail(item) {
      this.detailMenu = { ...item, id: item._id || item.id }
      this.showDetail = true
    },
    closeDetail() {
      this.showDetail = false
      this.detailMenu = {}
    },
    handleLiked() {
      this.fetchRecipeList({ useCache: false })
    }
  }
}
</script>

<style lang="scss">
.recipe-container {
  display: flex;
  height: 100vh;
  position: relative;
  background: linear-gradient(180deg, #eef2ff 0%, #f8fafc 100%);
}

.sidebar {
  width: 180rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  padding: 0;
  position: fixed;
  left: 0;
  top: 12px;
  bottom: 0;
  overflow-y: auto;
  z-index: 10;
  border-right: 1rpx solid #e2e8f0;
  box-shadow: 2rpx 0 20rpx rgba(0, 0, 0, 0.05);
}

.sidebar-logo {
  width: 96rpx;
  height: 96rpx;
  margin: 6rpx auto 8rpx;
  display: block;
  border-radius: 20rpx;
  background: #fff;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.06);
}

.sidebar-item {
  height: 92rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;

  &.active {
    background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);

    .item-text {
      color: #6366f1;
      font-weight: 600;
    }

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 6rpx;
      height: 48rpx;
      background: linear-gradient(180deg, #6366f1 0%, #8b5cf6 100%);
      border-radius: 0 4rpx 4rpx 0;
    }
  }

  &:active {
    background: #f1f5f9;
  }
}

.item-text {
  font-size: 28rpx;
  color: #475569;
}

.content-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: transparent;
  margin-left: 180rpx;
  padding: 20rpx;
  padding-top: 24rpx;
}

.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 28rpx;
  background: #fff;
  border-radius: 20rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(99, 102, 241, 0.06);
}

.header-title {
  display: flex;
  flex-direction: column;

  .main-title {
    font-size: 40rpx;
    font-weight: 700;
    color: #1e293b;
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .sub-title {
    font-size: 24rpx;
    color: #94a3b8;
    margin-top: 4rpx;
  }
}

.date-picker {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 14rpx 24rpx;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(99, 102, 241, 0.25);

  .date-icon { font-size: 28rpx; }
  .date-text { font-size: 28rpx; color: #fff; font-weight: 500; }
  .date-arrow { font-size: 22rpx; color: rgba(255,255,255,0.8); }

  &:active { opacity: 0.9; transform: scale(0.98); }
}

.meal-section {
  display: flex;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.meal-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20rpx 0;
  background: #fff;
  border-radius: 16rpx;
  border: 2rpx solid transparent;
  transition: all 0.2s ease;
  cursor: pointer;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);

  .meal-icon { font-size: 36rpx; margin-bottom: 6rpx; }
  .meal-name { font-size: 24rpx; color: #64748b; }

  &.active {
    background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
    border-color: #6366f1;
    box-shadow: 0 4rpx 12rpx rgba(99,102,241,0.15);

    .meal-name { color: #6366f1; font-weight: 600; }
  }

  &:active { transform: scale(0.96); }
}

.date-panel-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(15,23,42,0.5);
  z-index: 100;
  animation: fadeIn 0.2s ease;
}

.date-panel {
  position: fixed;
  left: 20rpx;
  right: 20rpx;
  top: 200rpx;
  background: #fff;
  border-radius: 24rpx;
  z-index: 101;
  padding: 28rpx;
  box-shadow: 0 20rpx 40rpx rgba(0,0,0,0.15);
  animation: slideDown 0.25s ease;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;

  .panel-title { font-size: 32rpx; font-weight: 600; color: #1e293b; }
  .panel-close { font-size: 32rpx; color: #94a3b8; padding: 10rpx; }
}

.date-grid {
  display: flex;
  justify-content: space-between;
  gap: 12rpx;
}

.date-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 0;
  border-radius: 16rpx;
  background: #f8fafc;
  border: 2rpx solid transparent;
  transition: all 0.2s ease;
  cursor: pointer;

  .date-week { font-size: 22rpx; color: #94a3b8; margin-bottom: 4rpx; }
  .date-day { font-size: 36rpx; font-weight: 600; color: #334155; }

  &.today { background: #fef3c7; }

  &.active {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    border-color: #6366f1;

    .date-week, .date-day { color: #fff; }
  }

  &:active { transform: scale(0.95); }
}

.recipe-list {
  flex: 1;
  padding-bottom: 40rpx;
}

.loading-tip, .empty-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 40rpx;
}

.loading-spinner {
  width: 60rpx;
  height: 60rpx;
  border: 6rpx solid #e2e8f0;
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
  margin-bottom: 20rpx;
}

.loading-text, .empty-title, .empty-hint {
  font-size: 28rpx;
  color: #94a3b8;
}

.empty-icon { font-size: 80rpx; margin-bottom: 16rpx; }
.empty-title { font-size: 32rpx; color: #475569; margin-bottom: 8rpx; }
.empty-hint { font-size: 24rpx; color: #94a3b8; }

.recipe-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
  transition: all 0.2s ease;

  &:active { transform: scale(0.98); }
}

.recipe-image-wrap {
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  overflow: hidden;
  flex-shrink: 0;
}

.recipe-image { width: 100%; height: 100%; }

.recipe-image-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;

  .placeholder-icon { font-size: 56rpx; }
}

.recipe-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.recipe-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 8rpx;
}

.recipe-tags {
  display: flex;
  gap: 10rpx;
  margin-bottom: 8rpx;
}

.meal-tag, .category-tag {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
}

.meal-tag {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #92400e;
}

.category-tag {
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  color: #4338ca;
}

.recipe-desc {
  font-size: 24rpx;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.recipe-action {
  flex-shrink: 0;
}

.like-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  padding: 12rpx;
  border-radius: 16rpx;
  transition: all 0.2s ease;
  cursor: pointer;

  &.liked {
    background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);

    .like-count { color: #ef4444; }
  }

  .like-icon { font-size: 44rpx; transition: transform 0.2s ease; }
  .like-count { font-size: 22rpx; color: #94a3b8; font-weight: 500; }

  &:active .like-icon { transform: scale(1.2); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

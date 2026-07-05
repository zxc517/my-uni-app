<template>
  <view class="edit-recipe-container">
    <view class="date-header">
      <view class="date-picker" @click="toggleDatePanel">
        <text class="date-icon">📅</text>
        <text class="date-text">{{ formatDate }}</text>
        <text class="date-arrow">{{ showDatePanel ? '▲' : '▼' }}</text>
      </view>
      <view class="recipe-count">
        <text>当日食谱: {{ todayRecipes.length }}道</text>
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
          <text class="date-label">{{ dateInfo.label }}</text>
          <text class="date-day">{{ dateInfo.day }}</text>
        </view>
      </view>
    </view>
    
    <view class="main-content">
      <view class="sidebar">
        <view 
          v-for="category in categories" 
          :key="category.id"
          class="sidebar-item"
          :class="{ active: activeCategory === category.id }"
          @click="activeCategory = category.id"
        >
          <text>{{ category.name }}</text>
        </view>
      </view>
      
      <view class="content-area">
        <scroll-view scroll-y class="recipe-list">
          <view 
            v-for="item in filteredItems" 
            :key="item.id"
            class="recipe-card"
          >
            <image v-if="item.image" :src="item.image" class="card-image" mode="aspectFill" />
            <view v-else class="card-image-placeholder">
              <text class="placeholder-icon">🍲</text>
            </view>
            <view class="card-content">
              <text class="card-name">{{ item.name }}</text>
              <view class="card-info">
                <view class="category-tag">{{ item.category }}</view>
              </view>
            </view>
            <view class="action-buttons">
              <view 
                v-if="isInRecipe(item.id)"
                class="action-btn remove-btn"
                @click.stop="removeFromRecipe(item)"
              >
                <text>−</text>
              </view>
              <view 
                class="action-btn add-btn"
                :class="{ added: isInRecipe(item.id) }"
                @click.stop="addToRecipe(item)"
              >
                <text>{{ isInRecipe(item.id) ? '✓' : '+' }}</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { call } from '@/utils/cloud.js'
import { CATEGORIES_WITH_ALL, MEAL_TYPES } from '@/utils/categories.js'
export default {
  name: 'EditRecipePage',
  data() {
    return {
      selectedDate: '',
      activeCategory: 0,
      activeMeal: 'breakfast',
      showDatePanel: false,
      categories: CATEGORIES_WITH_ALL,
      mealTypes: MEAL_TYPES,
      allRecipes: [],
      todayRecipes: []
    }
  },
  computed: {
    activeCategoryName() {
      const cat = this.categories.find(c => c.id === this.activeCategory)
      return cat ? cat.name : '全部'
    },
    filteredItems() {
      if (this.activeCategory === 0) {
        return this.allRecipes
      }
      return this.allRecipes.filter(item => {
        if (item.categoryId === this.activeCategory) return true
        const categoryName = this.activeCategoryName
        return item.category === categoryName
      })
    },
    formatDate() {
      if (!this.selectedDate) return '选择日期'
      const [year, month, day] = this.selectedDate.split('-').map(Number)
      return `${month}月${day}日`
    },
    dateOptions() {
      const options = []
      const today = new Date()
      const labels = ['今天', '明天', '后天', '3天后', '4天后', '5天后', '6天后', '7天后']
      
      for (let i = 0; i < 8; i++) {
        const date = new Date(today)
        date.setDate(date.getDate() + i)
        options.push({
          date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
          label: labels[i],
          day: date.getDate(),
          isToday: i === 0
        })
      }
      return options
    }
  },
  onLoad() {
    const now = new Date()
    this.selectedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    this.fetchRecipes()
    this.fetchTodayRecipes()
  },
  methods: {
    toggleDatePanel() {
      this.showDatePanel = !this.showDatePanel
    },
    selectDate(dateInfo) {
      if (dateInfo.date !== this.selectedDate) {
        this.selectedDate = dateInfo.date
        this.showDatePanel = false
        this.fetchTodayRecipes()
        uni.showToast({
          title: `已选择${dateInfo.label}`,
          icon: 'none',
          duration: 1500
        })
      } else {
        this.showDatePanel = false
      }
    },
    async fetchRecipes() {
      try {
        const res = await call('getMenu', { page: 1, pageSize: 200 }, { useCache: false, silent: true })
        let items = []
        if (res) {
          if (Array.isArray(res)) items = res
          else if (res.list) items = res.list
          else if (res.data && res.data.list) items = res.data.list
        }
        items = items.map(r => ({ ...r, id: r._id || r.id }))
        this.allRecipes = items
      } catch (e) {
        uni.showToast({
          title: '获取菜品失败',
          icon: 'none'
        })
      }
    },
    async fetchTodayRecipes() {
      try {
        const res = await call('getRecipe', {
          date: this.selectedDate,
          meal_type: this.activeMeal
        }, { useCache: false })
        let list = []
        if (res && res.data && res.data.list) list = res.data.list
        else if (res && res.list) list = res.list
        this.todayRecipes = list
      } catch (e) {
        uni.showToast({ title: '获取食谱失败', icon: 'none' })
      }
    },
    isInRecipe(recipeId) {
      return this.todayRecipes.some(item => item.id === recipeId)
    },
    async addToRecipe(item) {
      if (this.isInRecipe(item.id)) {
        uni.showToast({ title: '该菜品已添加', icon: 'none' })
        return
      }
      
      try {
        const res = await call('addRecipe', {
          date: this.selectedDate,
          recipe_id: item.id,
          meal_type: this.activeMeal
        }, { loading: true, loadingTitle: '添加中...' })
        this.todayRecipes.push(item)
        uni.showToast({ title: '添加成功', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: e.message || '添加失败', icon: 'none' })
      }
    },
    removeFromRecipe(item) {
      uni.showModal({
        title: '提示',
        content: `确定从食谱中移除"${item.name}"吗？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              await call('removeRecipe', {
                date: this.selectedDate,
                recipe_id: item.id,
                meal_type: this.activeMeal
              }, { loading: true, loadingTitle: '移除中...' })
              this.todayRecipes = this.todayRecipes.filter(r => r.id !== item.id)
              uni.showToast({ title: '移除成功', icon: 'success' })
            } catch (e) {
              uni.showToast({ title: e.message || '移除失败', icon: 'none' })
            }
          }
        }
      })
    }
  },
  watch: {
    activeMeal() {
      this.fetchTodayRecipes()
    }
  }
}
</script>

<style lang="scss">
.edit-recipe-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #e0e7ff 0%, #f0fdf4 100%);
  display: flex;
  flex-direction: column;
}

.date-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
  z-index: 10;
}

.date-picker {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 24rpx;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 20rpx;
  z-index: 100;
  
  &:active {
    opacity: 0.8;
    transform: scale(0.98);
  }
}

.date-icon {
  font-size: 32rpx;
}

.date-text {
  font-size: 28rpx;
  color: #fff;
  font-weight: 600;
}

.date-arrow {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.8);
}

.recipe-count {
  padding: 12rpx 20rpx;
  background: #f1f5f9;
  border-radius: 16rpx;
  
  text {
    font-size: 24rpx;
    color: #64748b;
  }
}

.meal-section {
  position: absolute;
  top: 100rpx;
  left: 160rpx;
  right: 0;
  display: flex;
  gap: 16rpx;
  padding: 16rpx 30rpx;
  background: rgba(255, 255, 255, 0.98);
  border-bottom: 1rpx solid #e2e8f0;
  z-index: 5;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.meal-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16rpx;
  background: #f8fafc;
  border-radius: 16rpx;
  transition: all 0.2s ease;
  
  &:active {
    transform: scale(0.98);
  }
  
  &.active {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    
    .meal-name {
      color: #fff;
    }
  }
}

.meal-icon {
  font-size: 36rpx;
  margin-bottom: 8rpx;
}

.meal-name {
  font-size: 24rpx;
  color: #64748b;
  font-weight: 500;
}

.date-panel-mask {
  position: fixed;
  top: 100rpx;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 100;
}

.date-panel {
  position: fixed;
  top: 100rpx;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  z-index: 101;
  padding: 24rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.panel-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1f2937;
}

.panel-close {
  font-size: 32rpx;
  color: #9ca3af;
  padding: 8rpx;
}

.date-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.date-item {
  width: calc(25% - 12rpx);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 12rpx;
  background: #f9fafb;
  border-radius: 16rpx;
  transition: all 0.2s ease;
  
  &:active {
    transform: scale(0.95);
  }
  
  &.active {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    
    .date-label, .date-day {
      color: #fff;
    }
  }
  
  &.today:not(.active) {
    border: 2rpx solid #6366f1;
  }
}

.date-label {
  font-size: 22rpx;
  color: #9ca3af;
  margin-bottom: 8rpx;
}

.date-day {
  font-size: 32rpx;
  font-weight: 600;
  color: #1f2937;
}

.main-content {
  flex: 1;
  display: flex;
  position: relative;
}

.sidebar {
  width: 160rpx;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  padding: 20rpx 0;
  position: fixed;
  left: 0;
  top: 100rpx;
  bottom: 0;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 2rpx 0 16rpx rgba(0, 0, 0, 0.06);
}

.sidebar-item {
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #64748b;
  padding: 0 10rpx;
  
  &.active {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    color: #fff;
    font-weight: 600;
    border-radius: 0 16rpx 16rpx 0;
    margin: 0 8rpx 4rpx 0;
  }
}

.content-area {
  flex: 1;
  margin-left: 160rpx;
  padding: 20rpx;
  padding-top: 120rpx;
}

.recipe-list {
  height: calc(100vh - 280rpx);
}

.recipe-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(102, 126, 234, 0.06);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  
  &:active {
    transform: scale(0.98);
    box-shadow: 0 4rpx 16rpx rgba(102, 126, 234, 0.04);
    border-radius: 24rpx;
  }
}

.card-image {
  width: 130rpx;
  height: 130rpx;
  border-radius: 14rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.card-image-placeholder {
  width: 130rpx;
  height: 130rpx;
  border-radius: 14rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;

  .placeholder-icon { font-size: 48rpx; }
}

.card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.card-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #1f2937;
}

.card-info {
  display: flex;
  align-items: center;
}

.category-tag {
  padding: 6rpx 16rpx;
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  border-radius: 16rpx;
  font-size: 22rpx;
  color: #4f46e5;
  font-weight: 500;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-left: 16rpx;
}

.action-btn {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  
  text {
    font-size: 32rpx;
    color: #fff;
    font-weight: bold;
  }
  
  &:active {
    transform: scale(0.9);
  }
}

.add-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  box-shadow: 0 4rpx 12rpx rgba(16, 185, 129, 0.3);
  
  &.added {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    box-shadow: 0 4rpx 12rpx rgba(99, 102, 241, 0.3);
  }
}

.remove-btn {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  box-shadow: 0 4rpx 12rpx rgba(239, 68, 68, 0.3);
  
  &:active {
    background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
  }
}
</style>
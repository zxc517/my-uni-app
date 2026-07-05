<template>
  <view class="like-manage-container">
    <view class="page-header">
      <text class="page-title">点赞管理</text>
      <text class="page-desc">管理所有菜品的点赞数据</text>
    </view>

    <view class="stats-section">
      <view class="stats-card">
        <view class="stats-item">
          <view class="stats-icon">🥘</view>
          <view class="stats-info">
            <text class="stats-label">菜品总数</text>
            <text class="stats-value">{{ totalRecipes }}</text>
          </view>
        </view>
        <view class="stats-divider"></view>
        <view class="stats-item">
          <view class="stats-icon">❤️</view>
          <view class="stats-info">
            <text class="stats-label">总点赞数</text>
            <text class="stats-value">{{ totalLikes }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="action-section">
      <view class="action-card" @click="confirmReset">
        <view class="action-icon">🔄</view>
        <view class="action-content">
          <text class="action-title">重置所有点赞</text>
          <text class="action-desc">将所有菜品点赞数归零</text>
        </view>
        <text class="action-arrow">›</text>
      </view>
    </view>

    <view class="list-section">
      <view class="list-header">
        <text class="list-title">菜品点赞列表</text>
        <view class="list-header-right">
          <text class="list-count">共 {{ recipes.length }} 道</text>
          <text class="sort-badge">按点赞数排序</text>
        </view>
      </view>
      
      <scroll-view scroll-y class="recipe-scroll">
        <view v-if="loading" class="loading-tip">
          <view class="loading-spinner"></view>
          <text>加载中...</text>
        </view>
        <view v-else-if="recipes.length === 0" class="empty-tip">
          <text class="empty-icon">🍽️</text>
          <text class="empty-title">暂无菜品数据</text>
        </view>
        <view v-else class="recipe-list">
          <view v-for="item in recipes" :key="item.id" class="recipe-card" @click="goDetail(item)">
            <view class="card-image-wrap">
              <image v-if="item.image" :src="item.image" mode="aspectFill" class="card-image" />
              <view v-else class="card-image-placeholder">
                <text>🍲</text>
              </view>
            </view>
            <view class="card-info">
              <text class="card-name">{{ item.name }}</text>
              <text class="card-category">{{ item.category }}</text>
            </view>
            <view class="card-footer">
              <view class="card-likes">
                <text class="likes-icon">❤️</text>
                <text class="likes-count">{{ item.likes || 0 }}</text>
              </view>
              <view class="reset-btn" @click.stop="resetSingle(item)">
                <text>重置</text>
              </view>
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
import { call, clearCache } from '@/utils/cloud'
import { isAdmin } from '@/utils/auth'
import { getCategoryName, getMealTypeName } from '@/utils/categories.js'
import DishDetailModal from '@/components/DishDetailModal'

export default {
  name: 'LikeManagePage',
  components: {
    DishDetailModal
  },
  data() {
    return {
      recipes: [],
      loading: false,
      totalRecipes: 0,
      totalLikes: 0,
      hasMore: true,
      page: 1,
      showDetail: false,
      detailMenu: {}
    }
  },
  onLoad() {
    this.checkAdmin()
    this.fetchRecipes()
  },
  onShow() {
    this.checkAdmin()
  },
  methods: {
    checkAdmin() {
      if (!isAdmin()) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false,
          success: () => {
            uni.navigateBack()
          }
        })
      }
    },
    async fetchRecipes() {
      if (this.loading) return
      this.loading = true
      try {
        const res = await call('getMenu', { page: 1, pageSize: 1000 }, { useCache: false })
        let items = []
        if (res) {
          if (Array.isArray(res)) items = res
          else if (Array.isArray(res.list)) items = res.list
          else if (Array.isArray(res.data)) items = res.data
        }
        this.recipes = items.map(r => ({ ...r, id: r._id || r.id }))
          .sort((a, b) => (b.likes || 0) - (a.likes || 0))
        this.totalRecipes = this.recipes.length
        this.totalLikes = this.recipes.reduce((sum, r) => sum + (r.likes || 0), 0)
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    goDetail(item) {
      this.detailMenu = { ...item }
      this.showDetail = true
    },
    closeDetail() {
      this.showDetail = false
      this.detailMenu = {}
    },
    handleLiked() {
      this.fetchRecipes()
    },
    getCategoryName,
    getMealTypeName,
    confirmReset() {
      uni.showModal({
        title: '确认重置',
        content: '确定要将所有菜品的点赞数归零吗？此操作不可撤销。',
        success: (res) => {
          if (res.confirm) {
            this.resetAllLikes()
          }
        }
      })
    },
    async resetAllLikes() {
      uni.showLoading({ title: '重置中...' })
      try {
        await call('resetLikes', { resetAll: true })
        clearCache('getMenu')
        clearCache('getRecipe')
        uni.hideLoading()
        uni.showToast({ title: '重置成功', icon: 'success' })
        this.fetchRecipes()
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: e.message || '重置失败', icon: 'none' })
      }
    },
    resetSingle(item) {
      uni.showModal({
        title: '确认重置',
        content: `确定要将"${item.name}"的点赞数归零吗？`,
        success: (res) => {
          if (res.confirm) {
            this.resetSingleLike(item)
          }
        }
      })
    },
    async resetSingleLike(item) {
      uni.showLoading({ title: '重置中...' })
      try {
        await call('resetLikes', { id: item.id })
        clearCache('getMenu')
        clearCache('getRecipe')
        uni.hideLoading()
        uni.showToast({ title: '重置成功', icon: 'success' })
        this.fetchRecipes()
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: e.message || '重置失败', icon: 'none' })
      }
    }
  }
}
</script>

<style lang="scss">
.like-manage-container {
  min-height: 100vh;
  background: #f1f5f9;
  padding-top: var(--status-bar-height, 44px);
}

.page-header {
  padding: 32rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.page-title {
  font-size: 44rpx;
  font-weight: 700;
  color: #fff;
  display: block;
}

.page-desc {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 8rpx;
  display: block;
}

.stats-section {
  padding: 24rpx 32rpx;
}

.stats-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-around;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.stats-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
}

.stats-icon {
  font-size: 36rpx;
}

.stats-info {
  display: flex;
  flex-direction: column;
}

.stats-label {
  font-size: 22rpx;
  color: #64748b;
}

.stats-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #1e293b;
  margin-top: 2rpx;
}

.stats-divider {
  width: 2rpx;
  height: 60rpx;
  background: #e2e8f0;
}

.action-section {
  padding: 0 32rpx 24rpx;
}

.action-card {
  background: #fff;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  padding: 20rpx 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.action-icon {
  font-size: 32rpx;
  margin-right: 16rpx;
}

.action-content {
  flex: 1;
}

.action-title {
  font-size: 30rpx;
  color: #1e293b;
  font-weight: 500;
  display: block;
}

.action-desc {
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
  display: block;
}

.action-arrow {
  font-size: 32rpx;
  color: #94a3b8;
}

.list-section {
  padding: 0 32rpx 32rpx;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.list-header-right {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.list-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #1e293b;
}

.list-count {
  font-size: 22rpx;
  color: #94a3b8;
}

.sort-badge {
  font-size: 20rpx;
  color: #667eea;
  background: #eef2ff;
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
}

.recipe-scroll {
  height: calc(100vh - 480rpx);
}

.loading-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx;
  color: #64748b;
}

.loading-spinner {
  width: 48rpx;
  height: 48rpx;
  border: 4rpx solid #e2e8f0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
  margin-bottom: 16rpx;
}

.empty-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 16rpx;
}

.empty-title {
  font-size: 26rpx;
  color: #64748b;
}

.recipe-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.recipe-card {
  background: #fff;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.card-image-wrap {
  width: 160rpx;
  height: 120rpx;
  flex-shrink: 0;
  overflow: hidden;
}

.card-image {
  width: 100%;
  height: 100%;
}

.card-image-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48rpx;
}

.card-info {
  flex: 1;
  padding: 16rpx 20rpx;
  min-width: 0;
}

.card-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1e293b;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-category {
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
  display: block;
}

.card-footer {
  padding: 16rpx 20rpx;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10rpx;
}

.card-likes {
  display: flex;
  align-items: center;
  gap: 4rpx;
}

.likes-icon {
  font-size: 22rpx;
}

.likes-count {
  font-size: 24rpx;
  color: #ef4444;
  font-weight: 500;
}

.reset-btn {
  background: #fef2f2;
  color: #dc2626;
  padding: 6rpx 16rpx;
  border-radius: 10rpx;
  font-size: 22rpx;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
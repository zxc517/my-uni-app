<template>
  <view class="menu-container">
    <view class="sidebar">
      <image class="sidebar-logo" src="/static/tuibiao.png" mode="aspectFit" />
      <view
        v-for="category in categories"
        :key="category.id"
        class="sidebar-item"
        :class="{ active: activeCategory === category.id }"
        @click="handleCategoryClick(category.id)"
      >
        <text>{{ category.name }}</text>
      </view>
    </view>

    <view class="content-area">
      <view class="content-header">
        <text class="content-title">{{ getCategoryName(activeCategory) }}</text>
        <text class="content-count">共 {{ totalCount || filteredItems.length }} 道</text>  
      </view>

      <scroll-view scroll-y class="menu-list" @scrolltolower="loadMore" :lower-threshold="80">
        <view v-if="loading && menuItems.length === 0" class="loading-tip">
          <view class="loading-spinner"></view>
          <text class="loading-text">加载中...</text>
        </view>
        <view v-else-if="!loading && filteredItems.length === 0" class="empty-tip">
          <text class="empty-icon">🍽️</text>
          <text class="empty-title">暂无菜品</text>
          <text class="empty-hint">点击下方 + 添加菜品</text>
        </view>
        <view
          v-for="(item, index) in filteredItems"
          :key="item.id || index"
          class="menu-card"
          @click="goDetail(item)"
        >
          <view class="menu-image-wrap">
            <image
              v-if="item.image"
              :src="item.image"
              mode="aspectFill"
              class="menu-image"
            />
            <view v-else class="menu-image-placeholder">
              <text class="placeholder-icon">🍲</text>
            </view>
          </view>
          <view class="menu-info">
            <text class="menu-name">{{ item.name }}</text>
            <view class="menu-tags">
              <text class="category-tag">{{ getCategoryName(item.category) }}</text>
              <text class="meal-tag" v-if="item.meal_type">{{ getMealTypeName(item.meal_type) }}</text>
            </view>
            <text class="menu-desc">{{ item.description || '' }}</text>
            <view class="menu-likes">
              <text class="likes-icon">{{ item.isLiked ? '❤️' : '🤍' }}</text>
              <text class="likes-count">{{ item.likes || 0 }}</text>
            </view>
          </view>
          <view class="menu-action">
            <view
              class="action-btn edit-btn"
              @click.stop="editItem(item)"
            >
              <text class="action-icon">✏️</text>
            </view>
            <view
              class="action-btn del-btn"
              @click.stop="deleteItem(item)"
            >
              <text class="action-icon">🗑️</text>
            </view>
          </view>
        </view>
        <view v-if="loadingMore" class="loading-tip">
          <view class="loading-spinner"></view>
          <text class="loading-text">加载更多...</text>
        </view>
        <view v-if="!hasMore && menuItems.length > 0 && !loadingMore" class="end-tip">
          <text>— 已加载全部 {{ totalCount }} 道菜品 —</text>
        </view>
      </scroll-view>

      <view class="fab-btn" @click="goAddMenu">
        <text class="fab-icon">+</text>
      </view>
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
import { getAllLikedIds } from '@/utils/like.js'
import { isAdmin, checkTokenValidity } from '@/utils/auth'
import { CATEGORIES_WITH_ALL, MEAL_TYPES, getCategoryName, getMealTypeName } from '@/utils/categories.js'
import DishDetailModal from '@/components/DishDetailModal.vue'

export default {
  components: {
    DishDetailModal
  },
  data() {
    return {
      categories: CATEGORIES_WITH_ALL,
      mealTypes: MEAL_TYPES,
      activeCategory: 0,
      menuItems: [],
      loading: false,
      loadingMore: false,
      page: 1,
      pageSize: 20,
      hasMore: true,
      totalCount: 0,
      showDetail: false,
      detailMenu: {}
    }
  },

  computed: {
    activeCategoryName() {
      const c = this.categories.find(c => c.id === this.activeCategory)
      return c ? c.name : '全部'
    },
    filteredItems() {
      if (this.activeCategory === 0) return this.menuItems
      return this.menuItems.filter(item => {
        const name = this.activeCategoryName
        return item.category === name || item.categoryId === this.activeCategory
      })
    },
    canEdit() {
      return isAdmin()
    }
  },

  onLoad() {
    clearCache('getMenu')
    this.fetchMenuList({ loadMore: false })
  },

  onShow() {
    checkTokenValidity({ redirect: true })
    clearCache('getMenu')
    this.fetchMenuList({ loadMore: false })
  },

  methods: {
    goDetail(item) {
      this.detailMenu = { ...item, id: item._id || item.id }
      this.showDetail = true
    },
    closeDetail() {
      this.showDetail = false
      this.detailMenu = {}
    },
    handleLiked() {
      this.fetchMenuList({ loadMore: false })
    },
    handleCategoryClick(categoryId) {
      if (this.activeCategory === categoryId) return
      this.activeCategory = categoryId
      this.fetchMenuList({ loadMore: false })
    },
    getCategoryName,
    getMealTypeName,

    async fetchMenuList(options = {}) {
      const isLoadMore = options.loadMore === true
      
      if (isLoadMore && (!this.hasMore || this.loadingMore)) return
      if (!isLoadMore && this.loading) return
      
      if (isLoadMore) {
        this.loadingMore = true
      } else {
        this.loading = true
        this.page = 1
        this.hasMore = true
        this.menuItems = []
        clearCache('getMenu')
      }
      
      try {
        const params = {
          page: this.page,
          pageSize: this.pageSize,
          category: this.activeCategory === 0 ? '全部' : this.activeCategoryName
        }
        
        const res = await call('getMenu', params, { useCache: false })
        
        let items = []
        if (res) {
          if (Array.isArray(res)) items = res
          else if (res.list) items = res.list
          else if (res.data && res.data.list) items = res.data.list
          
          this.totalCount = res.total !== undefined ? res.total : (res.data && res.data.total) || 0
          this.hasMore = res.hasMore !== undefined ? res.hasMore : (res.data && res.data.hasMore) !== false
        }
        
        const liked = getAllLikedIds()
        items = items.map(r => ({ 
          ...r, 
          id: r._id || r.id,
          isLiked: liked.includes(String(r._id || r.id))
        }))
        
        items.sort((a, b) => {
          const getSortValue = (item) => {
            if (item.categoryId) return item.categoryId
            const cat = this.categories.find(c => c.name === item.category)
            return cat ? cat.id : 9
          }
          return getSortValue(a) - getSortValue(b)
        })
        
        if (isLoadMore) {
          this.menuItems = [...this.menuItems, ...items]
        } else {
          this.menuItems = items
        }
        
        // 弹窗打开时，同步更新 detailMenu 数据
        if (this.showDetail && this.detailMenu.id) {
          const id = String(this.detailMenu.id)
          const updated = this.menuItems.find(item => String(item._id || item.id) === id)
          if (updated) {
            this.detailMenu = { ...updated, id: updated._id || updated.id }
          }
        }
        
        if (items.length > 0) {
          this.page++
        }
      } catch (e) {
        console.error(e)
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loading = false
        this.loadingMore = false
      }
    },
    
    loadMore() {
      if (this.hasMore && !this.loading && !this.loadingMore) {
        this.fetchMenuList({ loadMore: true })
      }
    },

    goAddMenu() {
      if (!isAdmin()) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.navigateTo({ 
        url: '/pages/menu/add-menu',
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },

    editItem(item) {
      if (!isAdmin()) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.setStorageSync('editMenuInfo', item)
      uni.navigateTo({ 
        url: `/pages/menu/edit-menu?id=${encodeURIComponent(item.id || item._id)}`,
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },

    deleteItem(item) {
      if (!isAdmin()) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.showModal({
        title: '确认删除',
        content: `确定删除「${item.name}」？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              const id = item._id || item.id
              await call('deleteMenu', { id })
              uni.showToast({ title: '删除成功', icon: 'success' })
              this.fetchMenuList()
            } catch (e) {
              uni.showToast({ title: e.message || '删除失败', icon: 'none' })
            }
          }
        }
      })
    }
  }
}
</script>

<style lang="scss">
.menu-container {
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

    text {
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

  &:active { background: #f1f5f9; }

  text {
    font-size: 28rpx;
    color: #475569;
  }
}

.content-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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

.content-title {
  font-size: 40rpx;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.content-count {
  font-size: 26rpx;
  color: #94a3b8;
}

.menu-list {
  flex: 1;
  height: 0;
  padding-bottom: 120rpx;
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

.end-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx 20rpx;
  
  text {
    font-size: 24rpx;
    color: #cbd5e1;
  }
}

.empty-icon { font-size: 80rpx; margin-bottom: 16rpx; }
.empty-title { font-size: 32rpx; color: #475569; margin-bottom: 8rpx; }
.empty-hint { font-size: 24rpx; color: #94a3b8; }

.menu-card {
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

.menu-image-wrap {
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  overflow: hidden;
  flex-shrink: 0;
}

.menu-image { width: 100%; height: 100%; }

.menu-image-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;

  .placeholder-icon { font-size: 56rpx; }
}

.menu-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.menu-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 8rpx;
}

.menu-tags {
  display: flex;
  gap: 10rpx;
  margin-bottom: 8rpx;
}

.category-tag, .meal-tag {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
}

.category-tag {
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  color: #4338ca;
}

.meal-tag {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #92400e;
}

.menu-desc {
  font-size: 24rpx;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.menu-likes {
  display: flex;
  align-items: center;
  gap: 6rpx;
  margin-top: 10rpx;

  .likes-icon { font-size: 26rpx; }
  .likes-count { font-size: 24rpx; color: #ef4444; font-weight: 600; }
}

.menu-action {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  flex-shrink: 0;
}

.action-btn {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14rpx;
  cursor: pointer;
  transition: all 0.2s ease;

  &.edit-btn {
    background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
    .action-icon { color: #2563eb; font-size: 28rpx; }
  }

  &.del-btn {
    background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
    .action-icon { color: #ef4444; font-size: 28rpx; }
  }

  &:active { transform: scale(0.9); }
}

.fab-btn {
  position: fixed;
  right: 40rpx;
  bottom: 140rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(99,102,241,0.35);
  cursor: pointer;
  z-index: 50;
  transition: all 0.2s ease;

  .fab-icon { color: #fff; font-size: 56rpx; font-weight: 300; }

  &:active { transform: scale(0.9); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

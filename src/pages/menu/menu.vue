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
      <!-- 前三名领奖台 -->
      <view class="podium-section" v-if="top3.length > 0">
        <view class="podium-title">
          <text class="podium-title-icon">🏆</text>
          <text class="podium-title-text">大家最喜爱的菜品</text>
        </view>
        <view class="podium-list">
          <!-- 第二名 -->
          <view class="podium-item rank-2" v-if="top3[1]">
            <view class="podium-rank-badge">2</view>
            <view class="podium-image-wrap" @click="goDetail(top3[1])">
              <image v-if="top3[1].image" :src="top3[1].image" mode="aspectFill" class="podium-image" />
              <view v-else class="podium-image-placeholder"><text>🥈</text></view>
            </view>
            <text class="podium-name">{{ top3[1].name }}</text>
            <view class="podium-like-btn" :class="{ liked: top3[1].isLiked, animating: animatingIds[top3[1].id] }" @click.stop="handleQuickLike(top3[1])">
              <text class="podium-like-label">{{ top3[1].isLiked ? '已选' : '我想吃' }}</text>
              <text class="podium-like-heart">{{ top3[1].isLiked ? '❤️' : '🤍' }}</text>
              <text class="podium-like-count">{{ top3[1].likes || 0 }}</text>
            </view>
            <view class="hearts-burst" v-if="animatingIds[top3[1].id]">
              <text class="burst-heart bh1">❤️</text>
              <text class="burst-heart bh2">❤️</text>
              <text class="burst-heart bh3">❤️</text>
            </view>
          </view>
          <!-- 第一名 -->
          <view class="podium-item rank-1" v-if="top3[0]">
            <view class="podium-crown">👑</view>
            <view class="podium-rank-badge">1</view>
            <view class="podium-image-wrap" @click="goDetail(top3[0])">
              <image v-if="top3[0].image" :src="top3[0].image" mode="aspectFill" class="podium-image" />
              <view v-else class="podium-image-placeholder"><text>🥇</text></view>
            </view>
            <text class="podium-name">{{ top3[0].name }}</text>
            <view class="podium-like-btn" :class="{ liked: top3[0].isLiked, animating: animatingIds[top3[0].id] }" @click.stop="handleQuickLike(top3[0])">
              <text class="podium-like-label">{{ top3[0].isLiked ? '已选' : '我想吃' }}</text>
              <text class="podium-like-heart">{{ top3[0].isLiked ? '❤️' : '🤍' }}</text>
              <text class="podium-like-count">{{ top3[0].likes || 0 }}</text>
            </view>
            <view class="hearts-burst" v-if="animatingIds[top3[0].id]">
              <text class="burst-heart bh1">❤️</text>
              <text class="burst-heart bh2">❤️</text>
              <text class="burst-heart bh3">❤️</text>
            </view>
          </view>
          <!-- 第三名 -->
          <view class="podium-item rank-3" v-if="top3[2]">
            <view class="podium-rank-badge">3</view>
            <view class="podium-image-wrap" @click="goDetail(top3[2])">
              <image v-if="top3[2].image" :src="top3[2].image" mode="aspectFill" class="podium-image" />
              <view v-else class="podium-image-placeholder"><text>🥉</text></view>
            </view>
            <text class="podium-name">{{ top3[2].name }}</text>
            <view class="podium-like-btn" :class="{ liked: top3[2].isLiked, animating: animatingIds[top3[2].id] }" @click.stop="handleQuickLike(top3[2])">
              <text class="podium-like-label">{{ top3[2].isLiked ? '已选' : '我想吃' }}</text>
              <text class="podium-like-heart">{{ top3[2].isLiked ? '❤️' : '🤍' }}</text>
              <text class="podium-like-count">{{ top3[2].likes || 0 }}</text>
            </view>
            <view class="hearts-burst" v-if="animatingIds[top3[2].id]">
              <text class="burst-heart bh1">❤️</text>
              <text class="burst-heart bh2">❤️</text>
              <text class="burst-heart bh3">❤️</text>
            </view>
          </view>
        </view>
      </view>

      <scroll-view scroll-y class="menu-list" @scrolltolower="loadMore" :lower-threshold="80">
        <view v-if="loading && menuItems.length === 0" class="loading-tip">
          <view class="loading-spinner"></view>
          <text class="loading-text">加载中...</text>
        </view>
        <view v-else-if="!loading && filteredItems.length === 0" class="empty-tip">
          <text class="empty-icon">🍽️</text>
          <text class="empty-title">暂无菜品</text>
          <text class="empty-hint">快来点赞你喜欢的菜品吧</text>
        </view>
        <view
          v-for="(item, index) in filteredItems"
          :key="item.id || index"
          class="menu-card"
          :class="{ 'rank-card': index < 3 }"
          @click="goDetail(item)"
        >
          <view class="rank-number">
            <text class="rank-num" :class="{ 'top-rank': index < 3 }">{{ index + 1 }}</text>
          </view>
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
          </view>
          <!-- 突出的点赞按钮 -->
          <view class="like-action" @click.stop="handleQuickLike(item)">
            <view class="like-action-inner" :class="{ liked: item.isLiked, animating: animatingIds[item.id] }">
              <text class="like-action-label">{{ item.isLiked ? '已选' : '我想吃这个' }}</text>
              <view class="like-action-heart-wrap">
                <text class="like-action-heart">{{ item.isLiked ? '❤️' : '🤍' }}</text>
              </view>
              <text class="like-action-count">{{ item.likes || 0 }}</text>
            </view>
            <!-- 飘心动画 -->
            <view class="hearts-burst" v-if="animatingIds[item.id]">
              <text class="burst-heart bh1">❤️</text>
              <text class="burst-heart bh2">❤️</text>
              <text class="burst-heart bh3">❤️</text>
              <text class="burst-heart bh4">❤️</text>
              <text class="burst-heart bh5">❤️</text>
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
import { getAllLikedIds, isLiked, addLike, removeLike } from '@/utils/like.js'
import { isLoggedIn, checkTokenValidity } from '@/utils/auth'
import { CATEGORIES_WITH_ALL, getCategoryName, getMealTypeName } from '@/utils/categories.js'
import DishDetailModal from '@/components/DishDetailModal.vue'

export default {
  components: {
    DishDetailModal
  },
  data() {
    return {
      categories: CATEGORIES_WITH_ALL,
      activeCategory: 0,
      menuItems: [],
      loading: false,
      loadingMore: false,
      page: 1,
      pageSize: 500,
      hasMore: true,
      totalCount: 0,
      showDetail: false,
      detailMenu: {},
      animatingIds: {}
    }
  },

  computed: {
    top3() {
      return this.filteredItems.slice(0, 3)
    },
    filteredItems() {
      if (this.activeCategory === 0) return this.menuItems
      return this.menuItems.filter(item => {
        const name = this.getCategoryName(this.activeCategory)
        return item.category === name || item.categoryId === this.activeCategory
      })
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
    },
    getCategoryName,
    getMealTypeName,

    async handleQuickLike(item) {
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

      const itemId = String(item._id || item.id)
      const index = this.menuItems.findIndex(m => String(m._id || m.id) === itemId)
      if (index === -1) return

      const wasLiked = item.isLiked
      const prevLikes = item.likes || 0
      const action = wasLiked ? 'unlike' : 'like'

      // 点赞动画
      if (action === 'like') {
        this.animatingIds = { ...this.animatingIds, [itemId]: true }
        uni.vibrateShort && uni.vibrateShort({ type: 'light' })
        setTimeout(() => {
          const newAnimating = { ...this.animatingIds }
          delete newAnimating[itemId]
          this.animatingIds = newAnimating
        }, 1200)
      }

      // 乐观更新
      this.menuItems[index].isLiked = !wasLiked
      if (action === 'like') {
        this.menuItems[index].likes = prevLikes + 1
        addLike(itemId)
      } else {
        this.menuItems[index].likes = Math.max(0, prevLikes - 1)
        removeLike(itemId)
      }

      // 重新排序（按点赞数降序）
      this.menuItems.sort((a, b) => (b.likes || 0) - (a.likes || 0))

      try {
        await call('likeMenu', { id: itemId, action })
      } catch (e) {
        // 回滚
        const rollbackIndex = this.menuItems.findIndex(m => String(m._id || m.id) === itemId)
        if (rollbackIndex > -1) {
          this.menuItems[rollbackIndex].isLiked = wasLiked
          this.menuItems[rollbackIndex].likes = prevLikes
          if (action === 'like') {
            removeLike(itemId)
          } else {
            addLike(itemId)
          }
          this.menuItems.sort((a, b) => (b.likes || 0) - (a.likes || 0))
        }
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    },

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
          sortBy: 'likes',
          sortOrder: 'desc',
          category: this.activeCategory === 0 ? '全部' : this.getCategoryName(this.activeCategory)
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

        // 前端再次按点赞数降序排序
        items.sort((a, b) => (b.likes || 0) - (a.likes || 0))

        if (isLoadMore) {
          this.menuItems = [...this.menuItems, ...items]
        } else {
          this.menuItems = items
        }

        // 弹窗打开时同步更新 detailMenu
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
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.06);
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

/* ===== 前三名领奖台 ===== */
.podium-section {
  margin-bottom: 0;
}

.podium-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 20rpx 0 16rpx;
}

.podium-title-icon {
  font-size: 40rpx;
}

.podium-title-text {
  font-size: 34rpx;
  font-weight: 700;
  background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.podium-list {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 16rpx;
  padding: 20rpx 0 0;
}

.podium-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 200rpx;
  position: relative;
  transition: all 0.2s ease;

  &:active { transform: scale(0.95); }
}

.podium-crown {
  position: absolute;
  top: -36rpx;
  font-size: 44rpx;
  z-index: 2;
}

.podium-rank-badge {
  position: absolute;
  top: -14rpx;
  right: 50%;
  transform: translateX(50%);
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 700;
  color: #fff;
  z-index: 3;
}

.rank-1 {
  .podium-rank-badge {
    background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    box-shadow: 0 4rpx 16rpx rgba(245, 158, 11, 0.4);
  }
  .podium-image-wrap {
    border: 4rpx solid #f59e0b;
    box-shadow: 0 8rpx 24rpx rgba(245, 158, 11, 0.3);
  }
}

.rank-2 {
  .podium-rank-badge {
    background: linear-gradient(135deg, #94a3b8 0%, #64748b 100%);
    box-shadow: 0 4rpx 12rpx rgba(148, 163, 184, 0.4);
  }
  .podium-image-wrap {
    border: 4rpx solid #94a3b8;
    box-shadow: 0 6rpx 20rpx rgba(148, 163, 184, 0.3);
  }
}

.rank-3 {
  .podium-rank-badge {
    background: linear-gradient(135deg, #b45309 0%, #92400e 100%);
    box-shadow: 0 4rpx 12rpx rgba(180, 83, 9, 0.4);
  }
  .podium-image-wrap {
    border: 4rpx solid #b45309;
    box-shadow: 0 6rpx 20rpx rgba(180, 83, 9, 0.3);
  }
}

.podium-image-wrap {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  overflow: hidden;
  margin-bottom: 12rpx;
}

.rank-1 .podium-image-wrap {
  width: 160rpx;
  height: 160rpx;
}

.podium-image {
  width: 100%;
  height: 100%;
}

.podium-image-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;

  text { font-size: 56rpx; }
}

.podium-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #1e293b;
  text-align: center;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200rpx;
}

/* 领奖台点赞按钮 */
.podium-like-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 2rpx solid #e2e8f0;
  transition: all 0.3s ease;
  position: relative;

  &.liked {
    background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
    border-color: #f87171;
    box-shadow: 0 4rpx 16rpx rgba(239, 68, 68, 0.25);
  }

  &.animating {
    animation: likeBounce 0.6s ease;
  }
}

.podium-like-label {
  font-size: 20rpx;
  color: #64748b;
  margin-bottom: 2rpx;

  .podium-like-btn.liked & {
    color: #ef4444;
  }
}

.podium-like-heart {
  font-size: 32rpx;
  line-height: 1.2;
}

.podium-like-count {
  font-size: 22rpx;
  color: #ef4444;
  font-weight: 700;
}

/* ===== 内容头部 ===== */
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

/* ===== 排行榜卡片 ===== */
.rank-number {
  width: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.rank-num {
  font-size: 32rpx;
  font-weight: 700;
  color: #cbd5e1;

  &.top-rank {
    font-size: 40rpx;
  }
}

.rank-card {
  &:nth-child(1) .rank-num { color: #f59e0b; }
  &:nth-child(2) .rank-num { color: #94a3b8; }
  &:nth-child(3) .rank-num { color: #b45309; }
}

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

/* ===== 突出的点赞按钮 ===== */
.like-action {
  flex-shrink: 0;
  position: relative;
  width: 140rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.like-action-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 130rpx;
  padding: 16rpx 8rpx;
  border-radius: 24rpx;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 3rpx solid #e2e8f0;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: visible;

  /* 未点赞状态 */
  .like-action-label {
    font-size: 18rpx;
    color: #94a3b8;
    margin-bottom: 6rpx;
    white-space: nowrap;
    font-weight: 500;
  }

  .like-action-heart-wrap {
    line-height: 1;
    margin-bottom: 4rpx;
  }

  .like-action-heart {
    font-size: 44rpx;
    display: inline-block;
    transition: transform 0.2s ease;
  }

  .like-action-count {
    font-size: 26rpx;
    color: #64748b;
    font-weight: 700;
  }

  /* 已点赞状态 */
  &.liked {
    background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 50%, #fecaca 100%);
    border-color: #fb7185;
    box-shadow: 0 6rpx 20rpx rgba(239, 68, 68, 0.2);

    .like-action-label {
      color: #e11d48;
      font-weight: 600;
    }

    .like-action-heart {
      animation: heartBeat 0.6s ease;
    }

    .like-action-count {
      color: #e11d48;
    }
  }

  /* 点赞动画状态 */
  &.animating {
    animation: likeBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);

    .like-action-heart {
      animation: heartBurst 0.6s ease;
    }
  }

  &:active {
    transform: scale(0.92);
  }
}

/* ===== 飘心动画 ===== */
.hearts-burst {
  position: absolute;
  bottom: 60%;
  left: 50%;
  transform: translateX(-50%);
  width: 120rpx;
  height: 120rpx;
  pointer-events: none;
  z-index: 20;
}

.burst-heart {
  position: absolute;
  font-size: 28rpx;
  opacity: 0;
}

.bh1 {
  left: 10%;
  animation: floatHeart1 1s ease-out forwards;
}

.bh2 {
  left: 35%;
  animation: floatHeart2 1s ease-out forwards;
  animation-delay: 0.1s;
}

.bh3 {
  left: 55%;
  animation: floatHeart3 1s ease-out forwards;
  animation-delay: 0.2s;
}

.bh4 {
  left: 25%;
  animation: floatHeart4 1s ease-out forwards;
  animation-delay: 0.15s;
}

.bh5 {
  left: 65%;
  animation: floatHeart5 1s ease-out forwards;
  animation-delay: 0.05s;
}

/* ===== 关键帧动画 ===== */
@keyframes spin {
  to { transform: rotate(360deg); }
}

@keyframes heartBeat {
  0% { transform: scale(1); }
  15% { transform: scale(1.3); }
  30% { transform: scale(1); }
  45% { transform: scale(1.2); }
  60% { transform: scale(1); }
  100% { transform: scale(1); }
}

@keyframes heartBurst {
  0% { transform: scale(1) rotate(0deg); }
  30% { transform: scale(1.6) rotate(-10deg); }
  50% { transform: scale(0.9) rotate(10deg); }
  70% { transform: scale(1.25) rotate(-5deg); }
  100% { transform: scale(1) rotate(0deg); }
}

@keyframes likeBounce {
  0% { transform: scale(1); }
  25% { transform: scale(1.15); }
  50% { transform: scale(0.95); }
  75% { transform: scale(1.08); }
  100% { transform: scale(1); }
}

@keyframes floatHeart1 {
  0% { opacity: 0; transform: translateY(0) translateX(0) scale(0.3); }
  15% { opacity: 1; transform: translateY(-20rpx) translateX(-10rpx) scale(1.1); }
  100% { opacity: 0; transform: translateY(-100rpx) translateX(-30rpx) scale(0.5); }
}

@keyframes floatHeart2 {
  0% { opacity: 0; transform: translateY(0) translateX(0) scale(0.3); }
  15% { opacity: 1; transform: translateY(-15rpx) translateX(5rpx) scale(1.1); }
  100% { opacity: 0; transform: translateY(-90rpx) translateX(15rpx) scale(0.5); }
}

@keyframes floatHeart3 {
  0% { opacity: 0; transform: translateY(0) translateX(0) scale(0.3); }
  15% { opacity: 1; transform: translateY(-25rpx) translateX(-5rpx) scale(1.1); }
  100% { opacity: 0; transform: translateY(-110rpx) translateX(25rpx) scale(0.5); }
}

@keyframes floatHeart4 {
  0% { opacity: 0; transform: translateY(0) translateX(0) scale(0.3); }
  15% { opacity: 1; transform: translateY(-18rpx) translateX(8rpx) scale(1); }
  100% { opacity: 0; transform: translateY(-95rpx) translateX(-20rpx) scale(0.4); }
}

@keyframes floatHeart5 {
  0% { opacity: 0; transform: translateY(0) translateX(0) scale(0.3); }
  15% { opacity: 1; transform: translateY(-22rpx) translateX(-8rpx) scale(1.2); }
  100% { opacity: 0; transform: translateY(-105rpx) translateX(35rpx) scale(0.5); }
}
</style>

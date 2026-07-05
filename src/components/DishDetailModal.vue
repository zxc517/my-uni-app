<template>
  <view v-if="visible" class="detail-overlay" @click="handleClose">
    <view class="detail-modal" @click.stop>
      <view class="modal-header">
        <image
          v-if="menu.image"
          :src="menu.image"
          mode="aspectFill"
          class="modal-image"
        />
        <view v-else class="modal-image-placeholder">
          <text class="placeholder-icon">🍲</text>
        </view>
        <view class="close-btn" @click="handleClose">
          <text class="close-icon">✕</text>
        </view>
      </view>
      
      <view class="modal-body">
        <view class="modal-title-row">
          <text class="modal-name">{{ menu.name }}</text>
          <view class="modal-likes" @click="handleLike">
            <text class="modal-like-icon">{{ isLiked ? '❤️' : '🤍' }}</text>
            <text class="modal-like-count">{{ menu.likes || 0 }}</text>
          </view>
        </view>
        
        <view class="modal-tags">
          <text class="modal-category-tag">{{ categoryName }}</text>
          <text class="modal-meal-tag" v-if="menu.meal_type">{{ mealTypeName }}</text>
        </view>
        
        <view class="modal-section">
          <text class="modal-section-title">菜品介绍</text>
          <text class="modal-section-content">{{ menu.description || '暂无描述' }}</text>
        </view>
        
        <view class="modal-section">
          <view class="modal-section-header">
            <text class="modal-section-title">点赞用户</text>
            <text class="modal-section-count">{{ likedUsers.length }} 人</text>
          </view>
          <view v-if="loadingLikedUsers" class="modal-loading">
            <text>加载中...</text>
          </view>
          <view v-else-if="likedUsers.length === 0" class="modal-empty">
            <text>暂无用户点赞</text>
          </view>
          <view v-else class="modal-users-list">
            <view v-for="user in likedUsers" :key="user.id" class="modal-user-item">
              <view class="modal-user-avatar">
                <image v-if="user.avatar" :src="user.avatar" class="modal-user-avatar-img" />
                <view v-else class="modal-user-avatar-default">
                  <text class="modal-user-avatar-text">{{ getAvatarText(user.nickname || user.username) }}</text>
                </view>
              </view>
              <text class="modal-user-name">{{ user.nickname || user.username }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { call } from '@/utils/cloud.js'
import { isLiked, addLike, removeLike } from '@/utils/like.js'
import { isLoggedIn } from '@/utils/auth'

export default {
  name: 'DishDetailModal',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    menu: {
      type: Object,
      default: () => ({})
    },
    categoryName: {
      type: String,
      default: ''
    },
    mealTypeName: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      isLiked: false,
      likedUsers: [],
      loadingLikedUsers: false
    }
  },
  watch: {
    visible(newVal) {
      if (newVal && this.menu.id) {
        this.isLiked = isLiked(this.menu.id)
        this.fetchLikedUsers(this.menu.id)
      } else if (!newVal) {
        this.likedUsers = []
      }
    },
    menu(newVal) {
      if (newVal && newVal.id) {
        this.isLiked = isLiked(newVal.id)
      }
    }
  },
  methods: {
    getAvatarText(name) {
      // 获取昵称/用户名的第一个字符作为默认头像
      if (!name) return '?'
      return name.charAt(0).toUpperCase()
    },
    handleClose() {
      this.$emit('close')
    },
    async fetchLikedUsers(recipeId) {
      this.loadingLikedUsers = true
      this.likedUsers = []
      try {
        const res = await call('getLikedUsers', { recipe_id: recipeId }, { useCache: false })
        if (res && res.list) {
          this.likedUsers = res.list
        }
      } catch (e) {
        console.error('fetch liked users error:', e)
      } finally {
        this.loadingLikedUsers = false
      }
    },
    async handleLike() {
      if (!this.menu.id) return
      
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
      
      const wasLiked = this.isLiked
      const prevLikes = this.menu.likes || 0
      const action = wasLiked ? 'unlike' : 'like'
      
      // 乐观更新：先改 UI
      this.isLiked = !wasLiked
      if (action === 'like') {
        this.menu.likes = prevLikes + 1
        addLike(this.menu.id)
      } else {
        this.menu.likes = Math.max(0, prevLikes - 1)
        removeLike(this.menu.id)
      }
      this.fetchLikedUsers(this.menu.id)
      this.$emit('liked')
      
      try {
        await call('likeMenu', { id: this.menu.id, action })
      } catch (e) {
        // 失败回滚
        this.isLiked = wasLiked
        this.menu.likes = prevLikes
        if (action === 'like') {
          removeLike(this.menu.id)
        } else {
          addLike(this.menu.id)
        }
        this.fetchLikedUsers(this.menu.id)
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-overlay {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 200;
  display: flex;
  align-items: flex-end;
  animation: fadeIn 0.2s ease;
}

.detail-modal {
  width: 100%;
  max-height: 85vh;
  background: #fff;
  border-radius: 40rpx 40rpx 0 0;
  animation: slideUp 0.3s ease;
  overflow: hidden;
}

.modal-header {
  position: relative;
  width: 100%;
  height: 400rpx;
}

.modal-image {
  width: 100%;
  height: 100%;
}

.modal-image-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn {
  position: absolute;
  right: 24rpx;
  top: 24rpx;
  width: 72rpx;
  height: 72rpx;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-icon {
  color: #fff;
  font-size: 36rpx;
}

.modal-body {
  padding: 32rpx;
  padding-bottom: 60rpx;
  max-height: calc(85vh - 400rpx);
  overflow-y: auto;
}

.modal-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20rpx;
}

.modal-name {
  font-size: 44rpx;
  font-weight: 700;
  color: #1e293b;
  flex: 1;
}

.modal-likes {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 20rpx;
  background: #f8fafc;
  border-radius: 24rpx;
  cursor: pointer;
}

.modal-like-icon {
  font-size: 36rpx;
}

.modal-like-count {
  font-size: 28rpx;
  color: #475569;
}

.modal-tags {
  display: flex;
  gap: 16rpx;
  margin-bottom: 28rpx;
}

.modal-category-tag, .modal-meal-tag {
  font-size: 24rpx;
  padding: 8rpx 20rpx;
  border-radius: 16rpx;
}

.modal-category-tag {
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  color: #4338ca;
}

.modal-meal-tag {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #92400e;
}

.modal-section {
  margin-bottom: 32rpx;
}

.modal-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.modal-section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1e293b;
}

.modal-section-count {
  font-size: 24rpx;
  color: #94a3b8;
}

.modal-section-content {
  font-size: 28rpx;
  color: #64748b;
  line-height: 1.6;
}

.modal-loading, .modal-empty {
  padding: 32rpx;
  text-align: center;
  font-size: 26rpx;
  color: #94a3b8;
}

.modal-users-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.modal-user-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 24rpx;
  background: #f8fafc;
  border-radius: 24rpx;
  transition: all 0.2s ease;
}
.modal-user-item:active {
  background: #f1f5f9;
  transform: scale(0.98);
}

.modal-user-avatar {
  width: 56rpx;
  height: 56rpx;
  flex-shrink: 0;
}

.modal-user-avatar-img {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #e2e8f0;
}

.modal-user-avatar-default {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-user-avatar-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
}

.modal-user-name {
  font-size: 26rpx;
  color: #475569;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(100rpx); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
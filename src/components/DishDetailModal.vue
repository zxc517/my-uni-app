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

        <!-- 评论区 -->
        <view class="modal-section">
          <view class="modal-section-header">
            <text class="modal-section-title">评论</text>
            <text class="modal-section-count">{{ comments.length }} 条</text>
          </view>

          <!-- 评论输入入口 -->
          <view v-if="!showCommentInput" class="comment-toggle" @click="handleShowCommentInput">
            <text class="comment-toggle-text">说点什么...</text>
          </view>

          <!-- 评论输入框 -->
          <view v-if="showCommentInput" class="comment-input-area">
            <textarea
              v-model="commentText"
              class="comment-textarea"
              placeholder="输入你想说的..."
              placeholder-class="comment-placeholder"
              :maxlength="500"
              auto-height
              :focus="showCommentInput"
            />
            <view class="comment-input-actions">
              <text class="comment-input-count">{{ commentText.length }}/500</text>
              <view class="comment-input-btns">
                <text class="comment-cancel-btn" @click="cancelComment">取消</text>
                <view
                  class="comment-submit-btn"
                  :class="{ disabled: !commentText.trim() || submittingComment }"
                  @click="submitComment"
                >
                  <text>{{ submittingComment ? '发送中...' : '发送' }}</text>
                </view>
              </view>
            </view>
          </view>

          <!-- 评论列表 -->
          <view v-if="loadingComments" class="modal-loading">
            <text>加载中...</text>
          </view>
          <view v-else-if="comments.length === 0" class="modal-empty">
            <text>暂无评论，快来抢沙发吧~</text>
          </view>
          <view v-else class="comment-list-wrapper">
            <view class="comment-list-divider">
              <view class="comment-list-divider-line"></view>
              <text class="comment-list-divider-text">全部评论</text>
              <view class="comment-list-divider-line"></view>
            </view>
            <view class="comment-list">
            <view v-for="comment in comments" :key="comment.id" class="comment-item">
              <view class="comment-avatar">
                <image v-if="comment.user.avatar" :src="comment.user.avatar" class="comment-avatar-img" />
                <view v-else class="comment-avatar-default">
                  <text class="comment-avatar-text">{{ getAvatarText(comment.user.nickname || comment.user.username) }}</text>
                </view>
              </view>
              <view class="comment-content-wrap">
                <view class="comment-author-row">
                  <text class="comment-author">{{ comment.user.nickname || comment.user.username }}</text>
                  <text
                    v-if="canDeleteComment"
                    class="comment-delete-btn"
                    :class="{ deleting: deletingCommentId === comment.id }"
                    @click.stop="deleteComment(comment)"
                  >{{ deletingCommentId === comment.id ? '删除中' : '删除' }}</text>
                </view>
                <text class="comment-text">{{ comment.content }}</text>
                <text class="comment-time">{{ formatTime(comment.created_at) }}</text>
              </view>
            </view>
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
import { isLoggedIn, isAdmin } from '@/utils/auth'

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
      loadingLikedUsers: false,
      comments: [],
      loadingComments: false,
      showCommentInput: false,
      commentText: '',
      submittingComment: false,
      deletingCommentId: ''
    }
  },
  computed: {
    canDeleteComment() {
      return isLoggedIn() && isAdmin()
    }
  },
  watch: {
    visible(newVal) {
      if (newVal && this.menu.id) {
        this.isLiked = isLiked(this.menu.id)
        this.fetchLikedUsers(this.menu.id)
        this.fetchComments(this.menu.id)
      } else if (!newVal) {
        this.likedUsers = []
        this.comments = []
        this.showCommentInput = false
        this.commentText = ''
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
    },
    async fetchComments(recipeId) {
      this.loadingComments = true
      try {
        const res = await call('commentMenu', { action: 'list', recipe_id: recipeId }, { useCache: false })
        if (res && res.list) {
          this.comments = res.list
        }
      } catch (e) {
        console.error('fetch comments error:', e)
      } finally {
        this.loadingComments = false
      }
    },
    handleShowCommentInput() {
      if (!isLoggedIn()) {
        uni.showModal({
          title: '提示',
          content: '登录后即可评论，是否前往登录？',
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
      this.showCommentInput = true
    },
    cancelComment() {
      this.showCommentInput = false
      this.commentText = ''
    },
    async submitComment() {
      if (!this.commentText.trim() || this.submittingComment) return

      this.submittingComment = true
      try {
        const res = await call('commentMenu', {
          action: 'add',
          recipe_id: this.menu.id,
          content: this.commentText.trim()
        }, { useCache: false })

        if (res && res.id) {
          // 插入到列表顶部
          this.comments.unshift(res)
          this.commentText = ''
          this.showCommentInput = false
          uni.showToast({ title: '评论成功', icon: 'success' })
        }
      } catch (e) {
        if (e.code === 403) {
          uni.showModal({
            title: '提示',
            content: e.message || '评论内容含违规信息，请修改',
            showCancel: false
          })
        } else {
          uni.showToast({ title: e.message || '评论失败', icon: 'none' })
        }
      } finally {
        this.submittingComment = false
      }
    },
    formatTime(timestamp) {
      if (!timestamp) return ''
      const now = Date.now()
      const diff = now - timestamp
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
      if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
      if (diff < 2592000000) return Math.floor(diff / 86400000) + '天前'
      const d = new Date(timestamp)
      return (d.getMonth() + 1) + '月' + d.getDate() + '日'
    },
    deleteComment(comment) {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除这条评论吗？',
        confirmText: '删除',
        confirmColor: '#ef4444',
        cancelText: '取消',
        success: async (res) => {
          if (!res.confirm) return

          this.deletingCommentId = comment.id
          try {
            await call('commentMenu', {
              action: 'delete',
              comment_id: comment.id
            }, { useCache: false })

            this.comments = this.comments.filter(c => c.id !== comment.id)
            uni.showToast({ title: '已删除', icon: 'success' })
          } catch (e) {
            if (e.code === 403) {
              uni.showModal({
                title: '提示',
                content: e.message || '权限不足',
                showCancel: false
              })
            } else {
              uni.showToast({ title: e.message || '删除失败', icon: 'none' })
            }
          } finally {
            this.deletingCommentId = ''
          }
        }
      })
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
  max-height: 90vh;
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
  max-height: calc(90vh - 400rpx);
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

/* ========== 评论区样式 ========== */

.comment-toggle {
  padding: 20rpx 24rpx;
  background: #f8fafc;
  border-radius: 16rpx;
  border: 1rpx solid #e2e8f0;
  margin-bottom: 28rpx;
}

.comment-toggle-text {
  font-size: 26rpx;
  color: #94a3b8;
}

.comment-input-area {
  background: #f8fafc;
  border-radius: 16rpx;
  border: 1rpx solid #e2e8f0;
  padding: 20rpx;
  margin-bottom: 28rpx;
}

.comment-textarea {
  width: 100%;
  min-height: 120rpx;
  font-size: 28rpx;
  color: #1e293b;
  line-height: 1.5;
}

.comment-placeholder {
  color: #94a3b8;
  font-size: 28rpx;
}

.comment-input-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16rpx;
}

.comment-input-count {
  font-size: 24rpx;
  color: #94a3b8;
}

.comment-input-btns {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.comment-cancel-btn {
  font-size: 26rpx;
  color: #64748b;
  padding: 8rpx 16rpx;
}

.comment-submit-btn {
  padding: 12rpx 36rpx;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 24rpx;
  color: #fff;
  font-size: 26rpx;
  font-weight: 500;
  transition: all 0.2s ease;
}

.comment-submit-btn.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.comment-list-wrapper {
  margin-top: 8rpx;
}

.comment-list-divider {
  display: flex;
  align-items: center;
  margin-bottom: 28rpx;
}

.comment-list-divider-line {
  flex: 1;
  height: 1rpx;
  background: #e2e8f0;
}

.comment-list-divider-text {
  padding: 0 24rpx;
  font-size: 24rpx;
  color: #94a3b8;
  white-space: nowrap;
}

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.comment-item {
  display: flex;
  gap: 16rpx;
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid #f1f5f9;
}

.comment-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.comment-avatar {
  width: 64rpx;
  height: 64rpx;
  flex-shrink: 0;
}

.comment-avatar-img {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: #e2e8f0;
}

.comment-avatar-default {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.comment-avatar-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
}

.comment-content-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.comment-author-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.comment-author {
  font-size: 26rpx;
  font-weight: 500;
  color: #475569;
}

.comment-delete-btn {
  font-size: 22rpx;
  color: #ef4444;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  background: #fef2f2;
  flex-shrink: 0;
}

.comment-delete-btn.deleting {
  opacity: 0.5;
  pointer-events: none;
}

.comment-text {
  font-size: 28rpx;
  color: #1e293b;
  line-height: 1.5;
  word-break: break-all;
}

.comment-time {
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 4rpx;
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
<template>
  <view class="profile-container">
    <view class="profile-header">
      <view class="avatar-area" @click="handleAvatarClick">
        <view class="avatar-wrapper">
          <image 
            v-if="userInfo.avatar" 
            :src="userInfo.avatar" 
            class="avatar" 
            mode="aspectFill"
            @error="handleAvatarError"
          />
          <view v-else class="avatar">
            <text class="avatar-icon">👤</text>
          </view>
          <view class="avatar-edit" v-if="isLoggedIn">
            <text class="edit-icon">📷</text>
          </view>
        </view>
        <view class="user-info">
          <view class="user-name-row">
            <text class="user-name">{{ userInfo.name || '点击登录' }}</text>
            <text class="edit-name-icon" v-if="isLoggedIn">✏️</text>
          </view>
          <text class="user-role">{{ userInfo.role || '游客' }}</text>
        </view>
      </view>
      <view class="login-btn" v-if="!isLoggedIn" @click="goLogin">
        <text>登录</text>
      </view>
      <view class="logout-btn" v-else @click="handleLogout">
        <text>退出</text>
      </view>
    </view>
    
    <view class="profile-card">
      <view class="card-item" @click="goMenuEdit">
        <view class="card-icon">🍽️</view>
        <view class="card-content">
          <text class="card-title">编辑菜单</text>
          <text class="card-desc">添加、修改、删除菜品</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
      <view class="card-item" @click="goEditRecipe">
        <view class="card-icon">📝</view>
        <view class="card-content">
          <text class="card-title">编辑食谱</text>
          <text class="card-desc">管理每日食谱</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
      <view class="card-item" @click="goLikeManage">
        <view class="card-icon">❤️</view>
        <view class="card-content">
          <text class="card-title">点赞管理</text>
          <text class="card-desc">管理菜品点赞</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
    </view>
    
    <view class="profile-card">
      <view class="card-item" @click="navigateTo('settings')">
        <view class="card-icon">⚙️</view>
        <view class="card-content">
          <text class="card-title">设置</text>
          <text class="card-desc">账号设置与管理</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
      <view class="card-item" @click="showPasswordModal = true">
        <view class="card-icon">🔐</view>
        <view class="card-content">
          <text class="card-title">修改密码</text>
          <text class="card-desc">更改登录密码</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
      <view class="card-item" @click="navigateTo('feedback')">
        <view class="card-icon">💬</view>
        <view class="card-content">
          <text class="card-title">意见反馈</text>
          <text class="card-desc">帮助我们改进</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
      <view class="card-item" @click="navigateTo('about')">
        <view class="card-icon">ℹ️</view>
        <view class="card-content">
          <text class="card-title">关于我们</text>
          <text class="card-desc">版本号 1.0.2</text>
        </view>
        <text class="card-arrow">›</text>
      </view>
    </view>
    
    <!-- 编辑资料弹窗 -->
    <view v-if="showEditModal" class="modal-mask" @click="showEditModal = false"></view>
    <view v-if="showEditModal" class="edit-modal">
      <view class="modal-header">
        <text class="modal-title">编辑资料</text>
        <text class="modal-close" @click="showEditModal = false">✕</text>
      </view>
      <view class="modal-content">
        <view class="form-item">
          <text class="form-label">头像</text>
          <view class="avatar-upload-area">
            <view class="upload-avatar">
              <image 
                v-if="editForm.avatar" 
                :src="editForm.avatar" 
                class="preview-avatar" 
                mode="aspectFill"
              />
              <view v-else class="preview-avatar-placeholder">
                <text class="placeholder-icon">📷</text>
              </view>
            </view>
            <view class="upload-btn" @click="chooseAvatar">
              <text>更换头像</text>
            </view>
          </view>
        </view>
        <view class="form-item">
          <text class="form-label">用户名</text>
          <input 
            v-model="editForm.username" 
            class="form-input" 
            placeholder="请输入用户名"
          />
        </view>
      </view>
      <view class="modal-footer">
        <view class="btn-cancel" @click="showEditModal = false">
          <text>取消</text>
        </view>
        <view class="btn-confirm" @click="saveProfile">
          <text>保存</text>
        </view>
      </view>
    </view>
    
    <!-- 修改密码弹窗 -->
    <view v-if="showPasswordModal" class="modal-mask" @click="showPasswordModal = false"></view>
    <view v-if="showPasswordModal" class="edit-modal">
      <view class="modal-header">
        <text class="modal-title">修改密码</text>
        <text class="modal-close" @click="showPasswordModal = false">✕</text>
      </view>
      <view class="modal-content">
        <view class="form-item">
          <text class="form-label">原密码</text>
          <input 
            v-model="passwordForm.oldPassword" 
            class="form-input" 
            type="password"
            placeholder="请输入原密码"
          />
        </view>
        <view class="form-item">
          <text class="form-label">新密码</text>
          <input 
            v-model="passwordForm.newPassword" 
            class="form-input" 
            type="password"
            placeholder="请输入新密码（至少6位）"
          />
        </view>
        <view class="form-item">
          <text class="form-label">确认密码</text>
          <input 
            v-model="passwordForm.confirmPassword" 
            class="form-input" 
            type="password"
            placeholder="请再次输入新密码"
          />
        </view>
      </view>
      <view class="modal-footer">
        <view class="btn-cancel" @click="showPasswordModal = false">
          <text>取消</text>
        </view>
        <view class="btn-confirm" @click="changePassword">
          <text>确认修改</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { call, clearCache } from '@/utils/cloud'
import { clearLikes } from '@/utils/like.js'
import { isLoggedIn, isAdmin, getCurrentUser, logout, checkTokenValidity } from '@/utils/auth'
export default {
  name: 'ProfilePage',
  data() {
    return {
      userInfo: {
        name: '',
        role: '',
        avatar: ''
      },
      loginTimestamp: 0,
      showEditModal: false,
      showPasswordModal: false,
      editForm: {
        username: '',
        avatar: ''
      },
      passwordForm: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      }
    }
  },
  computed: {
    isLoggedIn() {
      const _ = this.loginTimestamp
      return isLoggedIn()
    },
    isAdmin() {
      const _ = this.loginTimestamp
      return isAdmin()
    }
  },
  onShow() {
    checkTokenValidity({ redirect: true })
    this.loginTimestamp = Date.now()
    this.loadUserInfo()
  },
  methods: {
    handleAvatarClick() {
      if (this.isLoggedIn) {
        this.editForm.username = this.userInfo.name
        this.editForm.avatar = this.userInfo.avatar
        this.showEditModal = true
      }
    },
    loadUserInfo() {
      const user = getCurrentUser()
      if (user) {
        this.userInfo.name = user.username || '用户'
        this.userInfo.role = user.role === 'admin' ? '管理员' : '普通用户'
        this.userInfo.avatar = user.avatar || ''
      } else {
        this.userInfo.name = ''
        this.userInfo.role = ''
        this.userInfo.avatar = ''
      }
    },
    goMenuEdit() {
      if (!this.isAdmin) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.navigateTo({
        url: '/pages/profile/menu-edit',
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },
    goEditRecipe() {
      if (!this.isAdmin) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.navigateTo({
        url: '/pages/recipe/edit-recipe',
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },
    goLikeManage() {
      if (!this.isAdmin) {
        uni.showModal({
          title: '提示',
          content: '需要管理员权限',
          showCancel: false
        })
        return
      }
      uni.navigateTo({
        url: '/pages/profile/like-manage',
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },
    goLogin() {
      uni.navigateTo({
        url: '/pages/login/login',
        fail: (err) => {
          console.error('跳转失败:', err)
          uni.showToast({ title: '跳转失败', icon: 'none' })
        }
      })
    },
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            logout()
            clearCache()
            clearLikes()
            this.userInfo.name = ''
            this.userInfo.role = ''
            this.userInfo.avatar = ''
            uni.showToast({
              title: '已退出登录',
              icon: 'success'
            })
            setTimeout(() => {
              uni.reLaunch({
                url: '/pages/login/login'
              })
            }, 1500)
          }
        }
      })
    },
    navigateTo(page) {
      if (!this.isLoggedIn && page !== 'about' && page !== 'feedback') {
        uni.showToast({
          title: '请先登录',
          icon: 'none'
        })
        return
      }
      
      uni.showToast({
        title: `${page}功能开发中`,
        icon: 'none'
      })
    },
    handleAvatarError() {
      this.userInfo.avatar = ''
    },
    chooseAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          this.editForm.avatar = tempFilePath
        },
        fail: (err) => {
          console.error('选择图片失败:', err)
        }
      })
    },
    saveProfile() {
      if (!this.editForm.username && !this.editForm.avatar) {
        uni.showToast({
          title: '请修改至少一项内容',
          icon: 'none'
        })
        return
      }
      
      const updateData = {}
      if (this.editForm.username) {
        updateData.username = this.editForm.username
      }
      
      if (this.editForm.avatar) {
        uni.showLoading({ title: '上传头像...', mask: true })
        uniCloud.uploadFile({
          filePath: this.editForm.avatar,
          cloudPath: `avatars/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          success: (uploadRes) => {
            uni.hideLoading()
            const fileID = uploadRes.fileID || (uploadRes.result && uploadRes.result.fileID)
            updateData.avatar = fileID
            this.updateUserInfo(updateData)
          },
          fail: (err) => {
            uni.hideLoading()
            console.error('上传头像失败:', err)
            uni.showToast({
              title: '上传头像失败',
              icon: 'none'
            })
          }
        })
      } else {
        this.updateUserInfo(updateData)
      }
    },
    async updateUserInfo(updateData) {
      try {
        await call('updateUser', updateData, { loading: false })
        // 用 auth.js 的 getCurrentUser() 获取已解析的用户对象（避免拿到 JSON 字符串）
        let currentUser = getCurrentUser() || {}
        if (updateData.username) {
          currentUser.username = updateData.username
          this.userInfo.name = updateData.username
        }
        if (updateData.avatar) {
          currentUser.avatar = updateData.avatar
          this.userInfo.avatar = updateData.avatar
        }
        // 写回时也要 JSON.stringify（与 auth.js 的存储格式一致）
        uni.setStorageSync('currentUser', JSON.stringify(currentUser))
        this.showEditModal = false
        this.editForm = { username: '', avatar: '' }
        uni.showToast({ title: '修改成功', icon: 'success' })
      } catch (e) {
        if (e.code === 403) {
          uni.showModal({
            title: '提示',
            content: e.message || '您上传的内容含违规信息，请更换后重试',
            showCancel: false,
            confirmText: '我知道了'
          })
        } else {
          uni.showToast({ title: e.message || '修改失败', icon: 'none' })
        }
      }
    },
    async changePassword() {
      const { oldPassword, newPassword, confirmPassword } = this.passwordForm

      if (!oldPassword || !newPassword || !confirmPassword) {
        uni.showToast({ title: '请填写所有字段', icon: 'none' })
        return
      }

      if (newPassword.length < 6) {
        uni.showToast({ title: '新密码至少6位', icon: 'none' })
        return
      }

      if (newPassword !== confirmPassword) {
        uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
        return
      }

      try {
        await call('updateUser', { oldPassword, newPassword }, { loading: true, loadingTitle: '修改中...' })
        this.showPasswordModal = false
        this.passwordForm = { oldPassword: '', newPassword: '', confirmPassword: '' }
        uni.showToast({ title: '密码修改成功', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: e.message || '密码修改失败', icon: 'none' })
      }
    }
  }
}
</script>

<style lang="scss">
.profile-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  padding-bottom: 120rpx;
}

.profile-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 30rpx 40rpx;
  display: flex;
  align-items: center;
}

.avatar-area {
  display: flex;
  align-items: center;
  flex: 1;
}

.avatar-wrapper {
  position: relative;
  margin-right: 24rpx;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-icon {
  font-size: 56rpx;
}

.avatar-edit {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 40rpx;
  height: 40rpx;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.edit-icon {
  font-size: 20rpx;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.user-name-row {
  display: flex;
  align-items: center;
}

.user-name {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
  margin-bottom: 8rpx;
}

.edit-name-icon {
  font-size: 24rpx;
  margin-left: 8rpx;
}

.user-role {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.login-btn, .logout-btn {
  padding: 16rpx 32rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 32rpx;
  
  text {
    color: #fff;
    font-size: 28rpx;
  }
}

.logout-btn {
  background: rgba(255, 107, 107, 0.8);
}

.profile-card {
  background: #fff;
  margin: 30rpx;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.06);
}

.card-item {
  display: flex;
  align-items: center;
  padding: 32rpx 30rpx;
  border-bottom: 1rpx solid #f1f5f9;
  transition: all 0.25s ease;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:active {
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    transform: scale(0.98);
    padding-left: 36rpx;
  }
}

.card-icon {
  font-size: 40rpx;
  margin-right: 24rpx;
}

.card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-title {
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
}

.card-desc {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}

.card-arrow {
  font-size: 36rpx;
  color: #ccc;
}

.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.edit-modal {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  z-index: 1001;
  padding-bottom: env(safe-area-inset-bottom);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.modal-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #333;
}

.modal-close {
  font-size: 36rpx;
  color: #999;
  padding: 8rpx;
}

.modal-content {
  padding: 30rpx;
}

.form-item {
  margin-bottom: 30rpx;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 16rpx;
}

.avatar-upload-area {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.upload-avatar {
  width: 120rpx;
  height: 120rpx;
}

.preview-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.preview-avatar-placeholder {
  width: 100%;
  height: 100%;
  background: #f5f5f5;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.placeholder-icon {
  font-size: 40rpx;
}

.upload-btn {
  padding: 16rpx 32rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 32rpx;
  
  text {
    color: #fff;
    font-size: 26rpx;
  }
}

.form-input {
  width: 100%;
  height: 88rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 30rpx;
}

.modal-footer {
  display: flex;
  gap: 24rpx;
  padding: 24rpx 30rpx;
  border-top: 1rpx solid #f0f0f0;
}

.btn-cancel, .btn-confirm {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  text {
    font-size: 30rpx;
  }
}

.btn-cancel {
  background: #f5f5f5;
  
  text {
    color: #666;
  }
}

.btn-confirm {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  
  text {
    color: #fff;
  }
}
</style>

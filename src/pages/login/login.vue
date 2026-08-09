<template>
  <view class="login-container">
    <view class="bg-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
      <view class="circle circle-3"></view>
    </view>

    <view class="login-wrapper">
      <!-- Logo 区域 -->
      <view class="logo-area">
        <view class="logo-icon-wrap">
          <image class="logo-icon-img" :src="wxAvatar || '/static/logo-bowl.png'" mode="aspectFit" />
        </view>
        <text class="logo-title">知味鉴评</text>
        <text class="logo-subtitle">记录每一餐的美好</text>
      </view>

      <!-- ===== 模式一：微信登录（默认） ===== -->
      <view v-if="!showAccountLogin" class="wx-section">
        <button class="wx-login-btn" :loading="wxLoading" :disabled="wxLoading" @click="handleWxLogin">
          <text class="wx-btn-icon">💬</text>
          <text>{{ wxLoading ? '登录中...' : '微信登录' }}</text>
        </button>

        <view class="account-toggle" @click="showAccountLogin = true">
          <text class="account-toggle-text">账号密码登录</text>
        </view>
      </view>

      <!-- ===== 模式二：账号密码登录（点击展开） ===== -->
      <view v-else class="account-section">
        <view class="back-to-wx" @click="backToWxLogin">
          <text class="back-icon">←</text>
          <text class="back-text">返回微信登录</text>
        </view>

        <view class="form-item">
          <view class="input-wrapper" :class="{ focused: focusField === 'username', filled: loginForm.username }">
            <text class="input-icon">👤</text>
            <input
              v-model="loginForm.username"
              class="input-field"
              placeholder="用户名"
              placeholder-class="placeholder"
              @focus="focusField = 'username'"
              @blur="focusField = ''"
            />
          </view>
        </view>
        <view class="form-item">
          <view class="input-wrapper" :class="{ focused: focusField === 'password', filled: loginForm.password }">
            <text class="input-icon">🔒</text>
            <input
              v-model="loginForm.password"
              class="input-field"
              type="password"
              placeholder="密码"
              placeholder-class="placeholder"
              @focus="focusField = 'password'"
              @blur="focusField = ''"
            />
          </view>
        </view>

        <view class="form-row">
          <view class="remember-me" @click="loginForm.rememberMe = !loginForm.rememberMe">
            <view class="rm-checkbox" :class="{ checked: loginForm.rememberMe }">
              <text v-if="loginForm.rememberMe" class="rm-check-icon">✓</text>
            </view>
            <text class="rm-text">记住密码</text>
          </view>
          <text class="toggle-link" @click="toggleForm">{{ showRegister ? '返回登录' : '注册账号' }}</text>
        </view>

        <!-- 登录按钮 -->
        <view v-if="!showRegister" class="submit-btn" :class="{ disabled: !loginValid || loginLoading }" @click="handleLogin">
          <text class="btn-text">{{ loginLoading ? '登录中...' : '登录' }}</text>
        </view>

        <!-- 注册面板 -->
        <view v-if="showRegister" class="register-panel">
          <view class="form-item">
            <view class="input-wrapper">
              <text class="input-icon">👤</text>
              <input
                v-model="registerForm.username"
                class="input-field"
                placeholder="用户名（3-20位）"
                placeholder-class="placeholder"
              />
            </view>
          </view>
          <view class="form-item">
            <view class="input-wrapper">
              <text class="input-icon">🔒</text>
              <input
                v-model="registerForm.password"
                class="input-field"
                type="password"
                placeholder="密码（至少6位）"
                placeholder-class="placeholder"
              />
            </view>
          </view>
          <view class="form-item">
            <view class="input-wrapper">
              <text class="input-icon">🔐</text>
              <input
                v-model="registerForm.confirmPassword"
                class="input-field"
                type="password"
                placeholder="确认密码"
                placeholder-class="placeholder"
              />
            </view>
          </view>
          <view class="submit-btn" :class="{ disabled: !registerValid || loginLoading }" @click="handleRegister">
            <text class="btn-text">{{ loginLoading ? '注册中...' : '注册' }}</text>
          </view>
        </view>
      </view>

      <!-- 游客模式 -->
      <view class="visitor-btn" @click="skipLogin">
        <text class="visitor-text">游客模式进入</text>
      </view>

      <!-- 协议勾选 -->
      <view class="policy-row">
        <view class="policy-checkbox" :class="{ checked: agreedPolicy }" @click="agreedPolicy = !agreedPolicy">
          <text v-if="agreedPolicy" class="policy-check-icon">✓</text>
        </view>
        <text class="policy-text">
          我已阅读并同意
          <text class="policy-link" @click.stop="goToAgreement">《用户协议》</text>
          和
          <text class="policy-link" @click.stop="goToPrivacy">《隐私政策》</text>
        </text>
      </view>
    </view>

    <!-- 微信授权弹窗（选择头像和昵称） -->
    <view v-if="showWxAuth" class="wx-auth-mask">
      <view class="wx-auth-dialog" @click.stop>
        <view class="wx-auth-close" @click="cancelWxAuth">✕</view>

        <text class="wx-auth-title">微信授权登录</text>
        <text class="wx-auth-desc">请选择头像并填写昵称</text>

        <view class="wx-steps">
          <view class="wx-step" :class="{ done: wxAvatar }">
            <view class="wx-step-icon">
              <text v-if="wxAvatar">✓</text>
              <text v-else>1</text>
            </view>
            <text class="wx-step-text">选择头像</text>
          </view>
          <view class="wx-step-line" :class="{ active: wxAvatar }"></view>
          <view class="wx-step" :class="{ done: wxNickname.trim() }">
            <view class="wx-step-icon">
              <text v-if="wxNickname.trim()">✓</text>
              <text v-else>2</text>
            </view>
            <text class="wx-step-text">填写昵称</text>
          </view>
        </view>

        <view class="wx-avatar-section">
          <button class="wx-avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
            <image v-if="wxAvatar" :src="wxAvatar" class="wx-avatar-img" />
            <view v-else class="wx-avatar-placeholder">
              <view class="wx-plus-icon">+</view>
              <text class="wx-avatar-text">选择头像</text>
            </view>
          </button>
        </view>

        <view class="wx-nickname-section">
          <text class="wx-input-label">昵称</text>
          <input
            class="wx-nickname-input"
            type="nickname"
            v-model="wxNickname"
            placeholder="请输入昵称"
            placeholder-class="wx-nickname-placeholder"
            :focus="wxNicknameFocus"
            @blur="wxNicknameFocus = false"
          />
        </view>

        <view class="wx-auth-btns">
          <view class="wx-auth-btn cancel" @click="cancelWxAuth">取消</view>
          <view
            class="wx-auth-btn confirm"
            :class="{ disabled: wxLoading }"
            @click="confirmWxLogin"
          >
            {{ wxLoading ? '登录中...' : '完成登录' }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { call, clearCache } from '@/utils/cloud'
import { setLoginState, isLoggedIn } from '@/utils/auth.js'

export default {
  name: 'LoginPage',
  data() {
    return {
      showRegister: false,
      showAccountLogin: false,
      focusField: '',
      loginLoading: false,
      wxLoading: false,
      loginForm: { username: '', password: '', rememberMe: false },
      registerForm: { username: '', password: '', confirmPassword: '' },
      // 微信登录
      wxCode: '',
      wxAvatar: '',
      wxNickname: '',
      showWxAuth: false,
      wxNicknameFocus: false,
      // 协议
      agreedPolicy: false
    }
  },
  computed: {
    loginValid() {
      return this.loginForm.username.trim() && this.loginForm.password.trim()
    },
    registerValid() {
      return this.registerForm.username.trim().length >= 3
        && this.registerForm.password.length >= 6
        && this.registerForm.confirmPassword.length > 0
    }
  },
  onLoad() {
    if (isLoggedIn()) {
      uni.switchTab({ url: '/pages/menu/menu' })
      return
    }
    this.loadRememberedUser()
  },
  methods: {
    toggleForm() {
      this.showRegister = !this.showRegister
      if (!this.showRegister) {
        this.registerForm = { username: '', password: '', confirmPassword: '' }
      }
    },

    backToWxLogin() {
      this.showAccountLogin = false
      this.showRegister = false
      this.registerForm = { username: '', password: '', confirmPassword: '' }
    },

    skipLogin() {
      if (!this.agreedPolicy) {
        uni.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' })
        return
      }
      uni.switchTab({ url: '/pages/menu/menu' })
    },

    loadRememberedUser() {
      try {
        const saved = uni.getStorageSync('rememberedLogin')
        if (saved && saved.username) {
          this.loginForm.username = saved.username
          this.loginForm.rememberMe = true
        }
      } catch (e) {}
    },

    // ========== 账号登录 ==========

    async handleLogin() {
      if (!this.loginValid || this.loginLoading) return
      if (!this.agreedPolicy) {
        uni.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' })
        return
      }
      this.loginLoading = true
      try {
        const data = await call('login', {
          username: this.loginForm.username.trim(),
          password: this.loginForm.password
        })
        setLoginState(data.token, data.user)
        if (this.loginForm.rememberMe) {
          uni.setStorageSync('rememberedLogin', { username: this.loginForm.username })
        } else {
          uni.removeStorageSync('rememberedLogin')
        }
        clearCache()
        uni.showToast({ title: '登录成功', icon: 'success', duration: 1000 })
        setTimeout(() => uni.switchTab({ url: '/pages/menu/menu' }), 1000)
      } catch (e) {
        uni.showToast({ title: e.message || '登录失败，请检查用户名或密码', icon: 'none' })
      } finally {
        this.loginLoading = false
      }
    },

    async handleRegister() {
      if (!this.registerValid || this.loginLoading) return
      if (this.registerForm.password !== this.registerForm.confirmPassword) {
        uni.showToast({ title: '两次密码不一致', icon: 'none' })
        return
      }
      this.loginLoading = true
      try {
        await call('register', {
          username: this.registerForm.username.trim(),
          password: this.registerForm.password
        })
        uni.showToast({ title: '注册成功，请登录', icon: 'success' })
        this.loginForm.username = this.registerForm.username
        this.loginForm.password = ''
        this.showRegister = false
        this.registerForm = { username: '', password: '', confirmPassword: '' }
      } catch (e) {
        uni.showToast({ title: e.message || '注册失败，用户名可能已存在', icon: 'none' })
      } finally {
        this.loginLoading = false
      }
    },

    // ========== 微信登录 ==========

    async handleWxLogin() {
      if (!this.agreedPolicy) {
        uni.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' })
        return
      }
      if (this.wxLoading) return
      this.wxLoading = true
      try {
        const code = await this.getWxCode()
        this.wxCode = code
        this.showWxAuth = true
      } catch (e) {
        uni.showToast({ title: '微信登录失败，请重试', icon: 'none' })
      } finally {
        this.wxLoading = false
      }
    },

    getWxCode() {
      return new Promise((resolve, reject) => {
        uni.login({
          provider: 'weixin',
          success: (res) => {
            res.code ? resolve(res.code) : reject(new Error('获取code失败'))
          },
          fail: () => reject(new Error('微信登录失败'))
        })
      })
    },

    onChooseAvatar(e) {
      this.wxAvatar = e.detail.avatarUrl
      this.wxNicknameFocus = false
      this.$nextTick(() => { this.wxNicknameFocus = true })
    },

    async confirmWxLogin() {
      this.wxLoading = true
      try {
        let avatarUrl = this.wxAvatar || ''
        if (avatarUrl && avatarUrl.startsWith('wxfile://')) {
          uni.showLoading({ title: '上传头像中...' })
          try {
            const uploadRes = await uniCloud.uploadFile({
              filePath: avatarUrl,
              cloudPath: 'avatar/' + Date.now() + '.jpg'
            })
            avatarUrl = uploadRes.fileID
          } catch (uploadErr) {
            console.error('头像上传失败:', uploadErr)
            avatarUrl = ''
          } finally {
            uni.hideLoading()
          }
        }
        const data = await call('wx-login', {
          code: this.wxCode,
          avatar: avatarUrl,
          nickname: this.wxNickname.trim()
        })
        setLoginState(data.token, data.user)
        clearCache()
        uni.showToast({ title: '登录成功', icon: 'success', duration: 1000 })
        setTimeout(() => uni.switchTab({ url: '/pages/menu/menu' }), 1000)
      } catch (e) {
        if (e.code === 403) {
          uni.showModal({
            title: '提示',
            content: e.message || '您上传的内容含违规信息，请更换后重试',
            showCancel: false,
            confirmText: '我知道了'
          })
        } else {
          uni.showToast({ title: e.message || '微信登录失败', icon: 'none' })
        }
      } finally {
        this.wxLoading = false
        this.showWxAuth = false
      }
    },

    cancelWxAuth() {
      this.showWxAuth = false
      this.wxCode = ''
      this.wxAvatar = ''
      this.wxNickname = ''
    },

    // ========== 协议 ==========

    goToAgreement() {
      uni.navigateTo({ url: '/pages/agreement/agreement' })
    },
    goToPrivacy() {
      uni.navigateTo({ url: '/pages/privacy/privacy' })
    }
  }
}
</script>

<style lang="scss">
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
  position: relative;
  overflow: hidden;
}

.bg-decoration {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
  .circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
  }
  .circle-1 { width: 400rpx; height: 400rpx; top: -100rpx; right: -100rpx; animation: float 8s ease-in-out infinite; }
  .circle-2 { width: 250rpx; height: 250rpx; bottom: 200rpx; left: -80rpx; animation: float 10s ease-in-out infinite reverse; }
  .circle-3 { width: 150rpx; height: 150rpx; bottom: 100rpx; right: 100rpx; background: rgba(255,255,255,0.12); animation: float 6s ease-in-out infinite; }
}

@keyframes float {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-20rpx) scale(1.05); }
}

// ========== 卡片容器 ==========

.login-wrapper {
  width: 100%;
  max-width: 640rpx;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 32rpx;
  padding: 48rpx 44rpx 36rpx;
  box-shadow: 0 30rpx 80rpx rgba(0, 0, 0, 0.2);
  animation: slideUp 0.5s ease-out;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

// ========== Logo ==========

.logo-area {
  text-align: center;
  margin-bottom: 36rpx;
  .logo-icon-wrap {
    width: 120rpx; height: 120rpx;
    margin: 0 auto 20rpx;
    background: #fff;
    border-radius: 32rpx;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 10rpx 28rpx rgba(99, 102, 241, 0.35);
    overflow: hidden;
  }
  .logo-icon-img { width: 100rpx; height: 100rpx; }
  .logo-title {
    display: block;
    font-size: 40rpx;
    font-weight: 700;
    background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 4rpx;
  }
  .logo-subtitle {
    display: block;
    font-size: 24rpx;
    color: #94a3b8;
  }
}

// ========== 微信登录按钮 ==========

.wx-login-btn {
  width: 100%;
  height: 96rpx;
  background: #07c160;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  border: none;
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
  box-shadow: 0 12rpx 32rpx rgba(7, 193, 96, 0.35);
  transition: all 0.25s ease;
  &::after { border: none; }
  &:active {
    transform: scale(0.98);
    box-shadow: 0 6rpx 16rpx rgba(7, 193, 96, 0.25);
  }
  .wx-btn-icon { font-size: 38rpx; }
}

// ========== 微信登录区 + 账号入口 ==========

.wx-section {
  margin-bottom: 8rpx;
}

.account-toggle {
  margin-top: 28rpx;
  height: 76rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  &:active .account-toggle-text { color: #4f46e5; }
}
.account-toggle-text {
  font-size: 26rpx;
  font-weight: 500;
  color: #6366f1;
  letter-spacing: 1rpx;
  border-bottom: 2rpx solid rgba(99, 102, 241, 0.3);
  padding-bottom: 4rpx;
}

// ========== 返回微信登录 ==========

.back-to-wx {
  display: flex;
  align-items: center;
  margin-bottom: 28rpx;
  padding: 4rpx 0;
  &:active .back-text { color: #4f46e5; }
}
.back-icon {
  font-size: 30rpx;
  color: #6366f1;
  margin-right: 8rpx;
  font-weight: 500;
}
.back-text {
  font-size: 26rpx;
  font-weight: 500;
  color: #6366f1;
  transition: color 0.2s ease;
}

// ========== 账号区域 ==========

.account-section {
  margin-top: 4rpx;
  animation: slideUp 0.3s ease-out;
  .form-item {
    margin-bottom: 20rpx;
  }
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: #f1f5f9;
  border-radius: 16rpx;
  padding: 0 28rpx;
  height: 92rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s ease;
  &.focused {
    border-color: #6366f1;
    background: #fff;
    box-shadow: 0 0 0 6rpx rgba(99, 102, 241, 0.1);
  }
  &.filled {
    background: #fff;
  }
}

.input-icon { font-size: 34rpx; margin-right: 16rpx; flex-shrink: 0; }
.input-field { flex: 1; font-size: 30rpx; color: #1e293b; }
.placeholder { color: #94a3b8; }

// ========== 记住密码 / 切换 ==========

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.remember-me {
  display: flex;
  align-items: center;
  .rm-checkbox {
    width: 36rpx; height: 36rpx;
    border: 2rpx solid #cbd5e1;
    border-radius: 8rpx;
    display: flex; align-items: center; justify-content: center;
    margin-right: 10rpx;
    transition: all 0.2s ease;
    &.checked {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      border-color: transparent;
    }
  }
  .rm-check-icon { color: #fff; font-size: 22rpx; font-weight: bold; }
  .rm-text { font-size: 26rpx; color: #64748b; }
}

.toggle-link {
  font-size: 26rpx;
  font-weight: 500;
  color: #6366f1;
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
  background: rgba(99, 102, 241, 0.08);
  &:active { background: rgba(99, 102, 241, 0.15); }
}

// ========== 提交按钮 ==========

.submit-btn {
  width: 100%;
  height: 92rpx;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 46rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 28rpx rgba(99, 102, 241, 0.35);
  transition: all 0.25s ease;
  &:active {
    transform: scale(0.98);
    box-shadow: 0 6rpx 16rpx rgba(99, 102, 241, 0.25);
  }
  &.disabled {
    background: #cbd5e1;
    box-shadow: none;
  }
}

.btn-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.register-panel {
  .form-item { margin-bottom: 16rpx; }
}

// ========== 游客模式 ==========

.visitor-btn {
  margin-top: 32rpx;
  height: 84rpx;
  background: #fff;
  border: 2rpx solid #e2e8f0;
  border-radius: 42rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  &:active {
    transform: scale(0.98);
    background: #f1f5f9;
  }
  .visitor-text {
    font-size: 28rpx;
    font-weight: 500;
    color: #64748b;
  }
}

// ========== 协议 ==========

.policy-row {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 28rpx;
  padding: 0 12rpx;
}

.policy-checkbox {
  width: 34rpx; height: 34rpx;
  border-radius: 8rpx;
  border: 2rpx solid #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10rpx;
  flex-shrink: 0;
  transition: all 0.2s ease;
  &.checked {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    border-color: transparent;
  }
}

.policy-check-icon { color: #fff; font-size: 22rpx; font-weight: bold; }

.policy-text {
  font-size: 23rpx;
  color: #64748b;
  line-height: 1.5;
}

.policy-link {
  color: #6366f1;
  font-weight: 500;
}

// ========== 微信授权弹窗 ==========

.wx-auth-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.wx-auth-dialog {
  width: 620rpx;
  background: #fff;
  border-radius: 32rpx;
  padding: 56rpx 44rpx 44rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  box-shadow: 0 40rpx 120rpx rgba(0, 0, 0, 0.15);
  animation: dialogUp 0.3s ease-out;
}

@keyframes dialogUp {
  from { opacity: 0; transform: translateY(40rpx); }
  to { opacity: 1; transform: translateY(0); }
}

.wx-auth-close {
  position: absolute;
  top: 22rpx; right: 22rpx;
  width: 52rpx; height: 52rpx;
  display: flex; align-items: center; justify-content: center;
  font-size: 32rpx; color: #94a3b8;
  border-radius: 50%;
  &:active { background: #f1f5f9; color: #64748b; }
}

.wx-auth-title {
  font-size: 38rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8rpx;
}

.wx-auth-desc {
  font-size: 26rpx;
  color: #94a3b8;
  margin-bottom: 32rpx;
}

.wx-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  margin-bottom: 44rpx;
}

.wx-step {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 24rpx;
  color: #94a3b8;
  transition: all 0.3s ease;
  &.done { color: #07c160; }
  &.done .wx-step-icon { background: #07c160; color: #fff; }
}

.wx-step-icon {
  width: 38rpx; height: 38rpx;
  border-radius: 50%;
  background: #e2e8f0;
  display: flex; align-items: center; justify-content: center;
  font-size: 22rpx; color: #94a3b8;
}

.wx-step-line {
  width: 44rpx; height: 3rpx;
  background: #e2e8f0;
  transition: all 0.3s ease;
  &.active { background: #07c160; }
}

.wx-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32rpx;
}

.wx-avatar-btn {
  width: 180rpx; height: 180rpx;
  border-radius: 50%;
  background: #f8fafc;
  display: flex; align-items: center; justify-content: center;
  padding: 0;
  border: 4rpx dashed #cbd5e1;
  overflow: hidden;
  &::after { border: none; }
  &:active { transform: scale(0.95); border-color: #6366f1; background: #eef2ff; }
}

.wx-avatar-img {
  width: 180rpx; height: 180rpx; border-radius: 50%;
}

.wx-avatar-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  .wx-plus-icon {
    width: 72rpx; height: 72rpx;
    border-radius: 50%;
    background: #e2e8f0;
    display: flex; align-items: center; justify-content: center;
    font-size: 48rpx; color: #94a3b8; font-weight: 300;
    margin-bottom: 8rpx;
  }
  .wx-avatar-text { font-size: 22rpx; color: #94a3b8; }
}

.wx-nickname-section {
  width: 100%;
  margin-bottom: 44rpx;
}

.wx-input-label {
  font-size: 26rpx; color: #64748b;
  margin-bottom: 10rpx;
  display: block;
  font-weight: 500;
}

.wx-nickname-input {
  width: 100%;
  height: 92rpx;
  background: #f8fafc;
  border-radius: 20rpx;
  padding: 0 28rpx;
  font-size: 30rpx;
  color: #1e293b;
  border: 2rpx solid transparent;
  &:focus {
    border-color: #6366f1;
    background: #fff;
    box-shadow: 0 0 0 6rpx rgba(99, 102, 241, 0.1);
  }
}

.wx-nickname-placeholder { color: #94a3b8; font-size: 28rpx; }

.wx-auth-btns {
  display: flex;
  width: 100%;
  gap: 20rpx;
}

.wx-auth-btn {
  flex: 1;
  height: 84rpx;
  border-radius: 42rpx;
  display: flex; align-items: center; justify-content: center;
  font-size: 28rpx; font-weight: 600;
  transition: all 0.2s ease;
  &.cancel { background: #f1f5f9; color: #64748b; }
  &.cancel:active { background: #e2e8f0; }
  &.confirm {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    color: #fff;
    box-shadow: 0 8rpx 24rpx rgba(99, 102, 241, 0.3);
  }
  &.confirm:active { transform: scale(0.98); }
  &.confirm.disabled { opacity: 0.4; box-shadow: none; }
}
</style>

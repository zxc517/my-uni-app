<template>
  <view class="privacy-popup-mask" v-if="visible" @click="handleMaskClick">
    <view class="privacy-popup-dialog" @click.stop>
      <view class="privacy-icon-wrap">
        <text class="privacy-icon">🛡️</text>
      </view>
      <text class="privacy-title">用户隐私保护提示</text>
      <text class="privacy-desc">
        感谢您使用「知味鉴评」小程序。在使用前，请仔细阅读并同意我们的
        <text class="privacy-link" @click="goToAgreement">《用户协议》</text>
        和
        <text class="privacy-link" @click="goToPrivacy">《隐私政策》</text>
        。我们将严格按照相关法律和协议保护您的个人信息安全。
      </text>
      <view class="privacy-btns">
        <view class="privacy-btn disagree" @click="handleDisagree">
          <text>不同意</text>
        </view>
        <view class="privacy-btn agree" @click="handleAgree">
          <text>同意并继续</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'PrivacyPopup',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  methods: {
    handleMaskClick() {
      // 不允许点击遮罩关闭，必须明确选择
    },
    handleAgree() {
      // 记录用户同意
      try {
        uni.setStorageSync('privacy_agreed', 'true')
        uni.setStorageSync('privacy_agree_time', Date.now())
      } catch (e) {}
      this.$emit('agree')
    },
    handleDisagree() {
      uni.showModal({
        title: '提示',
        content: '您需要同意用户协议和隐私政策才能使用本小程序的功能。',
        showCancel: false,
        confirmText: '我知道了'
      })
      this.$emit('disagree')
    },
    goToAgreement() {
      uni.navigateTo({ url: '/pages/agreement/agreement' })
    },
    goToPrivacy() {
      uni.navigateTo({ url: '/pages/privacy/privacy' })
    }
  }
}
</script>

<style>
.privacy-popup-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: privacyFadeIn 0.2s ease-out;
}

.privacy-popup-dialog {
  width: 620rpx;
  background: #fff;
  border-radius: 32rpx;
  padding: 56rpx 48rpx 48rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 40rpx 120rpx rgba(0, 0, 0, 0.2);
  animation: privacySlideUp 0.3s ease-out;
}

.privacy-icon-wrap {
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
}

.privacy-icon {
  font-size: 64rpx;
}

.privacy-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 24rpx;
}

.privacy-desc {
  font-size: 26rpx;
  color: #64748b;
  line-height: 1.8;
  margin-bottom: 48rpx;
  text-align: center;
}

.privacy-link {
  color: #6366f1;
  font-weight: 500;
  text-decoration: underline;
}

.privacy-btns {
  display: flex;
  width: 100%;
  gap: 24rpx;
}

.privacy-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 600;
  transition: all 0.2s ease;
}

.privacy-btn.disagree {
  background: #f1f5f9;
  color: #64748b;
}
.privacy-btn.disagree:active {
  background: #e2e8f0;
}

.privacy-btn.agree {
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  color: #fff;
  box-shadow: 0 8rpx 24rpx rgba(99, 102, 241, 0.3);
}
.privacy-btn.agree:active {
  transform: scale(0.98);
}

@keyframes privacyFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes privacySlideUp {
  from { opacity: 0; transform: translateY(40rpx); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

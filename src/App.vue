<template>
  <view class="app-container">
    <slot></slot>
  </view>
</template>

<script>
import { checkTokenValidity, isTokenValid, getToken, shouldShowWelcome, markWelcomeShown } from '@/utils/auth.js'

export default {
  data() {
    return {
      welcomeShownThisSession: false,
      privacyHandled: false,
      pendingAgreementReturn: false   // 标记：等待从协议页返回
    }
  },

  onLaunch: function () {
    console.log('[App onLaunch] ===== 应用启动 =====')
    // 静默 uniCloud WebSocket 关闭码 1006 的已知框架 bug
    uni.onError((err) => {
      const msg = typeof err === 'string' ? err : (err && err.message) || ''
      if (msg.includes('closeSocket') && msg.includes('1006')) return
      console.error(err)
    })
    // 延迟 800ms 确保 app 完全就绪后再执行
    setTimeout(() => {
      this.checkPrivacy()
    }, 800)
  },

  onShow: function () {
    console.log('[App onShow] privacyHandled =', this.privacyHandled, 'pendingAgreementReturn =', this.pendingAgreementReturn)
    // 用户从协议页返回 — 重新弹出隐私授权
    if (this.pendingAgreementReturn) {
      this.pendingAgreementReturn = false
      this.privacyHandled = false
      console.log('[App onShow] 从协议页返回，重新检查')
      this.checkPrivacy()
      return
    }
    // 如果 onLaunch 里的逻辑没跑（比如热更新场景），补跑一次
    if (!this.privacyHandled) {
      setTimeout(() => {
        if (!this.privacyHandled) {
          console.log('[App onShow] 补跑 checkPrivacy')
          this.checkPrivacy()
        }
      }, 500)
    }
  },

  methods: {
    checkPrivacy() {
      if (this.privacyHandled) return
      this.privacyHandled = true

      try {
        const agreed = uni.getStorageSync('privacy_agreed')
        console.log('[checkPrivacy] privacy_agreed =', agreed)

        if (agreed === 'true') {
          console.log('[checkPrivacy] 已同意，直接走欢迎流程')
          setTimeout(() => this.afterPrivacyAgreed(), 100)
        } else {
          console.log('[checkPrivacy] 未同意，准备弹隐私协议框')
          setTimeout(() => this.showPrivacyModal(), 300)
        }
      } catch (e) {
        console.error('[checkPrivacy] 异常:', e)
        // 异常时默认同意，不阻塞用户
        setTimeout(() => this.afterPrivacyAgreed(), 100)
      }
    },

    showPrivacyModal() {
      console.log('[showPrivacyModal] >>> 准备弹隐私协议框 <<<')
      uni.showModal({
        title: '用户隐私保护提示',
        content: '感谢您使用「知味鉴评」小程序。在使用前，请仔细阅读我们的《用户协议》和《隐私政策》。我们将严格按照相关法律和协议保护您的个人信息安全。\n\n点击"查看协议"可阅读详细内容，点击"同意并继续"即表示您已阅读并同意上述协议。',
        showCancel: true,
        cancelText: '查看协议',
        confirmText: '同意继续',
        confirmColor: '#6366f1',
        cancelColor: '#64748b',
        success: (res) => {
          console.log('[showPrivacyModal] 用户选择:', res.confirm ? '同意' : '查看协议')
          if (res.confirm) {
            this.onPrivacyAgreed()
          } else {
            // 查看协议 → 跳转协议页，通过 onShow 检测返回
            this.pendingAgreementReturn = true
            uni.navigateTo({
              url: '/pages/agreement/agreement',
              fail: () => {
                // 跳转失败也标记为已同意（避免卡死）
                this.pendingAgreementReturn = false
                this.privacyHandled = true
                this.onPrivacyAgreed()
              }
            })
          }
        },
        fail: (err) => {
          console.error('[showPrivacyModal] showModal 失败:', err)
          // 弹窗失败，默认同意
          this.privacyHandled = true
          this.onPrivacyAgreed()
        }
      })
    },

    onPrivacyAgreed() {
      console.log('[onPrivacyAgreed] 用户已同意隐私协议')
      try {
        uni.setStorageSync('privacy_agreed', 'true')
        uni.setStorageSync('privacy_agree_time', Date.now())
      } catch (e) {}
      this.privacyHandled = true
      setTimeout(() => this.afterPrivacyAgreed(), 200)
    },

    afterPrivacyAgreed() {
      console.log('[afterPrivacyAgreed] 开始执行欢迎+登录检查')
      // 1. 欢迎弹窗
      this.tryShowWelcome()
      // 2. 登录检查
      this.checkLoginState()
      console.log('[afterPrivacyAgreed] 完成')
    },

    checkLoginState() {
      try {
        checkTokenValidity({ redirect: true })
      } catch (e) {
        console.error('[checkLoginState] 异常:', e)
      }
    },

    tryShowWelcome() {
      console.log('[tryShowWelcome] 开始判断')

      if (this.welcomeShownThisSession) {
        console.log('[tryShowWelcome] 本会话已显示，跳过')
        return
      }

      const token = getToken()
      console.log('[tryShowWelcome] token:', token ? '存在' : '不存在')

      if (token && !isTokenValid()) {
        console.log('[tryShowWelcome] token 过期，跳过')
        return
      }

      const should = shouldShowWelcome()
      console.log('[tryShowWelcome] shouldShowWelcome =', should)

      if (!should) {
        console.log('[tryShowWelcome] 不显示')
        return
      }

      console.log('[tryShowWelcome] ✅✅✅ 准备弹出欢迎框！')
      this.welcomeShownThisSession = true

      uni.showModal({
        title: '知味品三餐，鉴评好食谱',
        content: '人间烟火，不过一日三餐。\n【知味鉴评】实时更新当周食谱，图片真实展示美味佳肴，诚邀大家客观点赞和留言，促进我们不断优化食谱和提升厨艺。',
        showCancel: false,
        confirmText: '关闭',
        confirmColor: '#667eea',
        success: () => {
          console.log('[tryShowWelcome] 用户关闭欢迎框')
          markWelcomeShown()
        },
        fail: (err) => {
          console.error('[tryShowWelcome] showModal 失败:', err)
        },
        complete: () => {
          this.welcomeShownThisSession = false
        }
      })
    }
  }
}
</script>

<style lang="scss">
.app-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%);
}
</style>

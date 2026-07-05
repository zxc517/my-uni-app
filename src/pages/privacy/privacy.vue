<template>
  <view class="page-container">
    <view class="page-header">
      <text class="page-title">隐私政策</text>
      <text class="page-update">更新日期：2026年6月28日</text>
    </view>
    <scroll-view class="page-content" scroll-y>
      <view class="section">
        <text class="section-title">一、我们收集的信息</text>
        <text class="section-text">1.1 您在使用本程序时，可能需要提供以下信息：</text>
        <text class="section-list">· 账号信息：用户名、密码（加密存储）</text>
        <text class="section-list">· 微信信息：昵称、头像（仅微信登录时）</text>
        <text class="section-list">· 使用数据：菜品浏览记录、点赞记录</text>
        <text class="section-text">1.2 您可以选择不提供某些信息，但这可能导致无法使用本程序的某些功能。</text>
      </view>

      <view class="section">
        <text class="section-title">二、我们如何使用您的信息</text>
        <text class="section-text">2.1 我们使用收集的信息为您提供以下服务：</text>
        <text class="section-list">· 提供、维护和改进本程序的服务</text>
        <text class="section-list">· 开发新的功能和服务</text>
        <text class="section-list">· 保护您和「知味鉴评」的合法权益</text>
        <text class="section-text">2.2 我们不会将您的个人信息用于本政策未载明的其他用途。</text>
      </view>

      <view class="section">
        <text class="section-title">三、信息共享与披露</text>
        <text class="section-text">3.1 我们不会向第三方共享、转让、公开披露您的个人信息，但以下情况除外：</text>
        <text class="section-list">· 事先获得您的明确授权同意</text>
        <text class="section-list">· 根据法律法规、法院命令或其他法律程序的要求</text>
        <text class="section-list">· 为保护「知味鉴评」或公众的合法权益</text>
        <text class="section-text">3.2 我们可能向第三方共享汇总后的非个人身份信息。</text>
      </view>

      <view class="section">
        <text class="section-title">四、信息安全</text>
        <text class="section-text">4.1 我们采用业界认可的安全技术和程序，建立完善的管理制度来保护您的信息，防止其遭到未经授权的访问、公开披露、使用、修改、损坏或丢失。</text>
        <text class="section-text">4.2 您的账号信息（密码）将使用加密算法进行存储，确保安全性。</text>
        <text class="section-text">4.3 尽管已经采取了上述合理有效措施，并已经遵守了相关法律规定要求的标准，但请您理解，由于技术的限制以及可能存在的各种恶意手段，在互联网行业，即便竭尽所能加强安全措施，也不可能始终保证信息百分之百的安全。</text>
      </view>

      <view class="section">
        <text class="section-title">五、您的权利</text>
        <text class="section-text">5.1 您有权访问、更正、删除您的个人信息，也可以撤回您已同意的授权。</text>
        <text class="section-text">5.2 您可以通过以下方式行使上述权利：在程序内联系客服，或发送邮件至我们的联系邮箱。</text>
        <text class="section-text">5.3 我们将在合理的时间内响应您的请求。</text>
      </view>

      <view class="section">
        <text class="section-title">六、未成年人保护</text>
        <text class="section-text">6.1 我们的服务主要面向成年人。如果没有父母或监护人的同意，未成年人不应创建自己的账户。</text>
        <text class="section-text">6.2 如您为未成年人的监护人，当您对您所监护的未成年人的个人信息有相关疑问或投诉时，请通过本政策提供的联系方式与我们联系。</text>
      </view>

      <view class="section">
        <text class="section-title">七、政策变更</text>
        <text class="section-text">7.1 我们可能会适时修订本政策的内容。当变更导致您在本政策项下权利的根本变化发生时，我们会通过在显著位置提示或向您发送通知等方式告知您。</text>
        <text class="section-text">7.2 如您在本政策修订后继续使用我们的服务，即表示您接受经修订的隐私政策。</text>
      </view>

      <view class="section">
        <text class="section-title">八、联系我们</text>
        <text class="section-text">8.1 如您对本隐私政策有任何疑问、意见或建议，请通过以下方式联系我们：</text>
        <text class="section-list">· 邮箱：privacy@example.com</text>
        <text class="section-list">· 在程序内"意见反馈"功能中提交</text>
        <text class="section-text">8.2 我们将在收到您的问题后尽快回复。</text>
      </view>

      <view class="bottom-btn" @click="goBack">
        <text class="bottom-btn-text">我已阅读并同意</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
export default {
  name: 'PrivacyPage',
  methods: {
    goBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style>
.page-container {
  min-height: 100vh;
  background: #f8fafc;
}

.page-header {
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  padding: 48rpx 40rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.page-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #fff;
  margin-bottom: 12rpx;
}

.page-update {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.page-content {
  padding: 40rpx;
  max-height: calc(100vh - 220rpx);
}

.section {
  margin-bottom: 36rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 16rpx;
  display: block;
}

.section-text {
  font-size: 26rpx;
  color: #64748b;
  line-height: 1.8;
  margin-bottom: 12rpx;
  display: block;
  text-indent: 2em;
}

.section-list {
  font-size: 26rpx;
  color: #64748b;
  line-height: 1.8;
  display: block;
  padding-left: 2em;
  margin-bottom: 8rpx;
}

.bottom-btn {
  margin: 48rpx 40rpx;
  height: 88rpx;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(99, 102, 241, 0.3);
}

.bottom-btn-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

.bottom-btn:active {
  transform: scale(0.98);
}
</style>

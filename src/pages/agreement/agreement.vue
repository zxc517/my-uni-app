<template>
  <view class="page-container">
    <view class="page-header">
      <text class="page-title">用户协议</text>
      <text class="page-update">更新日期：2026年6月28日</text>
    </view>
    <scroll-view class="page-content" scroll-y>
      <view class="section">
        <text class="section-title">一、总则</text>
        <text class="section-text">1.1 本协议是您与「知味鉴评」小程序（以下简称"本程序"）之间关于使用本程序服务等相关事宜所订立的契约。</text>
        <text class="section-text">1.2 本协议一经您确认，即构成对双方具有法律约束力的文件。请您务必仔细阅读并透彻理解本协议，尤其是免除或者限制责任的条款。</text>
      </view>

      <view class="section">
        <text class="section-title">二、服务内容</text>
        <text class="section-text">2.1 本程序为用户提供食堂菜品信息浏览、点赞、评价以及每日食谱查看等服务。</text>
        <text class="section-text">2.2 本程序有权在必要时修改服务内容，并无需事先通知用户。</text>
        <text class="section-text">2.3 本程序保留随时变更、中断或终止部分或全部服务的权利。</text>
      </view>

      <view class="section">
        <text class="section-title">三、用户账号</text>
        <text class="section-text">3.1 用户注册成功后，将获得一个账号及相应的密码，该账号和密码由用户负责保管。</text>
        <text class="section-text">3.2 用户应当对其账号进行的所有活动和事件负法律责任。</text>
        <text class="section-text">3.3 用户不得将会员账号、密码转让或出借给他人使用。</text>
      </view>

      <view class="section">
        <text class="section-title">四、用户行为规范</text>
        <text class="section-text">4.1 用户在使用本程序时，应当遵守中华人民共和国相关法律法规。</text>
        <text class="section-text">4.2 用户不得利用本程序制作、复制、发布、传播如下干扰本程序正常运营的内容。</text>
        <text class="section-text">4.3 用户不得进行任何侵害本程序合法权益的行为。</text>
      </view>

      <view class="section">
        <text class="section-title">五、知识产权</text>
        <text class="section-text">5.1 本程序及本程序所使用的软件、技术等一切的知识产权归开发者所有。</text>
        <text class="section-text">5.2 未经本程序书面同意，用户不得为任何营利性或非营利性的目的自行实施、利用、转让或许可其他方使用本程序所有的知识产权。</text>
      </view>

      <view class="section">
        <text class="section-title">六、免责声明</text>
        <text class="section-text">6.1 本程序仅提供食堂菜品信息查询服务，菜品信息由食堂提供，本程序不保证信息的准确性、完整性、及时性。</text>
        <text class="section-text">6.2 用户使用本程序所存在的风险将和本程序一起承担。</text>
      </view>

      <view class="section">
        <text class="section-title">七、协议修改</text>
        <text class="section-text">7.1 本程序有权随时修改本协议的任何条款，一旦本协议的内容发生变动，本程序将在程序上公布修改之后的协议。</text>
        <text class="section-text">7.2 如果您不同意本程序对本协议相关条款所做的修改，您有权停止使用本程序。</text>
      </view>

      <view class="section">
        <text class="section-title">八、法律适用</text>
        <text class="section-text">8.1 本协议的订立、执行和解释及争议的解决均应适用中华人民共和国法律。</text>
        <text class="section-text">8.2 如双方就本协议内容或其执行发生任何争议，双方应尽量友好协商解决；协商不成时，任何一方均可向开发者所在地人民法院提起诉讼。</text>
      </view>

      <view class="section">
        <text class="section-title">九、其他</text>
        <text class="section-text">9.1 本协议所有条款的标题仅为阅读方便，本身并无实际涵义，不能作为本协议涵义解释的依据。</text>
        <text class="section-text">9.2 本协议条款无论因何种原因部分无效或不可执行，其余条款仍有效，对双方具有约束力。</text>
      </view>

      <view class="bottom-btn" @click="goBack">
        <text class="bottom-btn-text">我已阅读并同意</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
export default {
  name: 'AgreementPage',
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

<template>
  <view class="add-menu-container">
    <view class="form-section">
      <view class="section-title">添加菜谱</view>
      
      <view class="form-item">
        <view class="form-label">菜名</view>
        <view class="input-wrapper">
          <input 
            v-model="formData.name" 
            class="input-field" 
            placeholder="请输入菜名" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="form-item">
        <view class="form-label">图片</view>
        <view class="image-upload">
          <view 
            class="upload-area" 
            :class="{ hasImage: formData.image }"
            @click="chooseImage"
          >
            <image v-if="formData.image" :src="formData.image" class="preview-image" mode="aspectFill" />
            <view v-else class="upload-icon">
              <text class="icon-text">📷</text>
              <text class="icon-desc">点击上传图片</text>
            </view>
          </view>
        </view>
      </view>
      
      <view class="form-item">
        <view class="form-label">种类</view>
        <view class="category-select">
          <view 
            v-for="category in categories" 
            :key="category.id"
            class="category-item"
            :class="{ active: formData.categoryId === category.id }"
            @click="formData.categoryId = category.id"
          >
            <text>{{ category.name }}</text>
          </view>
        </view>
      </view>
    </view>
    
    <view class="form-actions">
      <view class="action-btn cancel-btn" @click="goBack">
        <text>取消</text>
      </view>
      <view 
        class="action-btn submit-btn" 
        :class="{ disabled: !isFormValid }"
        @click="submitForm"
      >
        <text>保存</text>
      </view>
    </view>
  </view>
</template>

<script>
import { call, clearCache } from '@/utils/cloud'
import { CATEGORIES, getCategoryName } from '@/utils/categories.js'
export default {
  name: 'AddMenuPage',
  data() {
    return {
      formData: {
        name: '',
        image: '',
        imageFileID: '',
        categoryId: 1
      },
      categories: CATEGORIES,
      uploading: false
    }
  },
  computed: {
    isFormValid() {
      return this.formData.name.trim() && this.formData.categoryId && this.formData.image
    }
  },
  methods: {
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempPath = res.tempFilePaths[0]
          this.formData.image = tempPath
          this.formData.imageFileID = ''
        },
        fail: () => {
          uni.showToast({ title: '请选择图片', icon: 'none' })
        }
      })
    },
    async uploadImage(filePath) {
      return new Promise((resolve, reject) => {
        uni.showLoading({ title: '上传图片...' })
        console.log('开始上传图片, filePath:', filePath)
        console.log('uniCloud 对象:', uniCloud)
        
        uniCloud.uploadFile({
          filePath: filePath,
          cloudPath: `menu/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          success: (uploadRes) => {
            console.log('上传成功, uploadRes:', uploadRes)
            const fileID = uploadRes.fileID || (uploadRes.result && uploadRes.result.fileID)
            uni.hideLoading()
            if (fileID) {
              resolve(fileID)
            } else {
              reject(new Error('上传失败：未获取到fileID'))
            }
          },
          fail: (error) => {
            console.log('上传失败, error:', error)
            uni.hideLoading()
            let msg = '图片上传失败'
            if (error && (error.errMsg || error.message)) {
              const e = error.errMsg || error.message
              console.log('错误详情:', e)
              if (e.indexOf('spaceId') > -1 || e.indexOf('云空间') > -1) {
                msg = '云空间未连接'
              } else if (e.indexOf('network') > -1 || e.indexOf('超时') > -1) {
                msg = '网络异常'
              } else if (e.indexOf('domain') > -1 || e.indexOf('域名') > -1) {
                msg = '域名白名单未配置'
              }
            }
            reject(new Error(msg))
          }
        })
      })
    },
    goBack() {
      uni.navigateBack()
    },
    async submitForm() {
      if (!this.isFormValid) {
        uni.showToast({
          title: '请填写完整信息',
          icon: 'none'
        })
        return
      }

      const payload = {
        name: this.formData.name.trim(),
        category: getCategoryName(this.formData.categoryId)
      }

      try {
        if (!this.formData.imageFileID && this.formData.image) {
          const fileID = await this.uploadImage(this.formData.image)
          payload.image = fileID
        } else if (this.formData.imageFileID) {
          payload.image = this.formData.imageFileID
        }

        await call('addMenu', payload, { loading: true, loadingTitle: '保存中...' })
        clearCache('getMenu')
        uni.showToast({ title: '添加成功', icon: 'success' })
        setTimeout(() => { uni.navigateBack() }, 1200)
      } catch (e) {
        if (e.code === 403) {
          uni.showModal({ title: '内容违规', content: e.message, showCancel: false })
        } else {
          uni.showToast({ title: e.message || '保存失败', icon: 'none' })
        }
      }
    }
  }
}
</script>

<style lang="scss">
.add-menu-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  padding-bottom: 180rpx;
}

.form-section {
  background: #fff;
  margin: 30rpx;
  border-radius: 20rpx;
  padding: 30rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  margin-bottom: 40rpx;
}

.form-item {
  margin-bottom: 36rpx;
  
  &:last-child {
    margin-bottom: 0;
  }
}

.form-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 16rpx;
}

.input-wrapper {
  background: #f8f8f8;
  border-radius: 12rpx;
  padding: 0 24rpx;
  height: 88rpx;
  display: flex;
  align-items: center;
  
  &:active {
    background: #f0f0f0;
  }
}

.input-field {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.placeholder {
  color: #ccc;
}

.image-upload {
  margin-top: 16rpx;
}

.upload-area {
  width: 100%;
  height: 300rpx;
  background: #f8f8f8;
  border-radius: 16rpx;
  border: 2rpx dashed #ddd;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  
  &.hasImage {
    border: none;
  }
}

.preview-image {
  width: 100%;
  height: 100%;
  border-radius: 16rpx;
}

.upload-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.icon-text {
  font-size: 60rpx;
  margin-bottom: 12rpx;
}

.icon-desc {
  font-size: 26rpx;
  color: #999;
}

.category-select {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-top: 16rpx;
}

.category-item {
  padding: 16rpx 32rpx;
  background: #f8f8f8;
  border-radius: 32rpx;
  font-size: 26rpx;
  color: #666;
  
  &.active {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
  }
}

.form-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 20rpx;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.action-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  text {
    font-size: 30rpx;
    font-weight: bold;
  }
  
  &.disabled {
    opacity: 0.5;
  }
}

.cancel-btn {
  background: #f5f5f5;
  
  text {
    color: #666;
  }
}

.submit-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  
  text {
    color: #fff;
  }
}
</style>
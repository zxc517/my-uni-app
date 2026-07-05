<template>
  <view class="edit-menu-container">
    <view class="form-section">
      <view class="section-title">修改菜谱</view>
      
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
        <text>保存修改</text>
      </view>
    </view>
  </view>
</template>

<script>
import { call, clearCache } from '@/utils/cloud'
import { CATEGORIES, CATEGORY_NAME_TO_ID, getCategoryName } from '@/utils/categories.js'
export default {
  name: 'EditMenuPage',
  data() {
    return {
      formData: {
        id: '',
        name: '',
        image: '',
        imageFileID: '',
        hasCloudImage: false,
        categoryId: 1
      },
      categories: CATEGORIES,
      uploading: false
    }
  },
  computed: {
    isFormValid() {
      return this.formData.name.trim() && this.formData.categoryId
    }
  },
  onLoad(options) {
    const stored = uni.getStorageSync('editMenuInfo')
    const idFromOptions = options && options.id ? decodeURIComponent(options.id) : null
    const id = idFromOptions || (stored && (stored.id || stored._id))

    const fill = (item) => {
      this.formData.id = id || item.id || item._id || ''
      this.formData.name = item.name || ''
      this.formData.image = item.image || ''
      if (item.image && item.image.startsWith && item.image.startsWith('cloud://')) {
        this.formData.imageFileID = item.image
        this.formData.hasCloudImage = true
      } else if (item.image && item.image.startsWith && (item.image.startsWith('http://') || item.image.startsWith('https://'))) {
        this.formData.hasCloudImage = true
      }
      const cat = item.category || item.categoryName
      if (cat) {
        this.formData.categoryId = CATEGORY_NAME_TO_ID[cat] !== undefined ? CATEGORY_NAME_TO_ID[cat] : 1
      }
    }

    if (stored && (stored.name || stored.category)) {
      fill(stored)
    } else if (id) {
      this.loadMenuInfo(id)
    }
  },
  methods: {
    async loadMenuInfo(id) {
      try {
        const data = await call('getMenu', { id }, { loading: true, loadingTitle: '加载中...' })
        if (data && (data.id || data.name)) {
          this.formData.id = data.id || id
          this.formData.name = data.name || ''
          this.formData.image = data.image || ''
          if (data.image && data.image.startsWith && data.image.startsWith('cloud://')) {
            this.formData.imageFileID = data.image
            this.formData.hasCloudImage = true
          } else if (data.image && data.image.startsWith && (data.image.startsWith('http://') || data.image.startsWith('https://'))) {
            this.formData.hasCloudImage = true
          }
          if (data.category) {
            this.formData.categoryId = CATEGORY_NAME_TO_ID[data.category] !== undefined ? CATEGORY_NAME_TO_ID[data.category] : 1
          } else if (data.categoryId !== undefined) {
            this.formData.categoryId = data.categoryId
          }
        } else {
          uni.showToast({ title: '菜品不存在', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempPath = res.tempFilePaths[0]
          this.formData.image = tempPath
          this.formData.imageFileID = ''
          this.formData.hasCloudImage = false
        },
        fail: () => {
          uni.showToast({ title: '请选择图片', icon: 'none' })
        }
      })
    },
    async uploadImage(filePath) {
      return new Promise((resolve, reject) => {
        uni.showLoading({ title: '上传图片...' })
        uniCloud.uploadFile({
          filePath: filePath,
          cloudPath: `menu/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          success: (uploadRes) => {
            const fileID = uploadRes.fileID || (uploadRes.result && uploadRes.result.fileID)
            uni.hideLoading()
            if (fileID) {
              resolve(fileID)
            } else {
              reject(new Error('上传失败'))
            }
          },
          fail: (error) => {
            uni.hideLoading()
            let msg = '图片上传失败'
            if (error && (error.errMsg || error.message)) {
              const e = error.errMsg || error.message
              if (e.indexOf('spaceId') > -1 || e.indexOf('云空间') > -1) {
                msg = '云空间未连接'
              } else if (e.indexOf('network') > -1) {
                msg = '网络异常'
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
        uni.showToast({ title: '请填写完整信息', icon: 'none' })
        return
      }

      const updatePayload = {
        id: this.formData.id,
        name: this.formData.name.trim(),
        category: getCategoryName(this.formData.categoryId)
      }

      try {
        if (this.formData.imageFileID) {
          updatePayload.image = this.formData.imageFileID
        } else if (this.formData.hasCloudImage) {
          // 已有云端图片且未更换，不需要上传
        } else if (this.formData.image) {
          // 新选择的本地图片，需要上传
          const fileID = await this.uploadImage(this.formData.image)
          updatePayload.image = fileID
        }

        await call('updateMenu', updatePayload, { loading: true, loadingTitle: '保存中...' })
        clearCache('getMenu')
        uni.showToast({ title: '修改成功', icon: 'success' })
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
.edit-menu-container {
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
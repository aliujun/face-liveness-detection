<template>
    <view class="example-container">
        <view class="header">
            <text class="title">人脸活体检测示例</text>
            <text class="desc">演示如何使用人脸活体检测组件</text>
        </view>

        <!-- 配置区域 -->
        <view class="config-section">
            <view class="section-title">🔧 检测配置</view>

            <view class="config-item">
                <text class="config-label">检测动作：</text>
                <view class="checkbox-group">
                    <label class="checkbox-item" v-for="action in allActions" :key="action.value">
                        <checkbox
                            :value="action.value"
                            :checked="selectedActions.includes(action.value)"
                            @click="toggleAction(action.value)"
                        />
                        <text>{{ action.label }}</text>
                    </label>
                </view>
            </view>

            <view class="config-item">
                <text class="config-label">动作顺序：</text>
                <radio-group @change="onActionOrderChange">
                    <label class="radio-item">
                        <radio value="random" :checked="config.actionOrder === 'random'" />
                        <text>随机</text>
                    </label>
                    <label class="radio-item">
                        <radio value="fixed" :checked="config.actionOrder === 'fixed'" />
                        <text>固定</text>
                    </label>
                </radio-group>
            </view>

            <view class="config-item">
                <text class="config-label">语音提示：</text>
                <switch :checked="config.enableVoice" @change="onVoiceChange" />
            </view>

            <view class="config-item">
                <text class="config-label">检测区域大小：</text>
                <slider
                    :value="config.circleRatio * 100"
                    @change="onCircleRatioChange"
                    min="40"
                    max="80"
                    show-value
                />
            </view>

            <view class="config-item">
                <text class="config-label">调试模式：</text>
                <switch :checked="config.debug" @change="onDebugChange" />
            </view>
        </view>

        <!-- 按钮区域 -->
        <view class="button-section">
            <button type="primary" class="demo-btn" @click="startDetection">🚀 开始人脸检测</button>
            <button type="default" class="demo-btn" @click="startWithPermissionCheck">
                ✅ 先检查权限再检测
            </button>
        </view>

        <!-- 结果区域 -->
        <view class="result-section" v-if="detectionResult">
            <view class="section-title">📊 检测结果</view>
            <view class="result-item">
                <text class="result-label">检测时间：</text>
                <text>{{ formatTime(detectionResult.timestamp) }}</text>
            </view>
            <view class="result-item">
                <text class="result-label">检测动作：</text>
                <text>{{ detectionResult.config.actions.join(', ') }}</text>
            </view>
            <view class="result-item">
                <text class="result-label">照片大小：</text>
                <text>{{ formatImageSize(detectionResult.image) }}</text>
            </view>
            <view class="result-image" v-if="detectionResult.image">
                <image :src="detectionResult.image" mode="aspectFit" />
            </view>
            <button type="default" size="mini" @click="clearResult">清除结果</button>
        </view>

        <!-- 说明区域 -->
        <view class="tips-section">
            <view class="section-title">💡 使用说明</view>
            <view class="tip-item">1. 选择需要检测的动作（至少选择一个）</view>
            <view class="tip-item">2. 配置动作顺序和语音提示</view>
            <view class="tip-item">3. 点击"开始人脸检测"进行检测</view>
            <view class="tip-item">4. H5 环境使用原生功能，小程序/App 使用 web-view</view>
            <view class="tip-item">5. 检测完成后会返回 Base64 格式的人脸照片</view>
        </view>
    </view>
</template>

<script>
export default {
    data() {
        return {
            config: {
                actionOrder: 'random',
                enableVoice: true,
                circleRatio: 0.6,
                debug: false
            },
            allActions: [
                { label: '眨眼', value: 'blink' },
                { label: '张嘴', value: 'openMouth' },
                { label: '左转头', value: 'turnLeft' },
                { label: '右转头', value: 'turnRight' },
                { label: '点头', value: 'nod' }
            ],
            selectedActions: ['blink', 'openMouth', 'turnLeft', 'turnRight', 'nod'],
            detectionResult: null
        };
    },

    onLoad() {
        // 尝试从本地存储恢复结果
        try {
            const result = uni.getStorageSync('face_detection_result');
            if (result) {
                this.detectionResult = result;
            }
        } catch (e) {
            console.error('恢复结果失败:', e);
        }
    },

    methods: {
        /**
         * 切换动作选择
         */
        toggleAction(action) {
            const index = this.selectedActions.indexOf(action);
            if (index > -1) {
                // 至少保留一个动作
                if (this.selectedActions.length > 1) {
                    this.selectedActions.splice(index, 1);
                } else {
                    uni.showToast({
                        title: '至少选择一个动作',
                        icon: 'none'
                    });
                }
            } else {
                this.selectedActions.push(action);
            }
        },

        /**
         * 动作顺序变化
         */
        onActionOrderChange(e) {
            this.config.actionOrder = e.detail.value;
        },

        /**
         * 语音开关变化
         */
        onVoiceChange(e) {
            this.config.enableVoice = e.detail.value;
        },

        /**
         * 检测区域大小变化
         */
        onCircleRatioChange(e) {
            this.config.circleRatio = e.detail.value / 100;
        },

        /**
         * 调试模式变化
         */
        onDebugChange(e) {
            this.config.debug = e.detail.value;
        },

        /**
         * 开始检测（直接跳转）
         */
        startDetection() {
            if (this.selectedActions.length === 0) {
                uni.showToast({
                    title: '请至少选择一个检测动作',
                    icon: 'none'
                });
                return;
            }

            const params = {
                actions: JSON.stringify(this.selectedActions),
                actionOrder: this.config.actionOrder,
                enableVoice: this.config.enableVoice,
                circleRatio: this.config.circleRatio,
                debug: this.config.debug
            };

            const query = Object.keys(params)
                .map(key => `${key}=${encodeURIComponent(params[key])}`)
                .join('&');

            uni.navigateTo({
                url: `/uni_modules/face-liveness-detection/pages/detector/detector?${query}`,
                fail: err => {
                    console.error('跳转失败:', err);
                    uni.showToast({
                        title: '跳转失败，请检查路径配置',
                        icon: 'none'
                    });
                }
            });
        },

        /**
         * 先检查权限再检测
         */
        startWithPermissionCheck() {
            if (this.selectedActions.length === 0) {
                uni.showToast({
                    title: '请至少选择一个检测动作',
                    icon: 'none'
                });
                return;
            }

            const params = {
                actions: JSON.stringify(this.selectedActions),
                actionOrder: this.config.actionOrder,
                enableVoice: this.config.enableVoice,
                circleRatio: this.config.circleRatio,
                debug: this.config.debug
            };

            const query = Object.keys(params)
                .map(key => `${key}=${encodeURIComponent(params[key])}`)
                .join('&');

            uni.navigateTo({
                url: `/uni_modules/face-liveness-detection/pages/permission/permission?${query}`,
                fail: err => {
                    console.error('跳转失败:', err);
                    uni.showToast({
                        title: '跳转失败，请检查路径配置',
                        icon: 'none'
                    });
                }
            });
        },

        /**
         * 接收检测完成回调（由检测页面调用）
         */
        onFaceDetectionComplete(result) {
            console.log('检测完成回调:', result);
            this.detectionResult = result;

            uni.showToast({
                title: '检测完成！',
                icon: 'success'
            });
        },

        /**
         * 清除结果
         */
        clearResult() {
            this.detectionResult = null;
            try {
                uni.removeStorageSync('face_detection_result');
            } catch (e) {
                console.error('清除结果失败:', e);
            }
        },

        /**
         * 格式化时间
         */
        formatTime(timestamp) {
            if (!timestamp) return '';
            const date = new Date(timestamp);
            return date.toLocaleString('zh-CN');
        },

        /**
         * 格式化图片大小
         */
        formatImageSize(base64) {
            if (!base64) return '';
            const size = base64.length * 0.75; // Base64 约为原始大小的 4/3
            if (size < 1024) {
                return size.toFixed(2) + ' B';
            } else if (size < 1024 * 1024) {
                return (size / 1024).toFixed(2) + ' KB';
            } else {
                return (size / 1024 / 1024).toFixed(2) + ' MB';
            }
        }
    }
};
</script>

<style scoped>
.example-container {
    padding: 20rpx;
    background: #f5f5f5;
    min-height: 100vh;
}

.header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 40rpx 30rpx;
    border-radius: 20rpx;
    margin-bottom: 20rpx;
    text-align: center;
}

.title {
    font-size: 36rpx;
    font-weight: bold;
    color: white;
    display: block;
    margin-bottom: 10rpx;
}

.desc {
    font-size: 24rpx;
    color: rgba(255, 255, 255, 0.9);
    display: block;
}

.config-section,
.button-section,
.result-section,
.tips-section {
    background: white;
    border-radius: 20rpx;
    padding: 30rpx;
    margin-bottom: 20rpx;
}

.section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
}

.config-item {
    margin-bottom: 30rpx;
}

.config-label {
    font-size: 28rpx;
    color: #666;
    display: block;
    margin-bottom: 15rpx;
}

.checkbox-group,
.radio-group {
    display: flex;
    flex-wrap: wrap;
    gap: 20rpx;
}

.checkbox-item,
.radio-item {
    display: flex;
    align-items: center;
    gap: 10rpx;
    font-size: 26rpx;
    color: #333;
}

.demo-btn {
    margin-bottom: 20rpx;
    border-radius: 50rpx;
}

.result-item {
    display: flex;
    align-items: center;
    margin-bottom: 15rpx;
    font-size: 26rpx;
}

.result-label {
    color: #666;
    min-width: 150rpx;
}

.result-image {
    margin: 20rpx 0;
    border-radius: 10rpx;
    overflow: hidden;
}

.result-image image {
    width: 100%;
    height: 400rpx;
}

.tip-item {
    font-size: 26rpx;
    color: #666;
    line-height: 2;
    margin-bottom: 10rpx;
}
</style>

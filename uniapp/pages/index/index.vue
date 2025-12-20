<template>
    <view class="container">
        <view class="intro">
            <text class="title">🔐 人脸活体检测组件</text>
            <text class="desc">基于 MediaPipe 的跨平台人脸活体检测方案</text>
        </view>
        <button type="primary" @click="goExample">🚀 查看示例</button>
    </view>
</template>

<script>
export default {
    methods: {
        goExample() {
            uni.navigateTo({
                url: '/pages/index/example'
            });
        }
    }
};
</script>

<style scoped>
.container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 40rpx;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.intro {
    text-align: center;
    margin-bottom: 60rpx;
}

.title {
    font-size: 48rpx;
    font-weight: bold;
    color: white;
    display: block;
    margin-bottom: 20rpx;
}

.desc {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.9);
    display: block;
}

button {
    width: 400rpx;
    border-radius: 50rpx;
}
</style>

<template>
    <view class="detector-container">
        <!-- H5 环境可以选择直接使用组件或 web-view -->
        <!-- #ifdef H5 -->
        <view v-if="useNative" class="native-wrapper">
            <!-- TODO: 这里可以集成 face-liveness-detector 组件 -->
            <text>H5 原生组件模式（待实现）</text>
        </view>
        <web-view
            v-else
            :src="webviewUrl"
            @message="onWebViewMessage"
            @error="onWebViewError"
        ></web-view>
        <!-- #endif -->

        <!-- 小程序/App 环境使用 web-view -->
        <!-- #ifndef H5 -->
        <web-view :src="webviewUrl" @message="onWebViewMessage" @error="onWebViewError"></web-view>
        <!-- #endif -->
    </view>
</template>

<script>
export default {
    name: 'FaceLivenessDetectorPage',
    data() {
        return {
            webviewUrl: '',
            useNative: false, // H5 是否使用原生组件
            config: {
                actions: ['blink', 'openMouth', 'turnLeft', 'turnRight', 'nod'],
                actionOrder: 'random',
                enableVoice: true,
                circleRatio: 0.6,
                debug: false
            }
        };
    },

    onLoad(options) {
        console.log('[DetectorPage] onLoad options:', options);

        // 解析传入的配置
        if (options.actions) {
            try {
                this.config.actions = JSON.parse(decodeURIComponent(options.actions));
            } catch (e) {
                console.error('[DetectorPage] 解析 actions 失败:', e);
            }
        }
        if (options.actionOrder) {
            this.config.actionOrder = options.actionOrder;
        }
        if (options.enableVoice !== undefined) {
            this.config.enableVoice =
                options.enableVoice === 'true' || options.enableVoice === true;
        }
        if (options.circleRatio) {
            this.config.circleRatio = parseFloat(options.circleRatio);
        }
        if (options.debug !== undefined) {
            this.config.debug = options.debug === 'true' || options.debug === true;
        }
        if (options.useNative !== undefined) {
            this.useNative = options.useNative === 'true' || options.useNative === true;
        }

        // 构建 web-view URL
        this.buildWebViewUrl();
    },

    onReady() {
        // #ifdef APP-PLUS
        // App 环境监听 web-view 消息
        this.setupAppWebViewListener();
        // #endif
    },

    methods: {
        /**
         * 构建 web-view URL
         */
        buildWebViewUrl() {
            const baseUrl = this.getHybridBaseUrl();

            // 手动拼接参数，兼容不支持 URLSearchParams 的环境
            const params = [
                `actions=${encodeURIComponent(JSON.stringify(this.config.actions))}`,
                `actionOrder=${encodeURIComponent(this.config.actionOrder)}`,
                `enableVoice=${encodeURIComponent(this.config.enableVoice.toString())}`,
                `circleRatio=${encodeURIComponent(this.config.circleRatio.toString())}`,
                `debug=${encodeURIComponent(this.config.debug.toString())}`
            ].join('&');

            this.webviewUrl = `${baseUrl}/detector.html?${params}`;
            console.log('[DetectorPage] webviewUrl:', this.webviewUrl);
        },

        /**
         * 获取 hybrid 页面基础 URL
         */
        getHybridBaseUrl() {
            // #ifdef H5
            // H5 使用本地 uni_modules 路径
            return '/uni_modules/face-liveness-detection';
            // #endif

            // #ifdef MP-WEIXIN || MP-ALIPAY || APP-PLUS
            // App 和小程序使用线上 CDN
            return 'https://unpkg.com/face-liveness-detection@latest';
            // #endif

            return '';
        },

        /**
         * 处理 web-view 消息（小程序）
         */
        onWebViewMessage(e) {
            console.log('[DetectorPage] onWebViewMessage:', e);

            // 小程序 web-view 的消息在 detail.data 数组中
            const messages = e.detail.data || [];

            messages.forEach(msg => {
                this.handleMessage(msg.data || msg);
            });
        },

        /**
         * 处理 web-view 错误
         */
        onWebViewError(e) {
            console.error('[DetectorPage] web-view 加载失败:', e);

            uni.showModal({
                title: '加载失败',
                content: '检测页面加载失败，请检查网络连接或联系客服',
                showCancel: false,
                complete: () => {
                    uni.navigateBack();
                }
            });
        },

        /**
         * App Plus 环境设置监听器
         */
        setupAppWebViewListener() {
            // #ifdef APP-PLUS
            if (typeof window !== 'undefined') {
                window.onWebViewMessage = data => {
                    console.log('[DetectorPage] App 收到 web-view 消息:', data);
                    this.handleMessage(data);
                };
            } else {
                console.warn('[DetectorPage] window 对象未定义，跳过监听器设置');
            }
            // #endif
        },

        /**
         * 统一处理消息
         */
        handleMessage(data) {
            if (!data || !data.type) return;

            console.log('[DetectorPage] 处理消息:', data.type, data.payload);

            switch (data.type) {
                case 'detection-start':
                    this.onDetectionStart(data.payload);
                    break;

                case 'detection-complete':
                    this.onDetectionComplete(data.payload);
                    break;

                case 'action-complete':
                    this.onActionComplete(data.payload);
                    break;

                case 'detection-error':
                    this.onDetectionError(data.payload);
                    break;

                case 'showToast':
                    uni.showToast({
                        title: data.payload.title,
                        icon: data.payload.icon || 'none'
                    });
                    break;
            }
        },

        /**
         * 检测开始
         */
        onDetectionStart(payload) {
            console.log('[DetectorPage] 检测开始:', payload);
            // 可以在这里添加自定义逻辑
        },

        /**
         * 检测完成
         */
        onDetectionComplete(payload) {
            console.log('[DetectorPage] 检测完成，Base64 长度:', payload.image?.length);

            // 保存结果到全局或本地存储
            const result = {
                image: payload.image,
                timestamp: payload.timestamp,
                config: this.config
            };

            // 方式1: 保存到本地存储
            try {
                uni.setStorageSync('face_detection_result', result);
            } catch (e) {
                console.error('[DetectorPage] 保存结果失败:', e);
            }

            // 方式2: 通过页面栈传递给上一页
            const pages = getCurrentPages();
            if (pages.length >= 2) {
                const prevPage = pages[pages.length - 2];
                // Vue2
                if (prevPage.$vm) {
                    prevPage.$vm.onFaceDetectionComplete &&
                        prevPage.$vm.onFaceDetectionComplete(result);
                }
                // Vue3
                else if (prevPage.$) {
                    prevPage.$.exposed?.onFaceDetectionComplete &&
                        prevPage.$.exposed.onFaceDetectionComplete(result);
                }
            }

            // 延迟返回，让用户看到结果
            setTimeout(() => {
                uni.navigateBack({
                    delta: 1,
                    success: () => {
                        console.log('[DetectorPage] 返回成功');
                    }
                });
            }, 1500);
        },

        /**
         * 单个动作完成
         */
        onActionComplete(payload) {
            console.log('[DetectorPage] 动作完成:', payload);
            // 可以在这里更新进度条或显示提示
        },

        /**
         * 检测错误
         */
        onDetectionError(payload) {
            console.error('[DetectorPage] 检测错误:', payload);

            uni.showModal({
                title: '检测失败',
                content: payload.message || '检测过程中发生错误，请重试',
                showCancel: true,
                confirmText: '重试',
                cancelText: '返回',
                success: res => {
                    if (res.confirm) {
                        // 重新加载
                        this.buildWebViewUrl();
                    } else {
                        uni.navigateBack();
                    }
                }
            });
        }
    },

    onUnload() {
        // 清理全局函数
        // #ifdef APP-PLUS
        if (typeof window !== 'undefined' && window.onWebViewMessage) {
            delete window.onWebViewMessage;
        }
        // #endif
    }
};
</script>

<style scoped>
.detector-container {
    width: 100%;
    height: 100vh;
    background: #f5f5f5;
}

.native-wrapper {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
}

/* web-view 占满整个页面 */
web-view {
    width: 100%;
    height: 100%;
}
</style>

<template>
    <view class="permission-container">
        <!-- H5 环境 -->
        <!-- #ifdef H5 -->
        <web-view :src="webviewUrl" @message="onWebViewMessage" @error="onWebViewError"></web-view>
        <!-- #endif -->

        <!-- 小程序/App 环境使用 web-view -->
        <!-- #ifndef H5 -->
        <web-view :src="webviewUrl" @message="onWebViewMessage" @error="onWebViewError"></web-view>
        <!-- #endif -->
    </view>
</template>

<script>
export default {
    name: 'FacePermissionCheckPage',
    data() {
        return {
            webviewUrl: '',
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
        console.log('[PermissionPage] onLoad options:', options);

        // 解析传入的配置
        if (options.actions) {
            try {
                this.config.actions = JSON.parse(decodeURIComponent(options.actions));
            } catch (e) {
                console.error('[PermissionPage] 解析 actions 失败:', e);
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

        // #ifdef APP-PLUS
        // App 环境先主动请求摄像头权限
        this.requestCameraPermission();
        // #endif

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
         * 请求摄像头权限（仅在 APP-PLUS 环境下）
         */
        requestCameraPermission() {
            // #ifdef APP-PLUS
            // #ifdef APP-ANDROID
            // Android 直接请求权限，不等待结果
            console.log('[PermissionPage] Android 环境，主动请求摄像头权限');
            plus.android.requestPermissions(['android.permission.CAMERA']);
            // #endif

            // #ifdef APP-IOS
            // iOS 会在调用 getUserMedia 时自动弹权
            console.log('[PermissionPage] iOS 环境，等待 getUserMedia 请求权限');
            // #endif
            // #endif
        },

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
                `returnUrl=${encodeURIComponent('./detector.html')}`
            ].join('&');

            this.webviewUrl = `${baseUrl}/permission.html?${params}`;
            console.log('[PermissionPage] webviewUrl:', this.webviewUrl);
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
            console.log('[PermissionPage] onWebViewMessage:', e);

            const messages = e.detail.data || [];

            messages.forEach(msg => {
                this.handleMessage(msg.data || msg);
            });
        },

        /**
         * 处理 web-view 错误
         */
        onWebViewError(e) {
            console.error('[PermissionPage] web-view 加载失败:', e);

            uni.showModal({
                title: '加载失败',
                content: '权限检查页面加载失败，请检查网络连接',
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
                    console.log('[PermissionPage] App 收到 web-view 消息:', data);
                    this.handleMessage(data);
                };
            } else {
                // 在 App 环境下，window 对象可能还未准备好
                console.warn('[PermissionPage] window 对象未定义，跳过监听器设置');
            }
            // #endif
        },

        /**
         * 统一处理消息
         */
        handleMessage(data) {
            if (!data || !data.type) return;

            console.log('[PermissionPage] 处理消息:', data.type, data.payload);

            switch (data.type) {
                case 'permission-granted':
                    // 权限检查通过，跳转到检测页面
                    this.navigateToDetector();
                    break;

                case 'permission-denied':
                    // 权限被拒绝
                    this.onPermissionDenied(data.payload);
                    break;

                case 'check-failed':
                    // 环境检查失败
                    this.onCheckFailed(data.payload);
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
         * 跳转到检测页面
         */
        navigateToDetector() {
            console.log('[PermissionPage] 权限检查通过，跳转到检测页面');

            // 构建跳转参数
            const params = {
                actions: JSON.stringify(this.config.actions),
                actionOrder: this.config.actionOrder,
                enableVoice: this.config.enableVoice,
                circleRatio: this.config.circleRatio,
                debug: this.config.debug
            };

            const query = Object.keys(params)
                .map(key => `${key}=${encodeURIComponent(params[key])}`)
                .join('&');

            uni.redirectTo({
                url: `/uni_modules/face-liveness-detection/pages/detector/detector?${query}`,
                fail: err => {
                    console.error('[PermissionPage] 跳转失败:', err);
                    uni.showToast({
                        title: '跳转失败',
                        icon: 'none'
                    });
                }
            });
        },

        /**
         * 权限被拒绝
         */
        onPermissionDenied(payload) {
            console.error('[PermissionPage] 权限被拒绝:', payload);

            uni.showModal({
                title: '权限不足',
                content: payload.message || '摄像头权限被拒绝，请在设置中允许访问摄像头',
                showCancel: true,
                confirmText: '去设置',
                cancelText: '返回',
                success: res => {
                    if (res.confirm) {
                        // 引导用户去设置（不同平台处理方式不同）
                        this.openSettings();
                    } else {
                        uni.navigateBack();
                    }
                }
            });
        },

        /**
         * 环境检查失败
         */
        onCheckFailed(payload) {
            console.error('[PermissionPage] 环境检查失败:', payload);

            uni.showModal({
                title: '环境不支持',
                content: payload.message || '当前环境不支持人脸检测功能',
                showCancel: false,
                complete: () => {
                    uni.navigateBack();
                }
            });
        },

        /**
         * 打开系统设置
         */
        openSettings() {
            // #ifdef APP-PLUS
            if (plus.os.name === 'Android') {
                const main = plus.android.runtimeMainActivity();
                const Intent = plus.android.importClass('android.content.Intent');
                const Settings = plus.android.importClass('android.provider.Settings');
                const intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                const Uri = plus.android.importClass('android.net.Uri');
                intent.setData(Uri.parse('package:' + main.getPackageName()));
                main.startActivity(intent);
            } else if (plus.os.name === 'iOS') {
                const UIApplication = plus.ios.importClass('UIApplication');
                const NSURL = plus.ios.importClass('NSURL');
                const settingURL = NSURL.URLWithString('app-settings:');
                const application = UIApplication.sharedApplication();
                application.openURL(settingURL);
            }
            // #endif

            // #ifdef MP-WEIXIN
            wx.openSetting();
            // #endif

            // #ifdef MP-ALIPAY
            my.openSetting();
            // #endif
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
.permission-container {
    width: 100%;
    height: 100vh;
    background: #f5f5f5;
}

web-view {
    width: 100%;
    height: 100%;
}
</style>

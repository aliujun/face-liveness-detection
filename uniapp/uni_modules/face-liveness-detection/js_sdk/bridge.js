/**
 * uni-app web-view 通信桥接
 * 支持 H5、小程序、App 多端通信
 */

export class UniWebViewBridge {
    constructor() {
        this.platform = this.detectPlatform();
        this.messageHandlers = [];
    }

    /**
     * 检测当前平台
     * @returns {string} 'h5' | 'mp-weixin' | 'mp-alipay' | 'app-plus' | 'unknown'
     */
    detectPlatform() {
        // 微信小程序
        if (typeof wx !== 'undefined' && wx.miniProgram) {
            return 'mp-weixin';
        }

        // 支付宝小程序
        if (typeof my !== 'undefined' && my.miniProgram) {
            return 'mp-alipay';
        }

        // App
        if (typeof plus !== 'undefined') {
            return 'app-plus';
        }

        // H5
        if (typeof window !== 'undefined') {
            return 'h5';
        }

        return 'unknown';
    }

    /**
     * 检测是否在 web-view 中运行
     * @returns {boolean}
     */
    isInWebView() {
        return this.platform !== 'h5' && this.platform !== 'unknown';
    }

    /**
     * 发送消息到父页面（uni-app）
     * @param {string} type - 消息类型
     * @param {any} payload - 消息数据
     */
    postMessage(type, payload) {
        const data = { type, payload, timestamp: Date.now() };

        console.log('[Bridge] 发送消息:', data);

        switch (this.platform) {
            case 'mp-weixin':
                // 微信小程序 web-view 通信
                wx.miniProgram.postMessage({ data });
                // 注意：小程序需要在页面后退/销毁时才会触发 onMessage
                break;

            case 'mp-alipay':
                // 支付宝小程序
                my.postMessage(data);
                break;

            case 'app-plus':
                // App Plus 环境
                if (window.plus) {
                    const currentWebview = plus.webview.currentWebview();
                    const parentWebview = currentWebview.parent();
                    if (parentWebview) {
                        // 向父页面发送消息
                        parentWebview.evalJS(`
              if (typeof onWebViewMessage === 'function') {
                onWebViewMessage(${JSON.stringify(data)});
              }
            `);
                    }
                }
                break;

            case 'h5':
                // H5 环境，使用 postMessage
                if (window.parent !== window) {
                    window.parent.postMessage(data, '*');
                } else {
                    // 同源情况下直接触发自定义事件
                    window.dispatchEvent(new CustomEvent('bridgeMessage', { detail: data }));
                }
                break;

            default:
                console.warn('[Bridge] 未知平台，无法发送消息');
        }
    }

    /**
     * 监听来自父页面的消息
     * @param {Function} callback - 回调函数
     */
    onMessage(callback) {
        if (typeof callback !== 'function') {
            console.error('[Bridge] onMessage 需要传入回调函数');
            return;
        }

        this.messageHandlers.push(callback);

        // H5 环境监听 postMessage
        if (this.platform === 'h5') {
            const handler = event => {
                // 验证消息来源（可选）
                callback(event.data);
            };
            window.addEventListener('message', handler);

            // 同时监听自定义事件
            window.addEventListener('bridgeMessage', event => {
                callback(event.detail);
            });
        }

        // App Plus 环境需要在全局定义接收函数
        if (this.platform === 'app-plus') {
            window.onParentMessage = data => {
                callback(data);
            };
        }
    }

    /**
     * 导航到 uni-app 页面
     * @param {string} url - 页面路径
     * @param {object} options - 导航选项
     */
    navigateTo(url, options = {}) {
        const { delta = 1, type = 'navigateBack' } = options;

        switch (this.platform) {
            case 'mp-weixin':
                if (type === 'navigateBack') {
                    wx.miniProgram.navigateBack({ delta });
                } else {
                    wx.miniProgram.navigateTo({ url });
                }
                break;

            case 'mp-alipay':
                if (type === 'navigateBack') {
                    my.navigateBack({ delta });
                } else {
                    my.navigateTo({ url });
                }
                break;

            case 'app-plus':
                if (window.plus) {
                    plus.webview.currentWebview().close();
                }
                break;

            case 'h5':
                if (type === 'navigateBack') {
                    window.history.go(-delta);
                } else {
                    window.location.href = url;
                }
                break;
        }
    }

    /**
     * 关闭当前 web-view 并返回
     */
    close() {
        this.navigateTo('', { type: 'navigateBack', delta: 1 });
    }

    /**
     * 显示 Toast（兼容多端）
     * @param {string} title - 提示文字
     * @param {string} icon - 图标类型
     */
    showToast(title, icon = 'none') {
        const config = { title, icon, duration: 2000 };

        switch (this.platform) {
            case 'mp-weixin':
                wx.miniProgram.getEnv(res => {
                    if (res.miniprogram) {
                        // 需要通过 postMessage 通知父页面显示
                        this.postMessage('showToast', config);
                    }
                });
                break;

            case 'mp-alipay':
                this.postMessage('showToast', config);
                break;

            case 'app-plus':
                if (window.plus) {
                    plus.nativeUI.toast(title);
                }
                break;

            case 'h5':
                // H5 简单实现
                alert(title);
                break;
        }
    }
}

/**
 * 创建桥接实例（单例）
 */
let bridgeInstance = null;

export function createBridge() {
    if (!bridgeInstance) {
        bridgeInstance = new UniWebViewBridge();
    }
    return bridgeInstance;
}

/**
 * 获取桥接实例
 */
export function getBridge() {
    return bridgeInstance || createBridge();
}

export default {
    UniWebViewBridge,
    createBridge,
    getBridge
};

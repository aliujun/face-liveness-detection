# 人脸活体检测 uni-app 组件

基于 MediaPipe 的跨平台人脸活体检测组件，支持 H5/小程序/App 多端。

## ✨ 特性

-   🎯 **跨平台支持**：H5、微信小程序、支付宝小程序、App 全平台适配
-   🔐 **活体检测**：支持眨眼、张嘴、转头、点头等多种动作
-   🎨 **圆形引导区域**：可配置检测区域大小和样式
-   🔊 **语音提示**：可选的语音播报功能
-   ⚡ **高性能**：基于 MediaPipe Face Mesh，检测准确快速
-   🛡️ **防抖动**：内置画面稳定性检查，防止摄像头移动误触发
-   📦 **npm 依赖**：通过 npm 包引入，无需复制源码

## 📦 安装

### 1. 从 DCloud 插件市场导入（推荐）

在 HBuilderX 中，通过插件市场搜索 "人脸活体检测" 并导入。

### 2. 手动安装

```bash
# 在你的 uni-app 项目根目录下
npm install face-liveness-detection
```

然后将本组件复制到 `uni_modules` 目录。

## 🚀 快速开始

### 基础用法

```vue
<template>
    <button @click="startDetection">开始人脸检测</button>
</template>

<script>
export default {
    methods: {
        startDetection() {
            uni.navigateTo({
                url: '/uni_modules/face-liveness-detection/pages/detector/detector'
            });
        },

        // 接收检测结果（在当前页面）
        onFaceDetectionComplete(result) {
            console.log('检测完成，Base64 图片:', result.image);
            // 上传到服务器或进行其他处理
        }
    }
};
</script>
```

### 自定义配置

```javascript
startDetection() {
  const config = {
    actions: JSON.stringify(['blink', 'openMouth', 'turnLeft']), // 自定义检测动作
    actionOrder: 'random', // 'random' 或 'fixed'
    enableVoice: true, // 是否启用语音提示
    circleRatio: 0.6, // 检测区域大小 (0.4-0.8)
    debug: false // 调试模式
  };

  const query = Object.keys(config)
    .map(key => `${key}=${encodeURIComponent(config[key])}`)
    .join('&');

  uni.navigateTo({
    url: `/uni_modules/face-liveness-detection/pages/detector/detector?${query}`
  });
}
```

### 带权限检查

```javascript
startWithPermission() {
  uni.navigateTo({
    url: '/uni_modules/face-liveness-detection/pages/permission/permission?actions=["blink","openMouth"]'
  });
}
```

## 📖 API 说明

### 页面参数

#### detector 页面

| 参数        | 类型    | 默认值                                               | 说明                                         |
| ----------- | ------- | ---------------------------------------------------- | -------------------------------------------- |
| actions     | String  | `["blink","openMouth","turnLeft","turnRight","nod"]` | 检测动作数组（JSON 字符串）                  |
| actionOrder | String  | `random`                                             | 动作顺序：`random`（随机）或 `fixed`（固定） |
| enableVoice | Boolean | `true`                                               | 是否启用语音提示                             |
| circleRatio | Number  | `0.6`                                                | 检测区域大小（0.4-0.8）                      |
| debug       | Boolean | `false`                                              | 是否启用调试模式                             |

#### permission 页面

参数同 detector，会在检查通过后传递给检测页面。

### 检测动作

| 动作   | 标识        | 说明             |
| ------ | ----------- | ---------------- |
| 眨眼   | `blink`     | 检测用户眨眼动作 |
| 张嘴   | `openMouth` | 检测用户张嘴动作 |
| 左转头 | `turnLeft`  | 检测用户向左转头 |
| 右转头 | `turnRight` | 检测用户向右转头 |
| 点头   | `nod`       | 检测用户点头动作 |

### 检测结果

检测完成后，结果会通过以下方式返回：

1. **本地存储**：`uni.getStorageSync('face_detection_result')`
2. **页面回调**：上一页的 `onFaceDetectionComplete(result)` 方法

结果格式：

```javascript
{
  image: 'data:image/png;base64,...', // Base64 格式的人脸照片
  timestamp: 1234567890, // 检测时间戳
  config: { // 检测配置
    actions: ['blink', 'openMouth'],
    actionOrder: 'random',
    enableVoice: true
  }
}
```

## 🔧 平台适配

### H5

直接使用浏览器原生 API，完整功能支持。

### 小程序（微信/支付宝等）

通过 `<web-view>` 加载 H5 页面实现。

**注意事项：**

1. 需要在小程序后台配置业务域名
2. 将 `hybrid` 目录部署到你的服务器
3. 修改 `pages/detector/detector.vue` 中的域名：

```javascript
getHybridBaseUrl() {
  // #ifdef MP-WEIXIN
  return 'https://your-domain.com/uni_modules/face-liveness-detection';
  // #endif
}
```

### App

优先使用 web-view 加载本地 HTML 文件，性能较好。

## 🛠️ 高级配置

### 自定义语音提示

修改 npm 包的配置：

```javascript
import { updateConfig } from 'face-liveness-detection';

updateConfig({
    voice: {
        prompts: {
            blink: '请眨眼睛',
            blinkComplete: '眨眼完成'
            // ... 其他提示词
        }
    }
});
```

### 调整检测灵敏度

```javascript
updateConfig({
    blink: {
        threshold: 0.6 // 眨眼阈值（0-1，越小越敏感）
    },
    mouth: {
        threshold: 0.07 // 张嘴阈值
    }
});
```

## ⚠️ 注意事项

1. **HTTPS 要求**：H5 环境需要 HTTPS 访问（localhost 除外）
2. **浏览器兼容性**：需要支持 WebAssembly 的现代浏览器
3. **小程序域名配置**：小程序需要配置业务域名白名单
4. **权限申请**：首次使用需要申请摄像头权限
5. **光线环境**：建议在光线充足的环境下使用

## 📄 许可证

MIT

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**技术支持：** [GitHub Issues](https://github.com/aliujun/face-liveness-detection/issues)

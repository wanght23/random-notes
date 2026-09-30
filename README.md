# 随手记（uni-app 版）

全家共同记账 App，Vue 3 + uni-app（HBuilderX 标准项目，无 npm 依赖）。由 Expo/React Native 原型一比一移植：首页记账、统计（甜甜圈饼图）、预算、账户、我的，五个 tab，支持账单的增删改、家庭多人记账、分类/账户/预算管理、CSV 导入导出（剪贴板方式）、账单全量浏览（月份切换/类型筛选）、账本日历、账户转账（首页直达）、我的资料（昵称/头像/默认记账人）、云同步接口（本机快照示例适配器 + 数据包跨设备合并，可插拔接入真实云端）。

## 运行

1. 下载安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html)（标准版即可，会提示装 uni-app 编译插件，让它装）
2. HBuilderX → 文件 → 导入 → 从本地目录导入 → 选择本目录（`suishouji-uniapp`）
3. 首次提示"生成 DCloud AppID"→ 点确定生成（云打包必需）
4. 运行：
   - 浏览器预览：运行 → 运行到浏览器 → Chrome
   - 手机预览：运行 → 运行到手机或模拟器（USB 连接手机并开启调试）

## 打包 APK

1. HBuilderX 菜单 → **发行 → 原生 App-云打包**
2. 勾选 **Android**，证书选 **使用公共测试证书**（自己日常装足够；要上架再换成自己的证书）
3. 点 **打包**，等待几分钟后在 **发行 → 原生 App-云打包 → 打包成功记录** 里下载 APK
4. 把 APK 传到手机安装即可（数据存在手机本地，卸载即清空）

## 手机安装（iPhone，免证书 · 免 99 美元开发者账号 · 推荐）

**网页 App 方案**：uni-app 同一套代码构建成 H5，iPhone Safari「添加到主屏幕」后桌面出现"随手记"图标，全屏运行如原生 App，数据存手机本地——完全跳过苹果签名/证书工具：

1. 构建 H5：HBuilderX 菜单 **发行 → 网站-PC Web或手机H5**（或命令行 `"D:\Dev\HBuilderX\cli.exe" publish web --project "D:\IdeaProjects\VB\suishouji-uniapp"`）
2. 两种用法：
   - **局域网**：`bash tools/h5/serve.sh`，手机同一 WiFi 用 Safari 打开提示的地址
   - **随时随地**：把 `unpackage/dist/build/web` 文件夹拖拽上传到 [Cloudflare Pages](https://dash.cloudflare.com)（免费）获得公网网址
3. iPhone Safari 打开 → 分享(□↑) → **添加到主屏幕**

详见 [docs/2026-09-06-iPhone安装-H5添加主屏幕方案.md](docs/2026-09-06-iPhone安装-H5添加主屏幕方案.md)。

需要真原生 App（上架/推送）时，再用免费 Apple ID 证书方案：[docs/2026-09-06-iOS免账号本地打包指南.md](docs/2026-09-06-iOS免账号本地打包指南.md)（7 天续签）。

## 数据说明

- 数据通过 `uni.setStorageSync` 存在本机（首次启动自动写入种子数据：2 个家庭成员、7 个分类、4 个账户）
- **导出账本**：选择月份（默认当月），三种方式任选——**生成二维码**（对方扫一扫即导入，月底合账推荐）、生成 CSV 文件、复制文本
- **导入账本（月底合账）**：扫码 / 粘贴二维码链接 / 选择 CSV 文件 / 粘贴文本，都会先按月汇总，选择要合并的月份再导入；按「类型+金额+备注+日期+记账人」去重，同一天同金额的两笔不同成员账单不会被误判为重复；记账人按姓名匹配本地成员（未匹配归入"我"）
- **二维码机制（两种模式）**：
  - **通用扫码**：二维码内容为 `站点链接?imps=数据码`，对方用「相机」或「微信扫一扫」扫码即打开网页版随手记并弹出合并确认（对方无需安装 App，iPhone 也适用）
  - **安卓 App 直达**：二维码内容为 `suishouji://import?d=数据码`，对方装了随手记 APK 时用**系统相机**扫码可直接唤起 App 并自动弹出合并确认（微信不支持自定义跳转，请用相机；需用最新代码重新云打包的 APK）
  - App 内「我的 → 导入账本 → 扫二维码导入」可扫任意一种二维码
  - 账单过多超过二维码容量时自动引导改用文件/剪贴板方式
- **注意**：网页版（浏览器/添加到主屏幕）与 APK 是两套独立的本地存储，合账时请双方统一使用同一种方式（都用 APK 或都用网页版），否则数据会分散
- 删除家人/分类/账户时，相关账单会自动归入"我"/"其他"/其余账户，与原版逻辑一致

## 目录结构

```
suishouji-uniapp/
├── App.vue                  # 启动时初始化 store
├── main.js                  # Vue3 入口
├── manifest.json            # 应用配置（appid 首次由 HBuilderX 生成）
├── pages.json               # 页面注册 + 底部 tabBar
├── uni.scss                 # 全局 scss 变量
├── common/
│   ├── store.js             # 响应式 store（数据 + 动作 + 本地持久化 + 同步合并）
│   ├── sync.js              # 云同步适配器接口（预留）+ 本机快照示例适配器
│   ├── theme.js             # 配色 / 渐变 / 常量
│   ├── format.js            # 金额/日期格式化 + CSV 生成解析
│   ├── qrshare.js           # 二维码合账数据码编解码（扫码导入导出）
│   └── vendor/qrcode.js     # 二维码生成库（qrcode-generator，MIT，单文件内置）
├── components/
│   ├── Card.vue             # 白底圆角卡片
│   ├── GradientIcon.vue     # 渐变图标方块
│   ├── MenuRow.vue          # "我的"页菜单行
│   ├── AddEntrySheet.vue    # 记一笔 / 编辑账单弹层（含删除）
│   ├── TransferSheet.vue    # 账户转账弹层（首页/账户页共用）
│   ├── MonthCalendar.vue    # 轻量月历组件（零依赖）
│   └── DonutChart.vue       # 甜甜圈饼图（conic-gradient，零依赖）
└── pages/
    ├── home/home.vue        # 首页（账单列表 + 记一笔 + 快捷入口）
    ├── stats/stats.vue      # 统计（甜甜圈占比图 + 近 7 日柱状）
    ├── budget/budget.vue    # 预算（月度总预算）
    ├── accounts/accounts.vue# 账户（资产 + 转账）
    ├── bills/bills.vue      # 账单（月份切换 + 类型筛选 + 编辑）
    ├── calendar/calendar.vue# 账本日历（每日收支标记 + 当日账单）
    ├── profile/profile.vue  # 我的资料（昵称/头像/默认记账人）
    ├── sync/sync.vue        # 云同步（立即同步 / 数据包导出导入）
    └── mine/mine.vue        # 我的（成员/分类/导入导出/云同步入口）
```

```
附加目录（非应用代码）
├── docs/                       # 文档（iPhone H5 主屏幕安装方案、iOS 证书打包备选方案等）
└── tools/
    ├── make_icons.py           # 应用图标生成脚本
    ├── h5/serve.sh             # H5 局域网部署（手机添加到主屏幕用）
    └── ios-pack/               # iOS 原生打包备选方案（免费 Apple ID 证书，build-ipa.sh）
```

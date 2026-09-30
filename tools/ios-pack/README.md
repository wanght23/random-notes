# tools/ios-pack —— iOS 免开发者账号一键打包

不购买 99 美元/年苹果开发者计划，用**免费 Apple ID 测试证书**把本项目打成 ipa 装到自己 iPhone 上。
完整步骤手册见 [docs/2026-09-06-iOS免账号本地打包指南.md](../../docs/2026-09-06-iOS免账号本地打包指南.md)。

## 人工 / 自动分工

| 环节 | 谁做 | 频率 |
|---|---|---|
| 注册免费 Apple ID、在 developer.apple.com 同意开发者协议 | 人工（涉及双因子认证） | 一次性 |
| 证书工具生成 `dev.p12` + `dev.mobileprovision`（含手机 UDID） | 人工（指南有逐字段填法） | 一次性；描述文件每 7 天换一次 |
| HBuilderX 登录 DCloud 账号 | 人工 | 一次性 |
| 生成打包配置、提交 iOS 云打包、等包、归档 ipa | **脚本自动** | 每次打包 |
| 爱思助手安装 ipa、手机上点"信任" | 人工 | 每次安装（信任只一次） |

## 文件说明

```
tools/ios-pack/
├── build-ipa.sh           # 一键打包脚本（Git Bash 运行）
├── pack-ios.example.json  # 打包配置模板（实际配置由脚本运行时生成）
├── .gitignore             # 排除证书/产物/含密码的临时配置
├── certs/                 # 你放入：dev.p12 + dev.mobileprovision（不入库）
└── dist/                  # 打包出的 ipa 归档（不入库）
```

## 使用

```bash
# 首次：证书按指南生成后放入 certs/，然后
bash tools/ios-pack/build-ipa.sh
```

可选环境变量：

| 变量 | 说明 | 默认 |
|---|---|---|
| `IOS_BUNDLE` | BundleID，必须与描述文件里的 AppID 一致 | `com.suishouji.local` |
| `IOS_CERT_PASSWORD` | p12 密码（不设则运行时安全输入） | - |
| `HBUILDERX_CLI` | cli.exe 路径（自动探测失败时指定） | 自动探测常见目录 |

## 7 天续签

免费证书的**描述文件 7 天过期**（App 打不开即到期）：重新生成描述文件 → 覆盖 `certs/dev.mobileprovision` → 重跑脚本 → 重装 ipa。p12 证书未过期可复用。

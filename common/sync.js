// 云同步接口（预留）+ 本机快照示例适配器
//
// 接入真实云端的方法：
//   1. 实现适配器对象 { label, pull(), push(blob) }
//      - pull() 返回数据包（store.serialize / mergeRemote 的格式）
//      - push(blob) 把数据包写到云端（覆盖式上传）
//   2. 调用 registerSyncAdapter(adapter) 注册
// 同步语义：pull 拉云端 → mergeRemote 合并 → push 推送合并后的全量 → 记录 lastSyncAt
import { store } from "./store";
import { logError } from "./logger";

const SNAPSHOT_KEY = "suishouji-sync-snapshot";

// 示例适配器：本机快照（把数据包存到本地存储，让同步链路可端到端测试）
const localSnapshotAdapter = {
  label: "本机快照（示例适配器）",
  pull() {
    return uni.getStorageSync(SNAPSHOT_KEY) || null;
  },
  push(blob) {
    uni.setStorageSync(SNAPSHOT_KEY, blob);
  },
};

// 当前适配器（默认本机快照；接入真实云端时调用 registerSyncAdapter 覆盖）
let adapter = localSnapshotAdapter;

export function registerSyncAdapter(a) {
  adapter = a;
}

export function getAdapter() {
  return adapter;
}

// 执行一次同步：pull → mergeRemote → push → 记录同步时间
export function syncNow() {
  try {
    const remote = adapter.pull();
    const result = { ok: true, hadRemote: false, addedEntries: 0 };
    if (remote && remote.app === "suishouji") {
      result.addedEntries = store.mergeRemote(remote).addedEntries;
      result.hadRemote = true;
      // 合并后再推送，保证云端拿到并集
      adapter.push(store.serialize());
    } else {
      // 云端无快照：首次推送
      adapter.push(store.serialize());
    }
    store.lastSyncAt = new Date().toISOString();
    store.save();
    return result;
  } catch (e) {
    logError("syncNow", e);
    return { ok: false, message: String(e) };
  }
}

// 数据包结构校验（剪贴板导入前的快速检查）
export function isValidBlob(blob) {
  return (
    blob &&
    blob.app === "suishouji" &&
    Array.isArray(blob.families) &&
    Array.isArray(blob.entries)
  );
}

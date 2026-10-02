// 错误日志模块：记录运行异常到本地存储，供"我的 → 错误日志"查看
const LOG_KEY = "suishouji-error-log";
const MAX_LOG = 100;

export function logError(source, err) {
  try {
    const list = readLog();
    list.unshift({
      time: new Date().toISOString(),
      source,
      message: String((err && err.message) || err),
      stack: err && err.stack ? String(err.stack).split("\n").slice(0, 3).join("\n") : "",
    });
    if (list.length > MAX_LOG) list.length = MAX_LOG;
    uni.setStorageSync(LOG_KEY, list);
  } catch (e) {
    // 日志本身出错则忽略，避免影响主流程
  }
}

export function readLog() {
  try {
    const list = uni.getStorageSync(LOG_KEY);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

export function clearLog() {
  try {
    uni.removeStorageSync(LOG_KEY);
  } catch (e) {
    // ignore
  }
}
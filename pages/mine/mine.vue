<template>
  <view class="page" :class="skinClass">
    <view v-if="!s.ready" class="center" />

    <scroll-view v-else scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <view class="head">
          <text class="title">我的</text>
          <text class="sub">设置与数据管理</text>
        </view>

        <!-- 个人卡片 -->
        <Card class="profile" @click="goProfile">
          <view class="avatar" :style="{ backgroundColor: s.profile.avatarColor }">
            <text class="avatar-text">{{ s.profile.avatarChar }}</text>
          </view>
          <view class="profile-main">
            <text class="profile-name">{{ s.profile.nickname }}</text>
            <text class="profile-sub">默认记账人：{{ defaultFamName }} · {{ s.monthEntries.length }} 笔本月账单</text>
            <view class="profile-stats">
              <view class="ps">
                <text class="ps-val">{{ s.families.length }}</text>
                <text class="ps-label">家庭成员</text>
              </view>
              <view class="ps">
                <text class="ps-val">{{ s.accounts.length }}</text>
                <text class="ps-label">账户</text>
              </view>
              <view class="ps">
                <text class="ps-val">{{ s.categories.length }}</text>
                <text class="ps-label">分类</text>
              </view>
            </view>
          </view>
        </Card>

        <!-- 本地存储说明 -->
        <view class="db-note">
          <view class="db-note-ico">
            <text class="db-note-ico-char">存</text>
          </view>
          <view class="db-note-main">
            <text class="db-note-title">本地存储 · 本机数据</text>
            <text class="db-note-sub">账本存于设备本地存储，通过导入导出合并家庭账本，隐私数据不出设备。</text>
          </view>
        </view>

        <!-- 菜单 -->
        <Card class="menu">
          <MenuRow char="家" color="#4ADE80" title="家庭成员" sub="家人共同记账 · 支持导入" @click="familyOpen = true" />
          <MenuRow char="类" color="#FFB347" title="分类管理" sub="自定义新增 / 编辑 / 删除" @click="catMgrOpen = true" />
          <MenuRow char="出" color="#5B8DEF" title="导出账本" sub="按月份导出 · 二维码 / 文件 / 文本" @click="exportCSV" />
          <MenuRow char="入" color="#7C5CF0" title="导入账本" sub="扫码 / 链接 / CSV 按月合并 · 自动去重" @click="importCSV" />
          <MenuRow char="云" color="#14B8A6" title="云同步 / 数据合并" sub="快照备份 · 数据包跨设备合并" @click="goSync" />
          <MenuRow char="肤" color="#C86DFF" title="换肤" :sub="'当前：' + skinName" @click="goTheme" />
          <MenuRow char="志" color="#FF5C7A" title="错误日志" :sub="'运行异常记录' + (logCount ? ' · ' + logCount + ' 条' : '')" @click="openLog" />
          <MenuRow char="关" color="#8A84A3" title="关于随手记" sub="版本 1.0.1" @click="demo('随手记', 'v1.0.1 · uni-app 版')" />
        </Card>

        <text class="footer">全家数据存储于本机</text>
      </view>
    </scroll-view>

    <!-- 家庭成员弹层 -->
    <view v-if="familyOpen" class="overlay">
      <view class="backdrop" @click="familyOpen = false" />
      <view class="sheet">
        <view class="handle" />
        <text class="sheet-title">家庭成员</text>
        <scroll-view scroll-y class="sheet-scroll">
          <view class="tip-box">
            <text class="tip-text">
              全家共用一本账，<text class="tip-bold">每位成员记账时自动标注记账人</text>。支持导出/导入 CSV 文本合并家人账本。
            </text>
          </view>

          <view class="fam-list">
            <view v-for="f in s.families" :key="f.id" class="fam">
              <view class="fam-avatar" :style="{ backgroundColor: f.color }">
                <text class="fam-avatar-text">{{ f.name.charAt(0) }}</text>
              </view>
              <view class="fam-main">
                <text class="fam-name">{{ f.name }}</text>
                <text class="fam-rel">{{ f.relation }}</text>
              </view>
              <view v-if="!f.isSelf" class="fam-del" @click="removeFamily(f)">
                <text class="fam-del-text">×</text>
              </view>
            </view>
          </view>

          <view v-if="!showFamForm" class="add-btn" hover-class="add-btn-pressed" @click="showFamForm = true">
            <text class="add-btn-text">＋ 添加家庭成员</text>
          </view>

          <view v-else>
            <text class="field-label">姓名</text>
            <input class="input" placeholder="如：老婆、儿子" placeholder-style="color:var(--c-ink3)" :value="famName" @input="famName = $event.detail.value" :maxlength="10" />
            <text class="field-label">关系</text>
            <view class="chips">
              <view
                v-for="r in RELATIONS"
                :key="r"
                class="chip"
                :class="{ 'chip-sel': famRelation === r }"
                @click="famRelation = r"
              >
                <text class="chip-text" :class="{ 'chip-text-sel': famRelation === r }">{{ r }}</text>
              </view>
            </view>
            <text class="field-label">头像颜色</text>
            <view class="color-row">
              <view
                v-for="c in FAMILY_COLORS"
                :key="c"
                class="color-dot"
                :class="{ 'color-dot-sel': famColor === c }"
                :style="{ backgroundColor: c }"
                @click="famColor = c"
              />
            </view>
            <view class="save-btn" hover-class="btn-pressed" @click="addFamily">
              <text class="save-btn-text">确认添加</text>
            </view>
          </view>

          <view class="secondary-btn" hover-class="btn-pressed" @click="familyOpen = false; importCSV()">
            <text class="secondary-btn-text">导入家人账本 (CSV)</text>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 分类管理弹层 -->
    <view v-if="catMgrOpen" class="overlay">
      <view class="backdrop" @click="catMgrOpen = false" />
      <view class="sheet">
        <view class="handle" />
        <text class="sheet-title">分类管理</text>
        <scroll-view scroll-y class="sheet-scroll">
          <view class="type-switch">
            <view class="type-btn" :class="{ 'type-btn-exp': catType === 'expense' }" @click="catType = 'expense'">
              <text class="type-text" :class="{ 'type-text-exp': catType === 'expense' }">支出分类</text>
            </view>
            <view class="type-btn" :class="{ 'type-btn-inc': catType === 'income' }" @click="catType = 'income'">
              <text class="type-text" :class="{ 'type-text-inc': catType === 'income' }">收入分类</text>
            </view>
          </view>

          <view class="fam-list">
            <view v-for="c in catsOf(catType)" :key="c.id" class="fam">
              <GradientIcon :icon-key="c.icon" :size="80" :radius="26" />
              <view class="fam-main">
                <text class="fam-name">{{ c.name }}</text>
                <text class="fam-rel">{{ c.type === "expense" ? "支出分类" : "收入分类" }}</text>
              </view>
              <view class="fam-del fam-del-green" @click="removeCategory(c)">
                <text class="fam-del-green-text">删</text>
              </view>
            </view>
          </view>

          <view v-if="!showCatForm" class="add-btn" hover-class="add-btn-pressed" @click="showCatForm = true">
            <text class="add-btn-text">＋ 添加分类</text>
          </view>

          <view v-else>
            <text class="field-label">分类名称</text>
            <view class="cat-form-row">
              <input class="input cat-input" placeholder="如：宠物、旅行" placeholder-style="color:var(--c-ink3)" :value="catName" @input="catName = $event.detail.value" :maxlength="8" />
              <view class="save-btn cat-save" hover-class="btn-pressed" @click="addCategory">
                <text class="save-btn-text">保存</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
    <!-- 导出账本弹层（按月份，默认当月） -->
    <view v-if="exportOpen" class="overlay">
      <view class="backdrop" @click="exportOpen = false" />
      <view class="sheet">
        <view class="sheet-head">
          <text class="log-title">导出账本</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="exportOpen = false">
            <text class="close-icon">×</text>
          </view>
        </view>
        <text class="field-label">选择月份（默认当月）</text>
        <picker mode="date" fields="month" :value="exportMonth" @change="exportMonth = $event.detail.value">
          <view class="picker-box">
            <text class="picker-text">{{ fullMonthLabel(exportMonth) }}</text>
            <text class="chevron">›</text>
          </view>
        </picker>
        <view class="stat-box">
          <text class="stat-text">该月共 {{ exportStat.count }} 笔 · 支出 ¥{{ fmtMoney(exportStat.expense) }} · 收入 ¥{{ fmtMoney(exportStat.income) }}</text>
        </view>
        <view class="save-btn" hover-class="btn-pressed" @click="doExportQr">
          <text class="save-btn-text">生成二维码（对方扫码导入）</text>
        </view>
        <view class="secondary-btn" hover-class="btn-pressed" @click="doExport('file')">
          <text class="secondary-btn-text">生成 CSV 文件并分享</text>
        </view>
        <view class="secondary-btn" hover-class="btn-pressed" @click="doExport('clipboard')">
          <text class="secondary-btn-text">复制 CSV 到剪贴板</text>
        </view>
      </view>
    </view>

    <!-- 二维码展示弹层（对方扫码导入） -->
    <view v-if="qrOpen" class="overlay">
      <view class="backdrop" @click="qrOpen = false" />
      <view class="sheet sheet-tall">
        <view class="sheet-head">
          <text class="log-title">扫码合账 · {{ fullMonthLabel(exportMonth) }}</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="qrOpen = false">
            <text class="close-icon">×</text>
          </view>
        </view>
        <view class="qr-tabs">
          <view
            class="qr-tab"
            :class="{ 'qr-tab-sel': qrMode === 'web' }"
            @click="setQrMode('web')"
          >
            <text class="qr-tab-text" :class="{ 'qr-tab-text-sel': qrMode === 'web' }">通用扫码</text>
          </view>
          <view
            class="qr-tab"
            :class="{ 'qr-tab-sel': qrMode === 'app' }"
            @click="setQrMode('app')"
          >
            <text class="qr-tab-text" :class="{ 'qr-tab-text-sel': qrMode === 'app' }">安卓 App 直达</text>
          </view>
        </view>
        <scroll-view scroll-y class="sheet-scroll">
          <view class="qr-wrap" @click="toggleQrZoom">
            <image v-if="qrImage" class="qr-img" :src="qrImage" mode="widthFix" />
            <canvas v-else canvas-id="qrCanvas" id="qrCanvas" class="qr-canvas" />
          </view>
          <!-- 多张码：逐张扫，扫完自动合并 -->
          <view v-if="qrChunks.length > 1" class="qr-pager">
            <view class="qr-pager-btn" :class="{ 'qr-pager-btn-off': qrChunkIdx === 0 }" @click="switchQrChunk(-1)">
              <text class="qr-pager-text">‹ 上一张</text>
            </view>
            <text class="qr-pager-idx">第 {{ qrChunkIdx + 1 }} / {{ qrChunks.length }} 张</text>
            <view
              class="qr-pager-btn"
              :class="{ 'qr-pager-btn-off': qrChunkIdx === qrChunks.length - 1 }"
              @click="switchQrChunk(1)"
            >
              <text class="qr-pager-text">下一张 ›</text>
            </view>
          </view>
          <text class="qr-stat">
            {{ qrStat.count }} 笔 · 支出 ¥{{ fmtMoney(qrStat.expense) }} · 收入 ¥{{ fmtMoney(qrStat.income) }}
          </text>
          <text class="qr-hint">点一下二维码可全屏放大，对方更容易扫上</text>
          <text v-if="qrChunks.length > 1" class="qr-warn">
            本月账目较多，已拆成 {{ qrChunks.length }} 张码（每张更好扫）。请让对方用「相机」或「微信扫一扫」逐张扫完，全部会合并到同一份账本。
          </text>
          <text v-else-if="qrTooLarge" class="qr-warn">内容较多，扫码时请调高屏幕亮度、手机靠近一些</text>
          <text class="field-tip">
            通用扫码：对方用「相机」或「微信扫一扫」扫码 → 自动打开网页版随手记并弹出合并确认（对方无需安装 App，适合 iPhone / 未装 App 的情况）。
          </text>
          <text class="field-tip">
            安卓 App 直达：对方手机上已安装随手记 APK 时选用本模式，用「相机」扫码 → 直接唤起 App 并弹出合并确认。注意：微信不支持自定义跳转，请用系统相机扫；对方需使用最新版 APK。
          </text>
          <text class="field-tip">
            扫不动怎么办：相机贴太近会超出扫码框、拉远又会虚焦。可以先用系统相机/微信「扫一扫」识别本码（能直接打开链接），或在安卓端把码截图后点扫码页右上角「相册」选图识别。
          </text>
        </scroll-view>
        <view class="save-btn" hover-class="btn-pressed" @click="copyQrLink">
          <text class="save-btn-text">
            {{ (qrMode === "app" ? "复制 App 直达码" : "复制二维码链接") + (qrChunks.length > 1 ? "（当前这张）" : "") }}
          </text>
        </view>
      </view>
    </view>

    <!-- 导入账本弹层（选择月份合并，月底合账用） -->
    <view v-if="importOpen" class="overlay">
      <view class="backdrop" @click="importOpen = false" />
      <view class="sheet sheet-tall">
        <view class="sheet-head">
          <text class="log-title">合并家人账本</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="importOpen = false">
            <text class="close-icon">×</text>
          </view>
        </view>
        <text class="field-label">文件包含以下月份，选择要合并的月份</text>
        <scroll-view scroll-y class="sheet-scroll">
          <view
            v-for="m in importMonths"
            :key="m.month"
            class="month-item"
            :class="{ 'month-item-sel': importPickMonth === m.month }"
            @click="importPickMonth = m.month"
          >
            <view class="mi-main">
              <text class="mi-month">{{ fullMonthLabel(m.month) }}</text>
              <text class="mi-sub">{{ m.count }} 笔 · 支出 ¥{{ fmtMoney(m.expense) }} · 收入 ¥{{ fmtMoney(m.income) }}</text>
            </view>
            <view class="mi-check" :class="{ 'mi-check-sel': importPickMonth === m.month }">
              <text v-if="importPickMonth === m.month" class="mi-check-text">✓</text>
            </view>
          </view>
        </scroll-view>
        <text class="field-tip">相同账单自动去重；记账人按姓名归入本地成员，未匹配的归入"我"</text>
        <view class="save-btn" hover-class="btn-pressed" @click="confirmImport">
          <text class="save-btn-text">合并到我的账本</text>
        </view>
      </view>
    </view>

  <!-- 错误日志弹层 -->
    <view v-if="errorLogOpen" class="overlay">
      <view class="backdrop" @click="errorLogOpen = false" />
      <view class="sheet sheet-tall">
        <view class="sheet-head">
          <text class="log-title">错误日志</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="errorLogOpen = false">
            <text class="close-icon">×</text>
          </view>
        </view>
        <scroll-view scroll-y class="sheet-scroll">
          <text v-if="logs.length === 0" class="empty">暂无错误记录，一切正常</text>
          <view v-for="(item, i) in logs" :key="i" class="log-item">
            <view class="log-top">
              <text class="log-time">{{ fmtLogTime(item.time) }}</text>
              <view class="log-source"><text class="log-source-text">{{ item.source }}</text></view>
            </view>
            <text class="log-msg">{{ item.message }}</text>
            <text v-if="item.stack" class="log-stack">{{ item.stack }}</text>
          </view>
        </scroll-view>
        <view v-if="logs.length > 0" class="clear-btn" hover-class="btn-pressed" @click="clearLogs">
          <text class="clear-btn-text">清空日志</text>
        </view>
      </view>
    </view>

    <!-- 二维码全屏放大（扫码时码占满屏幕，更容易对上焦） -->
    <view v-if="qrZoom && qrOpen && qrImage" class="qr-full" @click="qrZoom = false">
      <image class="qr-full-img" :src="qrImage" mode="widthFix" />
      <text class="qr-full-tip">点击任意处退出 · 请对方全屏亮度调到最高来扫</text>
    </view>

    <!-- 粘贴导入弹层（自定义，长文本也能点确定） -->
    <view v-if="pasteOpen" class="overlay">
      <view class="backdrop" @click="pasteOpen = false" />
      <view class="sheet paste-sheet">
        <view class="sheet-head">
          <text class="log-title">粘贴导入内容</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="pasteOpen = false">
            <text class="close-icon">×</text>
          </view>
        </view>
        <textarea
          class="paste-area"
          placeholder="粘贴 CSV 文本、二维码链接或数据码"
          placeholder-class="paste-ph"
          :value="pasteText"
          :maxlength="-1"
          :auto-height="false"
          :show-confirm-bar="false"
          @input="pasteText = $event.detail.value"
        />
        <view class="paste-meta">
          <text class="paste-count">{{ pasteText.length }} 字符</text>
          <text class="paste-hint">内容多可在框内上下滚动</text>
        </view>
        <view class="paste-actions">
          <view class="secondary-btn paste-btn" hover-class="btn-pressed" @click="pasteOpen = false">
            <text class="secondary-btn-text">取消</text>
          </view>
          <view class="save-btn paste-btn" hover-class="btn-pressed" @click="confirmPaste">
            <text class="save-btn-text">确定</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 网页版摄像头扫码弹层（H5 专用，video 运行时动态创建） -->
    <view v-if="webScanOpen" class="overlay">
      <view class="backdrop" @click="stopWebScan" />
      <view class="sheet scan-sheet">
        <view class="sheet-head">
          <text class="log-title">扫二维码</text>
          <view class="close-btn" hover-class="close-btn-pressed" @click="stopWebScan">
            <text class="close-icon">×</text>
          </view>
        </view>
        <view id="web-scan-host" class="scan-stage">
          <view class="scan-frame" />
        </view>
        <text class="field-tip">{{ webScanTip }}</text>
        <view class="secondary-btn" hover-class="btn-pressed" @click="stopWebScan">
          <text class="secondary-btn-text">关闭扫码</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, ref, watch } from "vue";
import { onLoad, onShow, onUnload } from "@dcloudio/uni-app";
import Card from "@/components/Card.vue";
import GradientIcon from "@/components/GradientIcon.vue";
import MenuRow from "@/components/MenuRow.vue";
import { useBookkeeping } from "@/common/store";
import { FAMILY_COLORS, RELATIONS, skinClass, skinName } from "@/common/theme";
import { entriesToCSV, parseEntriesCSV, today, fmtMoney } from "@/common/format";
import {
  encodeMonthChunks,
  decodeMonthPayload,
  extractPayload,
  buildImportUrl,
  buildAppLink,
  consumePendingPayload,
  QR_PAYLOAD_WARN,
  QR_PAYLOAD_MAX,
} from "@/common/qrshare";
import qrcode from "@/common/vendor/qrcode";
import { readLog, clearLog } from "@/common/logger";

const s = useBookkeeping();

const defaultFamName = computed(() => {
  const f = s.families.find((x) => x.id === s.profile.defaultFamilyId);
  return f ? f.name : "";
});

function goProfile() {
  uni.navigateTo({ url: "/pages/profile/profile" });
}

function goSync() {
  uni.navigateTo({ url: "/pages/sync/sync" });
}

function goTheme() {
  uni.navigateTo({ url: "/pages/theme/theme" });
}

const familyOpen = ref(false);
const catMgrOpen = ref(false);

/* ---------- 错误日志 ---------- */
const errorLogOpen = ref(false);
const logs = ref([]);
const logCount = ref(readLog().length);

function openLog() {
  logs.value = readLog();
  logCount.value = logs.value.length;
  errorLogOpen.value = true;
}

function clearLogs() {
  uni.showModal({
    title: "清空日志",
    content: "确定清空全部错误日志？",
    confirmText: "清空",
    confirmColor: "#FF5C7A",
    success: (res) => {
      if (res.confirm) {
        clearLog();
        logs.value = [];
        logCount.value = 0;
      }
    },
  });
}

function fmtLogTime(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function demo(title, content) {
  uni.showModal({ title, content, showCancel: false });
}

/* ---------- 家庭成员 ---------- */
const showFamForm = ref(false);
const famName = ref("");
const famRelation = ref("配偶");
const famColor = ref(FAMILY_COLORS[1]);

watch(familyOpen, (v) => {
  if (v) {
    showFamForm.value = false;
    famName.value = "";
    famRelation.value = "配偶";
    famColor.value = FAMILY_COLORS[1];
  }
});

function addFamily() {
  if (!famName.value.trim()) {
    uni.showModal({ title: "提示", content: "请输入家人姓名", showCancel: false });
    return;
  }
  s.addFamily(famName.value.trim(), famRelation.value, famColor.value);
  showFamForm.value = false;
  famName.value = "";
}

function removeFamily(f) {
  uni.showModal({
    title: "删除成员",
    content: `删除"${f.name}"？其账单将归入"我"`,
    confirmText: "删除",
    confirmColor: "#FF5C7A",
    success: (res) => {
      if (res.confirm) s.removeFamily(f.id);
    },
  });
}

/* ---------- 分类管理 ---------- */
const catType = ref("expense");
const showCatForm = ref(false);
const catName = ref("");

watch(catMgrOpen, (v) => {
  if (v) {
    catType.value = "expense";
    showCatForm.value = false;
    catName.value = "";
  }
});

function catsOf(type) {
  return s.categories.filter((c) => c.type === type);
}

function addCategory() {
  if (!catName.value.trim()) {
    uni.showModal({ title: "提示", content: "请输入分类名称", showCancel: false });
    return;
  }
  s.createCategory(catName.value.trim(), catType.value, "other", "#8A84A3");
  showCatForm.value = false;
  catName.value = "";
}

function removeCategory(c) {
  uni.showModal({
    title: "删除分类",
    content: `删除"${c.name}"？该分类下的账单将归入"其他"`,
    confirmText: "删除",
    confirmColor: "#FF5C7A",
    success: (res) => {
      if (res.confirm) s.removeCategory(c.id);
    },
  });
}

/* ---------- 导出账本（按月份，默认当月） ---------- */
const exportOpen = ref(false);
const exportMonth = ref(today().slice(0, 7));

function fullMonthLabel(m) {
  const [y, mm] = m.split("-");
  return `${y}年${Number(mm)}月`;
}

// 所选月份的笔数与收支合计（导出前预览）
const exportStat = computed(() => {
  let count = 0;
  let expense = 0;
  let income = 0;
  for (const e of s.entries) {
    if (!e.entryDate.startsWith(exportMonth.value)) continue;
    count++;
    if (e.type === "expense") expense += e.amount;
    else income += e.amount;
  }
  return { count, expense, income };
});

function exportCSV() {
  exportMonth.value = today().slice(0, 7); // 默认当月
  exportOpen.value = true;
}

function doExport(way) {
  const rows = exportRowsOf(exportMonth.value);
  if (rows.length === 0) {
    uni.showModal({ title: "提示", content: `${fullMonthLabel(exportMonth.value)}没有账单可导出`, showCancel: false });
    return;
  }
  const csv = entriesToCSV(rows);
  if (way === "file") exportAsFile(csv, exportMonth.value);
  else copyCSV(csv);
  exportOpen.value = false;
}

// 该月导出用的行（按日期升序，字段与 CSV/二维码数据码共用）
function exportRowsOf(month) {
  return s.entries
    .filter((e) => e.entryDate.startsWith(month))
    .sort((a, b) => (a.entryDate === b.entryDate ? a.id - b.id : a.entryDate < b.entryDate ? -1 : 1))
    .map((e) => {
      const cat = s.categories.find((c) => c.id === e.categoryId);
      const acc = s.accounts.find((a) => a.id === e.accountId);
      const fam = s.families.find((f) => f.id === e.familyId);
      return {
        date: e.entryDate,
        type: e.type,
        amount: e.amount,
        category: cat ? cat.name : "",
        account: acc ? acc.name : "",
        member: fam ? fam.name : "",
        note: e.note,
      };
    });
}

/* ---------- 导出二维码（对方扫码导入） ---------- */
const qrOpen = ref(false);
const qrImage = ref(""); // H5 高清图片；App 端为空则用 canvas 绘制
const qrLink = ref("");
const qrStat = ref({ count: 0, expense: 0, income: 0, bytes: 0 });
const qrTooLarge = ref(false);
const qrMode = ref("web"); // web=通用扫码（相机/微信→网页版）；app=安卓App直达（相机→唤起APK）
let qrPayload = ""; // 当前待导出的数据码（切换模式时复用）
// 大账本拆分成多张码：qrChunks 存每张的数据码，qrChunkIdx 是当前展示第几张
const qrChunks = ref([]);
const qrChunkIdx = ref(0);
const qrZoom = ref(false); // 二维码全屏放大（屏摄扫码更易对上焦）

function toggleQrZoom() {
  if (!qrImage.value) return; // App 端走 canvas，不支持全屏放大
  qrZoom.value = !qrZoom.value;
}

// 关闭二维码面板时一并退出全屏放大，避免下次打开还停在大图
watch(qrOpen, (v) => {
  if (!v) qrZoom.value = false;
});

function applyQrMode() {
  const p = qrChunks.value.length ? qrChunks.value[qrChunkIdx.value].payload : qrPayload;
  qrLink.value = qrMode.value === "app" ? buildAppLink(p) : buildImportUrl(p);
}

function setQrMode(m) {
  if (qrMode.value === m) return;
  qrMode.value = m;
  applyQrMode();
  nextTick(() => drawQr());
}

// 切到上一张 / 下一张二维码
function switchQrChunk(delta) {
  const next = qrChunkIdx.value + delta;
  if (next < 0 || next >= qrChunks.value.length) return;
  qrChunkIdx.value = next;
  applyQrMode();
  nextTick(() => drawQr());
}

function doExportQr() {
  const month = exportMonth.value;
  const rows = exportRowsOf(month);
  if (rows.length === 0) {
    uni.showModal({ title: "提示", content: `${fullMonthLabel(month)}没有账单可导出`, showCancel: false });
    return;
  }
  // 主动按笔数拆片：实测单张超过约 30 笔时模块数 >97，屏摄后每模块不足 3px，
  // 安卓手机（尤其屏摄网页版）很难扫上。改为每张 ≤ QR_CHUNK_ROWS(25) 笔，
  // 模块数约 89、每模块约 3.5px，配合全屏放大可稳定识别。
  const chunks = encodeMonthChunks(month, rows);
  if (!chunks.length) return;
  const tooBig = chunks.some((c) => c.payload.length > QR_PAYLOAD_MAX);
  if (tooBig) {
    uni.showModal({
      title: "内容过大",
      content: `该月共 ${rows.length} 笔账单，单张码仍超出容量，请改用「生成 CSV 文件」或「复制到剪贴板」`,
      showCancel: false,
    });
    return;
  }
  let expense = 0;
  let income = 0;
  for (const r of rows) {
    if (r.type === "expense") expense += r.amount;
    else income += r.amount;
  }
  qrChunks.value = chunks;
  qrChunkIdx.value = 0;
  qrPayload = chunks[0].payload;
  qrMode.value = "web";
  applyQrMode();
  qrStat.value = { count: rows.length, expense, income, bytes: chunks[0].payload.length };
  qrTooLarge.value = chunks.some((c) => c.payload.length > QR_PAYLOAD_WARN);
  exportOpen.value = false;
  qrOpen.value = true;
  nextTick(() => drawQr());
}

// 生成二维码点阵并绘制（H5：高清 canvas → dataURL 图片，可长按识别/保存；App：uni canvas）
function drawQr() {
  let qr;
  try {
    qr = qrcode(0, "L");
    qr.addData(qrLink.value, "Byte");
    qr.make();
  } catch (e) {
    uni.showModal({ title: "生成失败", content: "数据超出二维码容量，请改用文件或剪贴板方式", showCancel: false });
    return;
  }
  const count = qr.getModuleCount();
  // #ifdef H5
  drawQrToImage(qr, count);
  // #endif
  // #ifndef H5
  drawQrToCanvas(qr, count);
  // #endif
}

// #ifdef H5
function drawQrToImage(qr, count) {
  const modules = count + 8; // 四周各留 4 模块静区
  // 关键：每个模块必须是整数像素。非整数 cell 会让相邻模块宽度差 1px，
  // 屏幕上再缩放渲染就出现灰边/发虚，扫码器容易判定失败。
  const cell = Math.max(3, Math.floor(1024 / modules));
  const px = cell * modules;
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        ctx.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
      }
    }
  }
  qrImage.value = canvas.toDataURL("image/png");
}
// #endif

// #ifndef H5
function drawQrToCanvas(qr, count) {
  // 内部绘制尺寸与 CSS 显示尺寸保持一致（避免画布被拉伸插值导致发虚）
  const size = uni.upx2px(640);
  const modules = count + 8;
  const cell = Math.max(2, Math.floor(size / modules));
  const drawn = cell * modules;
  const offset = Math.floor((size - drawn) / 2); // 余量居中，四周白边更均匀
  const ctx = uni.createCanvasContext("qrCanvas", getCurrentInstance());
  ctx.setFillStyle("#FFFFFF");
  ctx.fillRect(0, 0, size, size);
  ctx.setFillStyle("#000000");
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        ctx.fillRect(offset + (c + 4) * cell, offset + (r + 4) * cell, cell, cell);
      }
    }
  }
  ctx.draw();
}
// #endif

function copyQrLink() {
  const multi = qrChunks.value.length > 1;
  uni.setClipboardData({
    data: qrLink.value,
    success: () =>
      uni.showToast({
        title: multi
          ? `已复制第 ${qrChunkIdx.value + 1}/${qrChunks.value.length} 张的链接`
          : "链接已复制，可直接发给对方",
        icon: "none",
      }),
  });
}

function exportAsFile(csv, month) {
  const fileName = `家庭账本_${month}.csv`;
  const text = "﻿" + csv; // BOM，Excel 打开不乱码
  if (typeof plus !== "undefined") {
    // App：写入下载目录并调起系统分享
    plus.io.requestFileSystem(
      plus.io.PUBLIC_DOWNLOADS,
      (fs) => {
        fs.root.getFile(fileName, { create: true }, (entry) => {
          entry.createWriter((writer) => {
            writer.onwrite = () => {
              // 写入完成：调起系统分享（微信/文件/网盘）；未启用 Share 模块时提示文件路径
              const path = entry.toLocalURL();
              if (plus.share) {
                plus.share.sendWithSystem({
                  type: "file",
                  filePath: path,
                  summary: "随手记家庭账本",
                });
              } else {
                uni.showModal({ title: "导出完成", content: "文件已保存：\n" + path, showCancel: false });
              }
            };
            writer.onerror = () => uni.showToast({ title: "写入失败", icon: "none" });
            writer.write(text);
          }, () => uni.showToast({ title: "写入失败", icon: "none" }));
        }, () => uni.showToast({ title: "保存失败", icon: "none" }));
      },
      () => uni.showToast({ title: "保存失败", icon: "none" })
    );
    return;
  }
  if (typeof document === "undefined") {
    // 小程序等无 DOM 环境：没有浏览器下载能力，退化为复制文本
    copyCSV(csv);
    return;
  }
  // 微信内置浏览器不支持网页内下载：blob/data: 链接会被当作页面跳转，
  // iOS 直接报「Safari 打不开该网页，因为网址无效」。微信里退化为复制到剪贴板 + 指引。
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/MicroMessenger/i.test(ua)) {
    copyCSV(csv);
    uni.showModal({
      title: "微信里无法直接下载文件",
      content: "已把该月账本复制到剪贴板，直接粘贴发给对方即可；对方在随手记「导入账本 → 从剪贴板粘贴」合并。也可以改用「复制二维码链接」。",
      showCancel: false,
    });
    return;
  }
  // H5：浏览器下载
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
  uni.showToast({ title: "已导出为文件", icon: "none" });
}

function copyCSV(csv) {
  uni.setClipboardData({
    data: csv,
    success: () => uni.showToast({ title: "CSV 已复制", icon: "none" }),
  });
}

/* ---------- 导入账本（选择月份合并，用于月底合账） ---------- */
const importOpen = ref(false);
const importMonths = ref([]); // [{ month, count, expense, income }]
const importPickMonth = ref("");
let importAllRows = []; // 解析出的全部行（未映射）

function importCSV() {
  // #ifdef APP-PLUS
  uni.showActionSheet({
    itemList: ["扫二维码导入（相机）", "从相册图片识别", "选择 CSV 文件", "从剪贴板粘贴"],
    success: (res) => {
      if (res.tapIndex === 0) scanImport();
      else if (res.tapIndex === 1) scanFromAlbum();
      else if (res.tapIndex === 2) pickCSVFile();
      else pasteCSV();
    },
  });
  // #endif
  // #ifdef MP-WEIXIN
  uni.showActionSheet({
    itemList: ["扫二维码导入", "选择 CSV 文件", "从剪贴板粘贴"],
    success: (res) => {
      if (res.tapIndex === 0) scanImport();
      else if (res.tapIndex === 1) pickCSVFile();
      else pasteCSV();
    },
  });
  // #endif
  // #ifndef APP-PLUS || MP-WEIXIN
  uni.showActionSheet({
    itemList: ["扫二维码（相机）", "选择 CSV 文件", "从剪贴板粘贴（文本/二维码链接）"],
    success: (res) => {
      if (res.tapIndex === 0) startWebScan();
      else if (res.tapIndex === 1) pickCSVFile();
      else pasteCSV();
    },
  });
  // #endif
}

function scanImport() {
  uni.scanCode({
    scanType: ["qrCode"],
    // autoZoom 默认开启会强制放大画面：二维码本来就密，放大后直接撑爆识别框，
    // 表现为"扫码框突然变小、码占满整屏且虚焦"。关掉后按真实距离取景，反而更好对焦。
    autoZoom: false,
    success: (res) => {
      if (!handleImportText(res.result)) {
        uni.showModal({
          title: "无法识别",
          content: "这个二维码不是随手记的账本码（请对方从「我的 → 导出账本 → 生成二维码」生成）",
          showCancel: false,
        });
      }
    },
    fail: () => {},
  });
}

// 从相册选图识别二维码（plus.barcode.scan）：把图交给解码引擎，
// 完全不经过摄像头对焦与屏摄摩尔纹，是密集二维码最可靠的识别方式。
function scanFromAlbum() {
  // #ifdef APP-PLUS
  uni.chooseImage({
    count: 1,
    sizeType: ["original"], // 必须原图，压缩图会把二维码细节抹掉
    sourceType: ["album"],
    success: (res) => {
      const path = res.tempFilePaths && res.tempFilePaths[0];
      if (!path) return;
      plus.barcode.scan(
        path,
        (type, result) => {
          if (!handleImportText(result)) {
            uni.showModal({
              title: "无法识别",
              content: "这张图里没有随手记的账本码，或图片不够清晰。请用原图重试。",
              showCancel: false,
            });
          }
        },
        (err) => {
          uni.showModal({
            title: "识别失败",
            content: (err && err.message) || "相册里的这张图没有识别到二维码，请换一张清晰的原图",
            showCancel: false,
          });
        },
        [plus.barcode.QR]
      );
    },
  });
  // #endif
  // #ifndef APP-PLUS
  uni.showToast({ title: "当前环境请用「从剪贴板粘贴」导入", icon: "none" });
  // #endif
}

function pickCSVFile() {
  // 运行时平台检测：有 chooseFile 走原生选择，否则用 DOM 文件输入（H5）
  if (typeof uni.chooseFile === "function") {
    uni.chooseFile({
      count: 1,
      extension: [".csv"],
      success: (res) => {
        const f = res.tempFiles && res.tempFiles[0];
        if (!f) return;
        if (typeof plus !== "undefined" && f.path) {
          plus.io.resolveLocalFileSystemURL(f.path, (entry) => {
            entry.file((file) => {
              const reader = new plus.io.FileReader();
              reader.onloadend = (e) => mergeCSV(e.target.result);
              reader.onerror = () => uni.showToast({ title: "读取失败", icon: "none" });
              reader.readAsText(file, "utf-8");
            }, () => uni.showToast({ title: "读取失败", icon: "none" }));
          }, () => uni.showToast({ title: "读取失败", icon: "none" }));
        } else {
          // chooseFile 返回 File 对象（某些环境）
          const reader = new FileReader();
          reader.onload = () => mergeCSV(reader.result);
          reader.onerror = () => uni.showToast({ title: "读取失败", icon: "none" });
          reader.readAsText(f, "utf-8");
        }
      },
    });
    return;
  }
  // 无 chooseFile 且非 H5（部分 App 基座/小程序）：没有文件选择入口，防 document 未定义崩溃
  if (typeof document === "undefined") {
    uni.showModal({
      title: "暂不支持选文件",
      content: "当前运行环境不支持选择文件，请改用「从剪贴板粘贴」导入",
      showCancel: false,
    });
    return;
  }
  // H5：原生文件输入框选 CSV
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".csv,text/csv,application/csv";
  input.onchange = (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => mergeCSV(reader.result);
    reader.onerror = () => uni.showToast({ title: "读取失败", icon: "none" });
    reader.readAsText(file, "utf-8");
  };
  input.click();
}

// 粘贴导入：改用自定义弹层。原 uni.showModal({editable}) 在文本很长时会把
// 输入框撑高、把按钮挤出屏幕，导致无法点击「确定」。
const pasteOpen = ref(false);
const pasteText = ref("");

function pasteCSV() {
  pasteText.value = "";
  pasteOpen.value = true;
}

function confirmPaste() {
  const text = pasteText.value;
  if (!text || !text.trim()) {
    uni.showToast({ title: "请先粘贴内容", icon: "none" });
    return;
  }
  pasteOpen.value = false;
  mergeCSV(text);
}

/* ---------- 网页版（H5）摄像头扫码 ---------- */
const webScanOpen = ref(false);
const webScanTip = ref("");
let scanStream = null;
let scanRaf = null;
let scanVideoEl = null;
let jsqrLoading = null;

// 动态加载 jsQR：放在 static/vendor，避免打包器处理 UMD 的差异
function loadJsQR() {
  if (typeof window !== "undefined" && window.jsQR) return Promise.resolve(window.jsQR);
  if (jsqrLoading) return jsqrLoading;
  jsqrLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/static/vendor/jsqr.js";
    s.onload = () => (window.jsQR ? resolve(window.jsQR) : reject(new Error("jsQR 加载异常")));
    s.onerror = () => reject(new Error("jsQR 加载失败"));
    document.head.appendChild(s);
  });
  return jsqrLoading;
}

async function startWebScan() {
  // #ifdef H5
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    uni.showModal({
      title: "无法使用摄像头",
      content:
        "当前浏览器不支持调用摄像头。请用手机系统相机或微信「扫一扫」直接扫对方屏幕上的二维码（会打开网页版自动导入），也可以让对方复制二维码链接发给你，用「从剪贴板粘贴」导入。",
      showCancel: false,
    });
    return;
  }
  webScanOpen.value = true;
  webScanTip.value = "正在启动摄像头…";
  await nextTick();
  const host = document.getElementById("web-scan-host");
  if (!host) return;
  try {
    // 某些环境（无摄像头、浏览器限制）getUserMedia 会一直挂起不 reject，
    // 必须加超时，否则界面永久卡在「正在启动摄像头…」。
    const stream = await Promise.race([
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("__TIMEOUT__")), 8000)),
    ]);
    scanStream = stream;
    const video = document.createElement("video");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.muted = true;
    video.autoplay = true;
    video.style.cssText = "position:relative;z-index:1;width:100%;height:100%;object-fit:cover;display:block;";
    host.appendChild(video);
    scanVideoEl = video;
    video.srcObject = stream;
    try { await video.play(); } catch (e) {}
    const jsQR = await loadJsQR();
    webScanTip.value = "把二维码放进框内，保持稳定即可自动识别";
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const tick = () => {
      if (!webScanOpen.value || !scanVideoEl) return;
      try {
        const v = scanVideoEl;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          const w = v.videoWidth, h = v.videoHeight;
          if (w && h) {
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(v, 0, 0, w, h);
            const img = ctx.getImageData(0, 0, w, h);
            const code = jsQR(img.data, w, h, { inversionAttempts: "dontInvert" });
            if (code && code.data) {
              const text = code.data;
              stopWebScan();
              if (!handleImportText(text)) {
                uni.showModal({
                  title: "无法识别",
                  content: "这个二维码不是随手记的账本码。",
                  showCancel: false,
                });
              }
              return;
            }
          }
        }
      } catch (e) {}
      scanRaf = requestAnimationFrame(tick);
    };
    scanRaf = requestAnimationFrame(tick);
  } catch (e) {
    stopWebScan();
    const msg = String((e && e.message) || e);
    uni.showModal({
      title: "无法打开摄像头",
      content: /__TIMEOUT__/.test(msg)
        ? "摄像头启动超时（设备可能没有可用摄像头）。请用手机系统相机或微信「扫一扫」直接扫对方屏幕上的二维码，或改用「从剪贴板粘贴」。"
        : /NotAllowed|Permission|denied/i.test(msg)
          ? "摄像头权限被拒绝。请在浏览器地址栏允许摄像头权限后重试，或改用「从剪贴板粘贴」。"
          : "当前环境无法调用摄像头（微信内置浏览器可能限制）。请用手机系统相机或微信「扫一扫」直接扫对方屏幕上的二维码，或改用「从剪贴板粘贴」。",
      showCancel: false,
    });
  }
  // #endif
  // #ifndef H5
  uni.showToast({ title: "当前端请用相机扫码", icon: "none" });
  // #endif
}

function stopWebScan() {
  webScanOpen.value = false;
  if (scanRaf) {
    try { cancelAnimationFrame(scanRaf); } catch (e) {}
    scanRaf = null;
  }
  if (scanStream) {
    try { scanStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    scanStream = null;
  }
  if (scanVideoEl) {
    try {
      scanVideoEl.pause();
      scanVideoEl.srcObject = null;
      scanVideoEl.remove();
    } catch (e) {}
    scanVideoEl = null;
  }
}

// 多张码分片暂存：{ month|total -> { rows: [], got: Set(分片号) } }
// 大账本导出的二维码会拆成多张，对方需要逐张扫，集齐后一次性合并。
let chunkSession = null;

function resetChunkSession() {
  chunkSession = null;
}

// 统一入口：二维码链接 / 数据码 / CSV 文本 都能识别
// 分片码（SJQ2）会累积到 chunkSession，集齐后才弹合并面板
function handleImportText(text) {
  const payload = extractPayload(text);
  if (payload) {
    const decoded = decodeMonthPayload(payload);
    if (decoded && decoded.rows.length) {
      if (decoded.chunk && decoded.chunk.total > 1) {
        return handleChunkScan(decoded);
      }
      resetChunkSession();
      showImportPreview(decoded.rows, decoded.month);
      return true;
    }
  }
  const rows = parseEntriesCSV(text);
  if (rows.length) {
    resetChunkSession();
    showImportPreview(rows, "");
    return true;
  }
  return false;
}

// 处理一张分片：累加已扫账单，集齐全部后弹出合并面板
function handleChunkScan(decoded) {
  const { month, rows, chunk } = decoded;
  const key = month + "|" + chunk.total;
  if (!chunkSession || chunkSession.key !== key) {
    chunkSession = { key, month, total: chunk.total, rows: [], got: new Set() };
  }
  if (chunkSession.got.has(chunk.index)) {
    uni.showToast({ title: `第 ${chunk.index} 张已扫过`, icon: "none" });
  } else {
    chunkSession.got.add(chunk.index);
    chunkSession.rows.push(...rows);
  }
  const got = chunkSession.got.size;
  const total = chunkSession.total;
  if (got < total) {
    // 未集齐：提示还剩几张，并直接继续扫下一张（安卓用同一扫码框连续扫很顺手）
    uni.showModal({
      title: `已扫第 ${chunk.index} 张`,
      content: `${fullMonthLabel(month)}账本共 ${total} 张码，已扫 ${got} 张，还差 ${total - got} 张。\n点「继续扫码」扫下一张；扫完最后一张会自动弹出合并确认。`,
      confirmText: "继续扫码",
      cancelText: "稍后再扫",
      success: (res) => {
        if (res.confirm) scanImport();
        else resetChunkSession();
      },
    });
    return true;
  }
  // 集齐：合并所有分片
  const all = chunkSession.rows;
  resetChunkSession();
  uni.showToast({ title: `${total} 张码已扫完`, icon: "none" });
  showImportPreview(all, month);
  return true;
}

// 解析后按月汇总，弹出"选择月份合并"面板（CSV / 扫码 / 链接共用）
function mergeCSV(text) {
  if (!handleImportText(text)) {
    uni.showModal({
      title: "导入失败",
      content: "没有识别到可导入的账单（支持 CSV 文本、二维码链接、数据码）",
      showCancel: false,
    });
  }
}

function showImportPreview(rows, preferMonth) {
  importAllRows = rows;
  const byMonth = new Map();
  for (const r of rows) {
    const m = r.entryDate.slice(0, 7);
    const item = byMonth.get(m) || { month: m, count: 0, expense: 0, income: 0 };
    item.count++;
    if (r.type === "expense") item.expense += r.amount;
    else item.income += r.amount;
    byMonth.set(m, item);
  }
  importMonths.value = [...byMonth.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
  const cur = today().slice(0, 7);
  // 二维码自带月份优先，其次当月，最后取最新月份
  importPickMonth.value =
    preferMonth && byMonth.has(preferMonth) ? preferMonth : byMonth.has(cur) ? cur : importMonths.value[0].month;
  importOpen.value = true;
}

// 合并所选月份的账单：分类/账户/记账人按名称匹配本机项；
// 未匹配时分类归"其他/其他收入"、账户归第一个、记账人归"我"
function confirmImport() {
  const month = importPickMonth.value;
  const rows = importAllRows.filter((r) => r.entryDate.startsWith(month));
  const me = s.families.find((f) => f.isSelf) ?? s.families[0];
  let unmatchedMember = 0;
  let unmatchedCategory = 0;
  const mapped = rows.map((r) => {
    // CSV 带分类/账户列：按名称+类型匹配（二维码数据码不含这两列，走兜底）
    const catByName = r.category ? s.categories.find((c) => c.type === r.type && c.name === r.category) : null;
    if (r.category && !catByName) unmatchedCategory++;
    const target =
      catByName ??
      s.categories.find((c) => c.type === r.type && (r.type === "income" ? c.name === "其他收入" : c.name === "其他")) ??
      s.categories.find((c) => c.type === r.type);
    const fam = r.member ? s.families.find((f) => f.name === r.member) : null;
    if (r.member && !fam) unmatchedMember++;
    const acc = r.account ? s.accounts.find((a) => a.name === r.account) : null;
    return {
      ...r,
      categoryId: target ? target.id : 0,
      accountId: acc ? acc.id : s.accounts[0] ? s.accounts[0].id : 0,
      familyId: fam ? fam.id : me ? me.id : 1,
    };
  });
  const result = s.importEntries(mapped);
  importOpen.value = false;
  uni.showModal({
    title: "合并完成",
    content:
      `${fullMonthLabel(month)}：新增 ${result.inserted} 笔` +
      `${result.duplicates ? `，跳过重复 ${result.duplicates} 笔` : ""}` +
      `${unmatchedCategory ? `\n${unmatchedCategory} 笔分类未匹配，已归入"其他"` : ""}` +
      `${unmatchedMember ? `\n${unmatchedMember} 笔记账人未匹配，已归入"我"` : ""}`,
    showCancel: false,
  });
}

/* ---------- 扫码链接自动导入 ---------- */
// 链接形如 https://站点/#/pages/mine/mine?imps=<数据码>
// 对方用手机相机/微信扫二维码 → 打开本应用 → 自动弹出合并确认
let lastHashImps = "";
function consumeHashImps() {
  // #ifdef H5
  const hash = window.location.hash || "";
  const qi = hash.indexOf("?imps=");
  if (qi < 0) return;
  const raw = hash.slice(qi + 6);
  if (raw === lastHashImps) return; // 同一张码不重复处理
  lastHashImps = raw;
  // 清掉地址栏参数，避免刷新页面时重复弹出
  window.history.replaceState(null, "", window.location.pathname + window.location.search + hash.slice(0, qi));
  if (!handleImportText(raw)) {
    uni.showModal({ title: "导入失败", content: "二维码数据无效，请让对方重新生成", showCancel: false });
  }
  // #endif
}

onLoad((options) => {
  // H5 首屏：参数在 options 里；多张码后续扫码走 hashchange
  if (options && options.imps) {
    lastHashImps = options.imps;
    const ok = handleImportText(options.imps);
    if (!ok) {
      uni.showModal({ title: "导入失败", content: "二维码数据无效，请让对方重新生成", showCancel: false });
    }
    // #ifdef H5
    const hash = window.location.hash || "";
    const qi = hash.indexOf("?");
    if (qi >= 0) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + hash.slice(0, qi));
    }
    // #endif
  }
  // #ifdef H5
  // 多张码：扫第二张起是新的 hash 链接，页面不会重新 onLoad，改为监听 hashchange
  window.addEventListener("hashchange", consumeHashImps);
  // #endif
});

onUnload(() => {
  // #ifdef H5
  window.removeEventListener("hashchange", consumeHashImps);
  // #endif
  stopWebScan(); // 离开页面务必释放摄像头
  resetChunkSession();
});

// 安卓 App 直达码（suishouji://import?d=...）唤起后：App.vue 暂存数据码并切到本页，这里消费
onShow(() => {
  const pending = consumePendingPayload();
  if (pending) handleImportText(pending);
});
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--c-bg);
  padding-top: var(--status-bar-height);
}
.center {
  flex: 1;
  background: var(--c-bg);
}
.scroll {
  flex: 1;
  min-height: 0;
}
.scroll-inner {
  padding: 36rpx 36rpx 60rpx;
}
.head {
  padding: 24rpx 0;
  display: flex;
  flex-direction: column;
}
.title {
  font-size: 44rpx;
  font-weight: 800;
}
.sub {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.profile {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 28rpx;
  padding: 36rpx;
}
.avatar {
  width: 112rpx;
  height: 112rpx;
  border-radius: 56rpx;
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar-text {
  font-size: 44rpx;
  font-weight: 800;
  color: #ffffff;
}
.profile-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.profile-name {
  font-size: 34rpx;
  font-weight: 700;
}
.profile-sub {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-top: 6rpx;
}
.profile-stats {
  display: flex;
  flex-direction: row;
  gap: 36rpx;
  margin-top: 18rpx;
}
.ps {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ps-val {
  font-size: 30rpx;
  font-weight: 800;
}
.ps-label {
  font-size: 20rpx;
  color: var(--c-ink3);
}
.db-note {
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  background: var(--c-pill);
  border: 1rpx solid var(--c-pill-line);
  border-radius: 32rpx;
  padding: 26rpx;
  margin-bottom: 32rpx;
}
.db-note-ico {
  width: 60rpx;
  height: 60rpx;
  border-radius: 18rpx;
  background: var(--c-pill-line);
  display: flex;
  align-items: center;
  justify-content: center;
}
.db-note-ico-char {
  color: var(--c-primary);
  font-size: 26rpx;
  font-weight: 700;
}
.db-note-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.db-note-title {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--c-brand-deep);
}
.db-note-sub {
  font-size: 22rpx;
  color: var(--c-ink2);
  margin-top: 6rpx;
  line-height: 34rpx;
}
.menu {
  padding: 12rpx;
}
.footer {
  text-align: center;
  font-size: 22rpx;
  color: var(--c-ink3);
  padding: 20rpx 0;
  display: block;
}
.overlay {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.backdrop {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: var(--c-backdrop);
}
.sheet {
  position: relative;
  background: var(--c-card);
  border-radius: 52rpx 52rpx 0 0;
  padding: 20rpx 40rpx 24rpx;
  max-height: 90%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
}
.sheet-tall {
  max-height: 90%;
}
.sheet-scroll {
  flex: 1;
  min-height: 0;
}
.handle {
  width: 80rpx;
  height: 8rpx;
  border-radius: 8rpx;
  background: var(--c-input-line);
  align-self: center;
  margin-bottom: 24rpx;
}
.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
  text-align: center;
  margin-bottom: 28rpx;
  display: block;
}
.tip-box {
  background: var(--c-input);
  border-radius: 26rpx;
  padding: 22rpx;
  margin-bottom: 28rpx;
}
.tip-text {
  font-size: 24rpx;
  color: var(--c-ink2);
  line-height: 38rpx;
}
.tip-bold {
  color: var(--c-primary);
}
.fam-list {
  margin-bottom: 28rpx;
}
.fam {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 24rpx;
  background: var(--c-input);
  border-radius: 28rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}
.fam-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fam-avatar-text {
  font-size: 32rpx;
  font-weight: 800;
  color: #ffffff;
}
.fam-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.fam-name {
  font-size: 28rpx;
  font-weight: 700;
}
.fam-rel {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.fam-del {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30rpx;
  background: var(--c-danger-bg);
  display: flex;
  align-items: center;
  justify-content: center;
}
.fam-del-text {
  color: var(--c-danger);
  font-size: 30rpx;
}
.fam-del-green {
  background: var(--c-pill);
}
.fam-del-green-text {
  color: var(--c-primary);
  font-size: 24rpx;
  font-weight: 700;
}
.add-btn {
  border: 3rpx dashed var(--c-pill-line);
  border-radius: 28rpx;
  padding: 26rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  margin-bottom: 20rpx;
}
.add-btn-pressed {
  background: var(--c-input);
}
.add-btn-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-ink2);
}
.field-label {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-bottom: 14rpx;
  font-weight: 600;
}
.input {
  border: 3rpx solid var(--c-input-line);
  border-radius: 26rpx;
  background: var(--c-input);
  padding: 24rpx;
  font-size: 28rpx;
  margin-bottom: 32rpx;
  color: var(--c-ink);
}
.chips {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 32rpx;
}
.chip {
  padding: 16rpx 28rpx;
  border-radius: 99rpx;
  background: var(--c-pill);
  border: 3rpx solid transparent;
}
.chip-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.chip-text {
  font-size: 26rpx;
  color: var(--c-ink2);
}
.chip-text-sel {
  color: var(--c-primary);
  font-weight: 700;
}
.color-row {
  display: flex;
  flex-direction: row;
  gap: 18rpx;
  margin-bottom: 32rpx;
}
.color-dot {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30rpx;
  border: 6rpx solid transparent;
}
.color-dot-sel {
  border-color: var(--c-ink);
  transform: scale(1.1);
}
.save-btn {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-radius: 30rpx;
  padding: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.btn-pressed {
  opacity: 0.9;
}
.save-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
.cat-form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}
.cat-input {
  flex: 1;
  margin-bottom: 0;
}
.cat-save {
  flex-shrink: 0;
  height: 84rpx;
  padding: 0 36rpx;
}
.secondary-btn {
  border: 3rpx solid var(--c-input-line);
  border-radius: 30rpx;
  padding: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--c-card);
  margin-top: 20rpx;
}
.secondary-btn-text {
  font-size: 28rpx;
  font-weight: 600;
  color: var(--c-ink);
}
.type-switch {
  display: flex;
  flex-direction: row;
  background: var(--c-pill);
  border-radius: 24rpx;
  padding: 6rpx;
  margin-bottom: 28rpx;
}
.type-btn {
  flex: 1;
  padding: 18rpx 0;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.type-btn-exp,
.type-btn-inc {
  background: var(--c-card);
  box-shadow: 0 4rpx 12rpx var(--c-shadow-card);
}
.type-text {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--c-ink2);
}
.type-text-exp {
  color: var(--c-ink);
}
.type-text-inc {
  color: var(--c-income);
}
.sheet-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.log-title {
  flex: 1;
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
}
.close-btn {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30rpx;
  background: var(--c-pill);
  display: flex;
  align-items: center;
  justify-content: center;
}
.close-btn-pressed {
  background: var(--c-key-press);
}
.close-icon {
  font-size: 40rpx;
  color: var(--c-ink2);
  line-height: 40rpx;
  margin-top: -4rpx;
}
.log-item {
  background: var(--c-input);
  border-radius: 24rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 16rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.log-top {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.log-time {
  font-size: 20rpx;
  color: var(--c-ink3);
}
.log-source {
  background: var(--c-danger);
  border-radius: 99rpx;
  padding: 2rpx 16rpx;
}
.log-source-text {
  font-size: 20rpx;
  font-weight: 600;
  color: #ffffff;
}
.log-msg {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-ink);
  word-break: break-all;
}
.log-stack {
  font-size: 20rpx;
  color: var(--c-ink3);
  word-break: break-all;
  line-height: 30rpx;
}
.clear-btn {
  border: 3rpx dashed var(--c-pill-line);
  border-radius: 28rpx;
  padding: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 12rpx;
}
.clear-btn-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-danger);
}
.picker-box {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  border: 3rpx solid var(--c-input-line);
  border-radius: 26rpx;
  background: var(--c-input);
  padding: 26rpx;
  margin-bottom: 24rpx;
}
.picker-text {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--c-ink);
}
.chevron {
  font-size: 32rpx;
  color: var(--c-ink3);
}
.stat-box {
  background: var(--c-pill);
  border: 1rpx solid var(--c-pill-line);
  border-radius: 26rpx;
  padding: 22rpx;
  margin-bottom: 28rpx;
}
.stat-text {
  font-size: 24rpx;
  color: var(--c-ink2);
  line-height: 36rpx;
}
.field-tip {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin: 0 0 20rpx;
  line-height: 34rpx;
  display: block;
}

/* ===== 粘贴导入弹层（长文本可用） ===== */
.paste-sheet {
  display: flex;
  flex-direction: column;
  max-height: 84vh;
}
.paste-area {
  width: 100%;
  box-sizing: border-box;
  height: 340rpx;
  max-height: 44vh;
  background: var(--c-input);
  border: 1rpx solid var(--c-input-line);
  border-radius: 24rpx;
  padding: 24rpx;
  font-size: 24rpx;
  line-height: 1.6;
  color: var(--c-ink);
}
.paste-ph {
  color: var(--c-ink3);
}
.paste-meta {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin: 14rpx 4rpx 0;
}
.paste-count {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.paste-hint {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.paste-actions {
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  margin-top: 24rpx;
}
.paste-btn {
  flex: 1;
}

/* ===== 网页版摄像头扫码 ===== */
.scan-sheet {
  max-height: 88vh;
}
.scan-stage {
  position: relative;
  width: 100%;
  height: 560rpx;
  background: #000000;
  border-radius: 24rpx;
  overflow: hidden;
}
.scan-frame {
  position: absolute;
  z-index: 2;
  left: 50%;
  top: 50%;
  width: 400rpx;
  height: 400rpx;
  margin-left: -200rpx;
  margin-top: -200rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.9);
  border-radius: 24rpx;
  box-shadow: 0 0 0 3000rpx rgba(0, 0, 0, 0.28);
  pointer-events: none;
}

/* ===== 二维码全屏放大 ===== */
.qr-full {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20rpx;
}
.qr-full-img {
  width: 94vw;
  max-width: 94vw;
}
.qr-full-tip {
  margin-top: 20rpx;
  font-size: 24rpx;
  color: #8a84a3;
}
.month-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
  background: var(--c-input);
  border: 3rpx solid transparent;
  border-radius: 26rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}
.month-item-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.mi-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.mi-month {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--c-ink);
}
.mi-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.mi-check {
  width: 44rpx;
  height: 44rpx;
  border-radius: 22rpx;
  border: 3rpx solid var(--c-input-line);
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.mi-check-sel {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-color: var(--c-primary);
}
.mi-check-text {
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 700;
}
.qr-wrap {
  display: flex;
  flex-direction: row;
  justify-content: center;
  padding: 8rpx 0 20rpx;
}
.qr-tabs {
  display: flex;
  flex-direction: row;
  background: var(--c-pill);
  border-radius: 24rpx;
  padding: 6rpx;
  margin-bottom: 24rpx;
}
.qr-tab {
  flex: 1;
  padding: 16rpx 0;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.qr-tab-sel {
  background: var(--c-card);
  box-shadow: 0 4rpx 12rpx var(--c-shadow-card);
}
.qr-tab-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-ink2);
}
.qr-tab-text-sel {
  color: var(--c-primary);
}
.qr-img {
  width: 100%;
  max-width: 640rpx;
  height: auto;
  background: var(--c-qr-bg);
}
.qr-canvas {
  width: 640rpx;
  height: 640rpx;
  background: var(--c-qr-bg);
}
.qr-pager {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin: 20rpx 0 8rpx;
}
.qr-pager-btn {
  padding: 12rpx 28rpx;
  border-radius: 99rpx;
  background: var(--c-pill);
  border: 1rpx solid var(--c-pill-line);
}
.qr-pager-btn-off {
  opacity: 0.35;
}
.qr-pager-text {
  font-size: 24rpx;
  font-weight: 600;
  color: var(--c-primary);
}
.qr-pager-idx {
  flex: 1;
  text-align: center;
  font-size: 24rpx;
  font-weight: 700;
  color: var(--c-ink);
}
.qr-stat {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: var(--c-ink2);
  margin-bottom: 12rpx;
}
.qr-hint {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-bottom: 12rpx;
}
.qr-warn {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: var(--c-warn);
  margin-bottom: 12rpx;
}
</style>

"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const utils_date = require("../../utils/date.js");
const utils_current = require("../../utils/current.js");
const _sfc_main = {
  data() {
    return {
      list: [],
      page: 1,
      pageSize: 20,
      hasMore: true,
      loading: false,
      refreshing: false
    };
  },
  onShow() {
    if (!utils_auth.requireLogin({ onCancel: () => common_vendor.index.switchTab({ url: "/pages/index/index" }) }))
      return;
    this.page = 1;
    this.hasMore = true;
    this.loadList(true);
  },
  onPullDownRefresh() {
    this.page = 1;
    this.hasMore = true;
    this.refreshing = true;
    this.loadList(true).then(() => {
      this.refreshing = false;
    });
  },
  onReachBottom() {
    if (this.hasMore && !this.loading) {
      this.loadList(false);
    }
  },
  methods: {
    formatDateCn: utils_date.formatDateCn,
    async loadList(reset) {
      if (this.loading)
        return;
      this.loading = true;
      try {
        const data = await utils_api.callCloud("message-list", {
          page: this.page,
          pageSize: this.pageSize
        });
        const arr = reset ? data.list : this.list.concat(data.list);
        this.list = arr;
        this.hasMore = data.hasMore;
        if (data.hasMore)
          this.page++;
      } catch (e) {
        if (e.message)
          this.$toast(e.message);
      } finally {
        this.loading = false;
      }
    },
    onTap(item) {
      if (item.isLocked) {
        this.$toast(item.unlockDateStr + " 解锁");
        return;
      }
      utils_current.setCurrentMessage(item);
      common_vendor.index.navigateTo({ url: "/pages/detail/detail" });
    }
  }
};
if (!Array) {
  const _easycom_app_dialog2 = common_vendor.resolveComponent("app-dialog");
  _easycom_app_dialog2();
}
const _easycom_app_dialog = () => "../../components/app-dialog/app-dialog.js";
if (!Math) {
  _easycom_app_dialog();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.list.length === 0 && !$data.loading
  }, $data.list.length === 0 && !$data.loading ? {} : common_vendor.e({
    b: common_vendor.f($data.list, (item, k0, i0) => {
      return common_vendor.e({
        a: common_vendor.t($options.formatDateCn(item.date)),
        b: common_vendor.t(item.type === "audio" ? "语音" : item.type === "video" ? "视频" : "文字"),
        c: common_vendor.n(item.type),
        d: item.isLocked
      }, item.isLocked ? {
        e: common_vendor.t(item.unlockDateStr)
      } : item.type === "text" ? {
        g: common_vendor.t(item.content)
      } : item.type === "video" ? {
        i: common_vendor.t(item.videoDuration)
      } : {
        j: common_vendor.t(item.audioDuration)
      }, {
        f: item.type === "text",
        h: item.type === "video",
        k: item.id,
        l: item.isLocked ? 1 : "",
        m: common_vendor.o(($event) => $options.onTap(item), item.id)
      });
    }),
    c: $data.loading
  }, $data.loading ? {} : !$data.hasMore && $data.list.length > 0 ? {} : {}, {
    d: !$data.hasMore && $data.list.length > 0,
    e: $data.refreshing,
    f: common_vendor.o((...args) => _ctx.onPullDownRefresh && _ctx.onPullDownRefresh(...args), "6b"),
    g: common_vendor.o((...args) => _ctx.onReachBottom && _ctx.onReachBottom(...args), "da")
  }));
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-2b993690"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/timeline/timeline.js.map

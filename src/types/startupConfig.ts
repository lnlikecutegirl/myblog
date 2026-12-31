/**
 * 开机动画（Galgame 风格 Title Screen）配置类型
 * 具体数值在 src/config/startupConfig.ts 中修改
 */
export type StartupConfig = {
	enable: boolean; // 是否启用开机动画
	logoText: string; // 屏幕中央的站点标题文字
	logoSubText: string; // 标题下方的英文副标题，留空则不显示
	minDuration: number; // 最短显示时长（毫秒），到点前不会出现「点击进入」
	maxDuration: number; // 最长显示时长（毫秒），到点后自动淡出放行，避免卡死
	oncePerSession: boolean; // 是否每个浏览器 session 只播放一次
	showSkip: boolean; // 是否显示「跳过」按钮
	tips: string[]; // 进度条下方的加载提示文案（随机轮换）
};

import type { StartupConfig } from "@/types/startupConfig";

// 开机动画配置 - Galgame 风格 Title Screen，进入站点时播放一次后进入首页
// 只改这一个文件即可调整开关、标题文字、时长、跳过按钮与加载文案
export const startupConfig: StartupConfig = {
	// 是否启用开机动画（false 时组件不渲染任何 DOM）
	enable: true,

	// 屏幕中央的站点标题文字
	logoText: "来年的小站",

	// 标题下方的英文副标题，留空则不显示
	logoSubText: "LIKE CUTE GIRL",

	// 最短显示时长（毫秒）：到点前进度条不会走满，「点击进入」也不会出现
	minDuration: 1500,

	// 最长显示时长（毫秒）：到点后无论是否点击都会自动淡出放行，避免卡死
	maxDuration: 6000,

	// 是否每个浏览器 session 只播放一次（关掉浏览器重开会重新播放）
	oncePerSession: true,

	// 是否显示右上角「跳过」按钮
	showSkip: true,

	// 进度条下方的加载提示文案，随机轮换显示
	tips: [
		"正在加载…",
		"Initializing…",
		"Loading assets…",
		"正在唤醒小站…",
		"Connecting to the garden…",
	],
};

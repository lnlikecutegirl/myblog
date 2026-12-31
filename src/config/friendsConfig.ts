import type { FriendLink, FriendsPageConfig } from "../types/friendsConfig";

// 可以在src/content/spec/friends.md中编写友链页面下方的自定义内容

// 友链页面配置
export const friendsPageConfig: FriendsPageConfig = {
	// 页面标题，如果留空则使用 i18n 中的翻译
	title: "",

	// 页面描述文本，如果留空则使用 i18n 中的翻译
	description: "",

	// 是否显示底部自定义内容（friends.mdx 中的内容）
	showCustomContent: true,

	// 是否显示评论区，需要先在commentConfig.ts启用评论系统
	showComment: true,

	// 是否开启随机排序配置，如果开启，就会忽略权重，构建时进行一次随机排序
	randomizeSort: false,
};

// ── 如何新增友链 ────────────────────────────────────────
// 1. 在下面的 friendsConfig 数组中追加一个对象，可复制文末的模板取消注释后修改；
// 2. 必填字段：title（站点名）、imgurl（头像直链）、desc（一句话简介）、
//    siteurl（站点地址，需带 https://）、weight（排序权重，越大越靠前）、enabled（是否展示）；
// 3. 可选字段：tags（标签数组，会自动生成页面顶部的标签筛选按钮）、
//    group（分组名，仅用于卡片标注，例如"友邻"）、status（"ok" | "unknown"，在头像右下角显示状态点）；
// 4. 保存后重新构建即可生效，无需改动任何页面代码。
// ───────────────────────────────────────────────────────
export const friendsConfig: FriendLink[] = [
	// 示例条目（把真实友链填进来后取消注释即可显示）：
	// {
	// 	title: "朋友的站点名",
	// 	imgurl: "https://example.com/avatar.png",
	// 	desc: "一句话描述朋友的站点",
	// 	siteurl: "https://example.com",
	// 	tags: ["Blog"], // 标签，决定顶部的筛选按钮
	// 	group: "友邻", // 分组名（可选）
	// 	status: "ok", // 友链状态（可选）：ok 显示绿色状态点，unknown 显示灰色
	// 	weight: 10, // 权重，数字越大排序越靠前
	// 	enabled: true, // 是否启用
	// },
];

// 获取启用的友链并进行排序
export const getEnabledFriends = (): FriendLink[] => {
	const friends = friendsConfig.filter((friend) => friend.enabled);

	if (friendsPageConfig.randomizeSort) {
		return friends.sort(() => Math.random() - 0.5);
	}

	return friends.sort((a, b) => b.weight - a.weight);
};

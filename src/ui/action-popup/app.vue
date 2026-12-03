<script setup lang="ts">
import SettingItem from "@/components/SettingItem.vue"
const router = useRouter()
// if on streaming page open settings for page
const query = { active: true, currentWindow: true }
function callback(tabs: Array<{ url?: string }>) {
	const currentUrl = tabs?.[0]?.url || ""
	const isPrimeVideo = /.amazon.|.primevideo./i.test(currentUrl)
	const isNetflix = /.netflix./i.test(currentUrl)
	// const isDisney = /.disneyplus.|.starplus.|.hotstar./i.test(currentUrl)
	const isCrunchyroll = /.crunchyroll./i.test(currentUrl)
	// const isHBO = /max/i.test(currentUrl);
	if (isPrimeVideo) router.push("/action-popup/Amazon")
	else if (isNetflix) router.push("/action-popup/Netflix")
	// else if (isDisney) router.push("/action-popup/Disney")
	else if (isCrunchyroll) router.push("/action-popup/Crunchyroll")
	else router.push("/action-popup/SharedOptions")
	// else if (isHBO) Menu("HBO");
}
const isMobile = /mobile|streamingEnhanced/i.test(navigator.userAgent)
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)
browser.tabs.query(query).then(callback)
</script>

<template>
	<div class="w-[470px] max-w-[470px] h-fit max-h-[700px]">
		<AppHeader />
		<div class="px-3 pt-1 pb-3">
			<div
				v-if="isMobile"
				class="setting-group mb-3"
			>
				<SettingItem
					v-model="settings.Video.userAgent"
					:title="$t('userAgentSwitch')"
					compact
				/>
			</div>
			<RouterView />
		</div>
	</div>
</template>

<style>
@import "@/assets/base.css";

/* otherwise chrome never shrinks the popup again after a taller page */
html,
body,
#app {
	min-height: 0;
}

h1 {
	@apply text-lg;
}
.page-title {
	@apply mb-2 gap-3;
}
</style>

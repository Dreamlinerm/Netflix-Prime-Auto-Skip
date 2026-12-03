<script setup lang="ts">
import SettingItem from "@/components/SettingItem.vue"
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)
const optionalSettings = computed({
	get: () => settings.value.Amazon.filterPaid && settings.value.Video.showYear,
	set: (value) => {
		settings.value.Amazon.filterPaid = value
		settings.value.Video.showYear = value
	},
})
</script>

<template>
	<div class="w-full h-full flex flex-col justify-center items-center text-center md:my-12">
		<h1>{{ $t("installPageTitle") }}</h1>
		<p class="text-2xl">
			{{ $t("installThanks") }}
			<br />
			{{ $t("installTurnOnOptional") }}
			<Switch
				v-model="optionalSettings"
				class="ml-auto"
			></Switch>
			<br />
			<span class="flex flex-row justify-center items-center">
				{{ $t("switchLanguage") }}
				<LocaleSwitch />
			</span>
		</p>
	</div>
	<OptionalPermission />
	<section class="setting-group mt-5">
		<SettingItem
			v-model="settings.Amazon.filterPaid"
			:title="$t('filterPaidSwitch')"
			:description="$t('defaultfilterPaidDescription')"
		/>
		<SettingItem
			v-model="settings.Video.showYear"
			:title="$t('showYearSwitch')"
			:description="$t('showYearDescription')"
		/>
		<SettingItem
			v-model="settings.Video.epilepsy"
			:title="$t('epilepsySwitch')"
			:description="$t('epilepsyDescription')"
		/>
	</section>
</template>

<script setup lang="ts">
import SettingLabel from "@/components/SettingLabel.vue"
// compact: description as tooltip (popup), otherwise below the title (options page)
defineProps<{ title: string; description?: string; compact?: boolean }>()
const model = defineModel<boolean>()
</script>

<template>
	<div
		class="setting-item"
		:class="{ compact }"
	>
		<div class="min-w-0">
			<SettingLabel
				:title="title"
				:help="compact ? description : undefined"
			/>
			<p
				v-if="description && !compact"
				class="mt-1 text-sm leading-relaxed text-base-content/65"
			>
				{{ description }}
			</p>
		</div>
		<slot>
			<Switch
				v-model="model"
				:label="title"
			/>
		</slot>
	</div>
</template>

<style scoped>
@reference "@/assets/base.css";

.setting-item {
	@apply flex items-center justify-between gap-6 px-5 py-4;
}
.setting-item.compact {
	@apply min-h-9 gap-3 px-3.5 py-1.5;
}
</style>

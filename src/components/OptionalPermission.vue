<script lang="ts" setup>
// compact is the smaller variant for the popup
defineProps<{ compact?: boolean }>()
const optionalPermissions = ["tabs"] as const
const unsetPermissions: Ref<Array<(typeof optionalPermissions)[number]>> = ref([])
checkOptionalPermissions()
async function checkOptionalPermissions() {
	for (const permission of optionalPermissions) {
		const result = await browser.permissions.contains({ permissions: [permission] })
		if (!result) unsetPermissions.value.push(permission)
	}
}

async function requestUnsetPermissions() {
	unsetPermissions.value.forEach(async (permission) => {
		const result = await browser.permissions.request({ permissions: [permission] })
		if (result) unsetPermissions.value = unsetPermissions.value.filter((p) => p !== permission)
	})
}
</script>
<template>
	<section
		v-if="unsetPermissions.length > 0"
		class="flex items-center justify-between rounded-2xl border border-error/40 bg-error/10"
		:class="compact ? 'gap-3 px-3 py-1.5' : 'gap-6 px-5 py-4'"
	>
		<div class="min-w-0">
			<h2 class="text-sm font-medium">{{ $t("missingPermission") }}</h2>
			<p
				v-for="permission in unsetPermissions"
				:key="permission"
				class="text-base-content/65"
				:class="compact ? 'text-xs leading-tight' : 'mt-1 text-sm leading-relaxed'"
			>
				<code class="mr-1 rounded bg-base-content/10 px-1.5 py-0.5 text-xs text-base-content">{{ permission }}</code>
				{{ $t(permission + "Permission") }}
			</p>
		</div>
		<button
			class="btn btn-error shrink-0 rounded-xl"
			:class="{ 'btn-sm': compact }"
			@click="requestUnsetPermissions"
		>
			{{ $t("addPermissionButton") }}
		</button>
	</section>
</template>

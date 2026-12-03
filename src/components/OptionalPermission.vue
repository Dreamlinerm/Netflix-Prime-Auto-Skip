<script lang="ts" setup>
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
		class="flex items-center justify-between gap-6 rounded-2xl border border-error/40 bg-error/10 px-5 py-4"
	>
		<div class="min-w-0">
			<h2 class="text-sm font-medium">{{ $t("missingPermission") }}</h2>
			<p
				v-for="permission in unsetPermissions"
				:key="permission"
				class="mt-1 text-sm leading-relaxed text-base-content/65"
			>
				<code class="mr-1 rounded bg-base-content/10 px-1.5 py-0.5 text-xs text-base-content">{{ permission }}</code>
				{{ $t(permission + "Permission") }}
			</p>
		</div>
		<button
			class="btn btn-error shrink-0 rounded-xl"
			@click="requestUnsetPermissions"
		>
			{{ $t("addPermissionButton") }}
		</button>
	</section>
</template>

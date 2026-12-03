<script setup lang="ts">
const router = useRouter()
const route = useRoute()
function back() {
	const currentPath = route.fullPath
	const previousPath = router.options.history.state.back
	if (previousPath != null && currentPath !== previousPath) {
		router.back()
	} else {
		router.push("/action-popup")
	}
}
</script>

<template>
	<button
		class="btn btn-sm btn-ghost btn-square"
		@click="back"
	>
		<i-mdi-arrow-left class="h-5 w-5" />
	</button>
</template>

<style scoped></style>

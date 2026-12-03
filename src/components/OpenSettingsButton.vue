<script lang="ts" setup>
import { useRouter } from "vue-router"
const router = useRouter()
const gotoSettings = () => {
	router.push("/action-popup/SharedOptions")
}
</script>
<template>
	<button
		class="btn btn-secondary mt-3 w-full rounded-xl"
		@click="gotoSettings"
	>
		{{ $t("openSharedSettings") }}
	</button>
</template>

<template>
  <div v-if="isLoading">
    <LoadingSpinner />
  </div>
  <div v-else-if="error">{{ error }}</div>
  <TimeSeriesPointRangeChart
      v-else
      :data="chartData"
      :isPreBinned="true"
      binInterval="month"
      xLabel="Month"
      dateKey="collection_date_bin"
      q1Attribute="lag_q1"
      q3Attribute="lag_q3"
      medianAttribute="lag_median"
      tickInterval="6 month"
      :marginBottom="70"
      :marginLeft="100"
      :marginTop="50"
      yLabel="Lag between collection date and release date (days)"
      :height="500"
  />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { TimeSeriesPointRangeChart, LoadingSpinner } from 'outbreakInfo';
import { api } from "../services/apiClient.js";

const chartData = ref([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

async function loadData() {
  isLoading.value = true;
  error.value = null;

  try {
    // 366 days is what the old endpoint used by default; samples with a wider collection window are left out.
    const res = await api.samples.collectionReleaseLag({ maxSpanDays: 366 });
    chartData.value = res.filter(obj => obj.lag_median > 0);
  } catch (err) {
    console.error('Error loading collection-release lag:', err);
    error.value = 'Failed to load data. Please try again later.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(loadData);
</script>

<style scoped>

</style>

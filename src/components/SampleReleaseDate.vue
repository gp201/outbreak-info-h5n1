<template>
  <div class="release-date-view">
    <div v-if="isLoading">
      <LoadingSpinner />
    </div>
    <div v-else-if="error">{{ error }}</div>
    
    <TimeSeriesBarChart
      v-else
      :data="chartData"
      :dateKey="'key'"
      :valueKey="'value'"
      :height="500"
      xLabel="Release Date"
      yLabel="Count"
      binInterval="month"
      tickInterval="3 month"
      :lineColor="outbreakInfoColorPalette[3]"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { TimeSeriesBarChart, outbreakInfoColorPalette, LoadingSpinner } from 'outbreakInfo';
import { api } from '../services/apiClient.js';

const chartData = ref([]);
const isLoading = ref(false);
const error = ref(null);

async function loadData() {
  isLoading.value = true;
  error.value = null;
  
  try {
    // Samples per UTC release day, keyed "<bin end>/<bin start>", e.g.
    // "2023-07-01 00:00:00+00:00/2023-06-30 00:00:00+00:00". The earlier date is the release day. Samples without a
    // release date come back as "None/None" and are dropped.
    const counts = await api.samples.count({ groupBy: 'release_date', dateBin: 'day' });

    chartData.value = Object.entries(counts).map(([bin, value]) => ({
      key: new Date(bin.split('/').sort()[0].slice(0, 10)),
      value
    })).filter(row => !isNaN(row.key)).sort((a, b) => a.key - b.key);

  } catch (err) {
    console.error('Error loading release date data:', err);
    error.value = 'Failed to load data. Please try again later.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(loadData);
</script>

<style>
.release-date-view {
  max-width: 1000px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
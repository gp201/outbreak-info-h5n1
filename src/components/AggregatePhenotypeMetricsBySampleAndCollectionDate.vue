<template>
  <div class="host-view">
    <h5>Phenotype measurement aggregated by sample</h5>
    <InfoComponent :embedded="true">
      <span v-html="helpText.mutationSurveillance.phenotypeAggregateBySample"></span>
    </InfoComponent>
    <div v-if="isLoading">
      <LoadingSpinner />
    </div>
    <div v-else-if="error">{{ error }}</div>
    <div v-else-if="chartData.length > 0" class="chart-wrapper mt-3">
      <TimeSeriesPointRangeChart
          :data="chartData"
          :isPreBinned="true"
          binInterval="month"
          xLabel="Month"
          q1Attribute="aggregate_value_q1"
          q3Attribute="aggregate_value_q3"
          medianAttribute="aggregate_value_median"
          tickInterval="6 month"
          :marginBottom="70"
          :marginLeft="100"
          :marginTop="50"
          :yLabel="selectedPhenotypeScoreLabel"
          :width="1200"
          :height="300"
      />
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, ref, watch} from 'vue';
import { TimeSeriesPointRangeChart, LoadingSpinner, InfoComponent, outbreakInfoColorPalette } from 'outbreakInfo';
import { api } from "../services/apiClient.js";
import { buildFilter } from "../services/apiHelpers.js";
import helpText from "../helpInfo/helpInfoText.json";
import {phenotypeMetricLabels} from "../constants/labels.js";

const chartData = ref([])
const isLoading = ref(false);
const error = ref(null);

const props = defineProps({
  dataField: { type: String, default: "variants" },
  selectedPhenotypeScore : { type: String, default: null },
  selectedHost: { type: Object, default: null },
  selectedIsolationSource: { type: Object, default: null }
})

const selectedPhenotypeScoreLabel = computed(() => phenotypeMetricLabels[props.selectedPhenotypeScore] || props.selectedPhenotypeScore);

async function loadData() {
  if (isLoading.value) return;

  chartData.value = [];
  error.value = null;
  if (props.selectedPhenotypeScore !== "" && props.selectedPhenotypeScore !== null) {
    const pmv = api.phenotypeMetricValues;
    const aggregateBySampleAndCollectionDate = props.dataField === "mutations"
        ? pmv.forMutationsAggregateBySampleAndCollectionDate
        : pmv.forVariantsAggregateBySampleAndCollectionDate;
    const filter = buildFilter([
      { field: "host", value: props.selectedHost.key },
      { field: "isolation_source", value: props.selectedIsolationSource.key }
    ]);
    isLoading.value = true;
    try {
      chartData.value = await aggregateBySampleAndCollectionDate({
        phenotypeMetricName: props.selectedPhenotypeScore,
        dateBin: "month",
        maxSpanDays: 31,
        filter
      });
    } catch (err) {
      console.error('Error loading aggregate phenotype values:', err);
      error.value = 'Failed to load data. Please try again later.';
    } finally {
      isLoading.value = false;
    }
  }
}

onMounted(loadData);
watch(() => props.selectedPhenotypeScore, () => {
  loadData();
});

watch(() => props.selectedHost, () => {
  loadData();
}, { deep: true });

watch(() => props.selectedIsolationSource, () => {
  loadData();
}, { deep: true });
</script>

<style scoped>

</style>
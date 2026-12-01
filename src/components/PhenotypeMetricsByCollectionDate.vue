<template>
  <div class="host-view">
    <h5>Phenotype over time</h5>
    <TextInput
        label="Select a phenotype above and enter a threshold for phenotype value"
        placeholder="Enter threshold for phenotype value"
        buttonText="Submit"
        :modelValue="phenotypeMetricValueThreshold.phenotype_metric_value"
        @submit="handleSubmit"
        class="mb-3"
    />
    <InfoComponent :embedded="true">
      <span v-html="helpText.mutationSurveillance.phenotypeByCollectionDate"></span>
    </InfoComponent>
    <div v-if="isLoading">
      <LoadingSpinner />
    </div>
    <div v-else-if="error">{{ error }}</div>
    <div v-else-if="chartData.length > 0" class="chart-wrapper mt-3">

      <TimeSeriesBarChart
          :data="chartData"
          :height="300"
          :width="1200"
          dateKey="key"
          groupKey="group"
          binInterval="month"
          :isPreBinned="true"
          tickInterval="3 month"
          :marginBottom="50"
          :marginLeft="100"
          :marginTop="40"
          xLabel="Time"
          yLabel="Proportion of unique mutations"
          :rangeColor="outbreakInfoColorPalette.slice(4,20)"
      />
      <TimeSeriesBarChart
          :data="chartDataCounts"
          :height="150"
          :width="1200"
          dateKey="key"
          groupKey="group"
          binInterval="month"
          :isPreBinned="true"
          tickInterval="3 month"
          :marginBottom="50"
          :marginLeft="100"
          :marginTop="40"
          xLabel="Time"
          yLabel="Count of unique mutations"
          :rangeColor="outbreakInfoColorPalette.slice(4,20)"
      />
      </div>
  </div>
</template>

<script setup>
import {computed, onMounted, ref, watch} from 'vue';
import { TimeSeriesBarChart, TextInput, LoadingSpinner, InfoComponent, outbreakInfoColorPalette } from 'outbreakInfo';
import { api } from "../services/apiClient.js";
import { buildFilter } from "../services/apiHelpers.js";
import helpText from "../helpInfo/helpInfoText.json";
import {phenotypeMetricLabels} from "../constants/labels.js";

const chartData = ref([])
const chartDataCounts =ref([])
const isLoading = ref(false);
const error = ref(null);
const phenotypeMetricValueThreshold = ref({phenotype_metric_value: null, quantile:0.5});

const props = defineProps({
  dataField: { type: String, default: "variants" },
  selectedPhenotypeScore : { type: String, default: null },
  selectedHost: { type: Object, default: null },
  selectedIsolationSource: { type: Object, default: null }
})

const selectedPhenotypeScoreLabel = computed(() => phenotypeMetricLabels[props.selectedPhenotypeScore] || props.selectedPhenotypeScore);

function ungroupData(data, proportion = false) {
  return data.flatMap(({ date, n_gte, n }) => [
    { key: date, value: (proportion ? n_gte/n : n_gte) ,       group: selectedPhenotypeScoreLabel.value + ' >= ' + phenotypeMetricValueThreshold.value.phenotype_metric_value },
    { key: date, value: (proportion ? (n - n_gte)/n : n - n_gte),   group: selectedPhenotypeScoreLabel.value + ' < ' +  phenotypeMetricValueThreshold.value.phenotype_metric_value  }
  ]);
}

async function getPhenotypeMetricCountsForDataFieldByCollectionDate(dataField, phenotypeMetricName, filter) {
  const pmv = api.phenotypeMetricValues;
  const isMutations = dataField === "mutations";
  // Default threshold: the metric's median.
  if(phenotypeMetricValueThreshold.value.phenotype_metric_value === null) {
    const byQuantile = isMutations ? pmv.byMutationsQuantile : pmv.byVariantsQuantile;
    phenotypeMetricValueThreshold.value = await byQuantile({ phenotypeMetricName, quantile: 0.5 });
  }
  const threshold = phenotypeMetricValueThreshold.value.phenotype_metric_value;
  // No median means the metric has no values to count.
  if (threshold === null) return [];

  const countByCollectionDate = isMutations ? pmv.countMutationsByCollectionDate : pmv.countVariantsByCollectionDate;
  return await countByCollectionDate({
    phenotypeMetricName,
    phenotypeMetricValueThreshold: threshold,
    dateBin: "month",
    maxSpanDays: 31,
    filter
  });
}

async function loadData() {
  chartData.value = [];
  chartDataCounts.value = [];
  error.value = null;

  if (isLoading.value) return;
  if (props.selectedPhenotypeScore !== "" && props.selectedPhenotypeScore !== null) {
    const filter = buildFilter([
      { field: "host", value: props.selectedHost.key },
      { field: "isolation_source", value: props.selectedIsolationSource.key }
    ]);
    isLoading.value = true;
    try {
      const data = await getPhenotypeMetricCountsForDataFieldByCollectionDate(props.dataField,
          props.selectedPhenotypeScore,
          filter);
      chartData.value = ungroupData(data, true);
      chartDataCounts.value = ungroupData(data);
      if (data.length === 0) {
        // Shown in place of the charts, like an error.
        error.value = 'No data for this phenotype.';
      }
    } catch (err) {
      console.error('Error loading phenotype counts by collection date:', err);
      error.value = 'Failed to load data. Please try again later.';
    } finally {
      isLoading.value = false;
    }
  }
}

async function handleSubmit(value) {
  phenotypeMetricValueThreshold.value.phenotype_metric_value = value;
  loadData();
}

onMounted(loadData);
watch(() => props.selectedPhenotypeScore, () => {
  phenotypeMetricValueThreshold.value.phenotype_metric_value = null;
  loadData();
});

watch(() => props.selectedHost, () => {
  phenotypeMetricValueThreshold.value.phenotype_metric_value = null;
  loadData();
}, { deep: true });

watch(() => props.selectedIsolationSource, () => {
  phenotypeMetricValueThreshold.value.phenotype_metric_value = null;
  loadData();
}, { deep: true });
</script>

<style scoped>

</style>
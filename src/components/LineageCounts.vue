<template>
  <div class="row">
    <div class="col mb-3">
      <h5>Lineage counts over time</h5>
      <InfoComponent :embedded="true">
        <span v-html="helpText.lineageSurveillance.lineageCountsOverTime"></span>
      </InfoComponent>
    </div>
  </div>
  <div class="row">
    <div class="col col-md-6">
      <div v-if="isLoadingChart" class="loading">
        <LoadingSpinner />
      </div>
      <div v-else-if="monthlyError" class="error">{{ monthlyError }}</div>
      <TimeSeriesBarChart
          v-else
          :data="lineageCountsByDateBinResults"
          :height="500"
          groupKey="group"
          binInterval="month"
          :isPreBinned="true"
          tickInterval="6 months"
          :marginBottom="70"
          :marginLeft="100"
          xLabel="Time"
      />
    </div>
    <div class="col col-md-3">
      <SelectBarChartWithBarGraph
          :data="hostData"
          fieldName="Host"
          :selectedItem="selectedHost"
          @item-selected="hostBarSelected"
          :width="270"
          :height="270"
          :xTickFrequency="6"
          :marginLeft="100" />
    </div>

    <div class="col col-md-3">
      <SelectBarChartWithBarGraph
          :data="isolationSourceData"
          fieldName="Isolation Source"
          :selectedItem="selectedIsolationSource"
          @item-selected="isolationSourceBarSelected"
          :xTickFrequency="6"
          :width="270"
          :height="270"
          :marginLeft="100" />
    </div>
  </div>
  <div class="row">
    <div class="col">
      <h5>Lineage counts</h5>
      <InfoComponent :embedded="true">
        <span v-html="helpText.lineageSurveillance.lineageCounts"></span>
      </InfoComponent>
    </div>
  </div>
  <div class="row">
    <div class="col col-md-6">
      <div v-if="isLoadingChart" class="loading">
        <LoadingSpinner />
      </div>
      <div v-else-if="error" class="error">{{ error }}</div>
      <TabsWrapper v-else :tabs="Object.keys(transformedData).map(key => ({'name': lineageSystemLabels[key], 'key': key}))" size="large">
        <template v-for="(value, key) in transformedData" :key="key" v-slot:[key]>
          <h4>{{ lineageSystemLabels[key] }}</h4>
          <hr>
          <BarChart
              :data="value"
              :horizontal="false"
              :height="500"
              :marginLeft="180"
              :marginBottom="100"
              :barColor="outbreakInfoColorPalette[0]"
              xLabel="Lineage"
              yLabel="Count"
          />

          <div v-if="key in transformedStats">
            <PointRangeChart
                :data="transformedStats[key]"
                :height="500"
                :marginLeft="180"
                :marginBottom="100"
                xAttribute="lineage_name"
                medianAttribute="abundance_median"
                q3Attribute="abundance_q3"
                q1Attribute="abundance_q1"
                yLabel="Abundance (%)"
                xLabel="Lineage"
            />
          </div>
        </template>
      </TabsWrapper>
    </div>
  </div>
</template>

<script setup>
import {ref, onMounted, watch} from 'vue';
import { BarChart, outbreakInfoColorPalette, SelectBarChartWithBarGraph, PointRangeChart, LoadingSpinner, TimeSeriesBarChart, TabsWrapper, InfoComponent } from 'outbreakInfo';
import { api } from '../services/apiClient.js';
import { buildFilter, getSampleCounts } from '../services/apiHelpers.js';
import helpText from "../helpInfo/helpInfoText.json";

const transformedData = ref({});
const transformedStats = ref({});
const isLoadingChart = ref(false);
const isLoadingSelectData = ref(false);
const error = ref(null);
const monthlyError = ref(null);
const hostData = ref([]);
const selectedHost = ref({key: null, value: null});
const lineageSystemLabels = ref({ //TODO: Store system label in API
  "usda_genoflu": "USDA GenoFLU",
  "freyja_demixed": "Custom Nomenclature"
});
const lineageCountsByDateBinResults = ref([]);

const isolationSourceData = ref([]);
const selectedIsolationSource = ref({key: null, value: null});

const hostBarSelected = (item) => {
  selectedHost.value = item;
};

const isolationSourceBarSelected = (item) => {
  selectedIsolationSource.value = item;
}

function transformData(data) {
  const result = {};
  data.forEach(item => {
    const system = item.lineage_system || "unknown";
    if (!result[system]) {
      result[system] = [];
    }
    result[system].push({
      key: item.lineage || "unknown",
      value: item.count
    });
  });
  return result;
}

function transformSummaryStatsData(data) {
  const result = {};
  data.forEach(item => {
    const {lineage_system_name, ...other} = item;
    const system = lineage_system_name;
    if (!result[system]) {
      result[system] = [];
    }
    result[system].push(other);
  });
  return result;
}

async function getLineageData(){
  const [rawData, rawStatsData] = await Promise.all([
    getLineageStatsFilterByHostAndIsolationSource(selectedHost.value.key, selectedIsolationSource.value.key),
    getLineageStatsFilterByHostAndIsolationSource(selectedHost.value.key, selectedIsolationSource.value.key, true)
  ]);
  return [transformData(rawData), transformSummaryStatsData(rawStatsData)];
}

async function getLineageStatsFilterByHostAndIsolationSource(host, isolationSource, summaryStats = false) {
  const filter = buildFilter([
    { field: "host", value: host },
    { field: "isolation_source", value: isolationSource }
  ]);
  if(summaryStats) {
    // The abundance ranges are extra detail: without them the lineage counts still show.
    return api.lineages.abundance({ summary: true, filter }).catch(err => {
      console.error('Error loading lineage abundance summary stats:', err);
      return [];
    });
  }
  return api.samples.count({ groupBy: "lineage", filter });
}

// Monthly sample counts per USDA GenoFLU lineage, as [{ key: month, value: count, group: lineage }].
async function getLineageCountByDateBinByHostAndIsolationSource(host, isolationSource) {
  const filter = buildFilter([
    { field: "host", value: host },
    { field: "isolation_source", value: isolationSource }
  ]);
  // month -> lineage system -> lineage -> count
  const counts = await api.samples.count({ groupBy: "lineage,collection_date", dateBin: "month", maxSpanDays: 30, filter });
  return Object.entries(counts).flatMap(([date, lineageSystems]) =>
    Object.entries(lineageSystems.usda_genoflu ?? {}).map(([lineage, count]) => ({ key: date, value: count, group: lineage }))
  );
}

async function loadHostAndIsolationSourceData(){
  isLoadingSelectData.value = true;
  [hostData.value, isolationSourceData.value] = await Promise.all([getSampleCounts("host"), getSampleCounts("isolation_source")]);
  isLoadingSelectData.value = false;
}

// Each chart has its own error, so a failed request only blanks its own chart.
async function loadLineageCounts() {
  error.value = null;
  try {
    [transformedData.value, transformedStats.value] = await getLineageData();
    if (Object.keys(transformedData.value).length === 0) {
      error.value = 'No data found for the selected filters';
    }
  } catch (err) {
    console.error('Error loading lineage counts:', err);
    error.value = 'Failed to load data. Please try again later.';
  }
}

async function loadLineageCountsByMonth() {
  monthlyError.value = null;
  try {
    lineageCountsByDateBinResults.value = await getLineageCountByDateBinByHostAndIsolationSource(selectedHost.value.key, selectedIsolationSource.value.key);
    if (lineageCountsByDateBinResults.value.length === 0) {
      monthlyError.value = 'No data found for the selected filters';
    }
  } catch (err) {
    console.error('Error loading lineage counts by month:', err);
    monthlyError.value = 'Failed to load data. Please try again later.';
  }
}

async function loadData() {
  isLoadingChart.value = true;
  await Promise.all([loadLineageCounts(), loadLineageCountsByMonth()]);
  isLoadingChart.value = false;
}

onMounted(() => {
  loadHostAndIsolationSourceData();
  loadData();
});
watch(() => selectedHost.value, loadData);
watch(() => selectedIsolationSource.value, loadData);
</script>

<style scoped>

</style>
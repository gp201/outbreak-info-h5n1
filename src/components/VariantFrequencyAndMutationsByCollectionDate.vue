<template>

  <div class="container-fluid">
    <div class="row">
      <div class="col col-md-12 mt-3">
        <SelectLineageAndProteinAndAltAA @selectSite="loadChart" />
      </div>
    </div>


    <div v-if="isLoading" class="loading-message">
      <LoadingSpinner />
    </div>

    <div class="row" v-else>
      <div class="col col-md-6">
        <div v-if="variantFrequencyError">
          {{ variantFrequencyError }}
        </div>
        <TimeSeriesPointRangeChart
            v-else
            :data="variantFrequencyOverTime"
            :isPreBinned="true"
            binInterval="month"
            xLabel="Month"
            groupBy=""
            q1Attribute="alt_freq_q1"
            q3Attribute="alt_freq_q3"
            medianAttribute="alt_freq_median"
            tickInterval="6 month"
            :marginBottom="70"
            :marginLeft="100"
            :marginTop="50"
            :xTickMin="xTicksMinMax[0]"
            :xTickMax="xTicksMinMax[1]"
            yLabel="Frequency of host-level variants"
        />
      </div>
      <div class="col col-md-6">
        <div v-if="mutationCountError">
          {{ mutationCountError }}
        </div>
        <TimeSeriesBarChart
            v-else
            :data="mutationCountOverTime"
            :height="500"
            groupKey="group"
            binInterval="month"
            :isPreBinned="true"
            tickInterval="6 months"
            :marginBottom="70"
            :marginLeft="100"
            :xTickMin="xTicksMinMax[0]"
            :xTickMax="xTicksMinMax[1]"
            xLabel="Month"
        />
      </div>
    </div>
  </div>

</template>

<script setup>
import { ref } from 'vue';
import { TimeSeriesPointRangeChart, TimeSeriesBarChart, LoadingSpinner } from 'outbreakInfo';
import { api } from '../services/apiClient.js';
import { buildFilter, gffFeatureLabel, isRealChange } from '../services/apiHelpers.js';
import SelectLineageAndProteinAndAltAA from "./SelectLineageAndProteinAndAltAA.vue";

const isLoading = ref(false);
const variantFrequencyError = ref(null);
const mutationCountError = ref(null);
const variantFrequencyOverTime = ref([]);
const mutationCountOverTime = ref([]);
const xTicksMinMax = ref([null, null]);

// "2024-03" -> that month's first day, local time. Both charts place their bins in local time, so building these in
// UTC would shift every edge by the timezone offset.
function monthStart(month) {
  const [year, monthOfYear] = month.split("-").map(Number);
  return new Date(year, monthOfYear - 1, 1);
}

// The x range both charts share: the first month either one covers, and the start of the month after the last. A bar
// covers its whole month, so ending at the last month's first day would draw it outside the chart.
function getMinAndMaxDate(months1, months2) {
  const combined = [...months1, ...months2];
  if (combined.length === 0) {
    return [null, null];
  }
  const last = monthStart(combined.reduce((a, b) => a > b ? a : b));
  return [monthStart(combined.reduce((a, b) => a < b ? a : b)),
          new Date(last.getFullYear(), last.getMonth() + 1, 1)];
}

// Muninn's filter language has no quoting, so a GFF name (it holds | and brackets) can't go in a filter. Ask for the
// position, then keep the selected protein's keys from the response.
function siteFilters({ lineage, site, altAA }) {
  return {
    filter: buildFilter([
      { field: "lineage_name", value: lineage?.lineage_name },
      { field: "lineage_system_name", value: lineage?.lineage_name ? lineage.lineage_system_name : null }
    ]),
    mutationsFilter: buildFilter([
      { field: "position_aa", value: site },
      { field: "alt_aa", value: altAA }
    ])
  };
}

// "E627K" -> { ref: "E", alt: "K" }, so the shared rule can drop "E627E" and "E627X".
function isRealChangeKey(change) {
  const parsed = /^(.)(\d+)(.+)$/.exec(change);
  return parsed !== null && isRealChange(parsed[1], parsed[3]);
}

// Monthly counts of the selected protein's changes at one site, as [{ key: month, value: count, group: "E627K" }].
async function getMutationCountsByMonth(selectedSite) {
  const { filter, mutationsFilter } = siteFilters(selectedSite);
  // month -> "<gff feature>:<ref><pos><alt>" -> count
  const counts = await api.mutations.count({
    groupBy: "collection_date", changeBin: "aa", dateBin: "month", maxSpanDays: 30, filter, mutationsFilter
  });
  const prefix = `${selectedSite.gffFeature}:`;
  return Object.entries(counts).flatMap(([month, byChange]) =>
      Object.entries(byChange)
          .filter(([change]) => change.startsWith(prefix) && isRealChangeKey(change.slice(prefix.length)))
          .map(([change, value]) => ({ key: month, value, group: change.slice(prefix.length) }))
  );
}

// Monthly host-level variant frequencies for the same changes. The endpoint can't be narrowed to one change, so it
// returns every change for the lineage and the rows are picked here.
async function getVariantFrequenciesByMonth(selectedSite) {
  const { filter } = siteFilters(selectedSite);
  const rows = await api.variants.freqByCollectionDate({ changeBin: "aa", dateBin: "month", maxSpanDays: 31, filter });
  return rows
      .filter(row => row.gff_feature === selectedSite.gffFeature
          && String(row.position_aa) === selectedSite.site
          && isRealChange(row.ref_aa, row.alt_aa)
          && (!selectedSite.altAA || row.alt_aa === selectedSite.altAA))
      .map(row => ({ ...row, group: row.ref_aa + row.position_aa + row.alt_aa }));
}

async function loadChart(selection) {
  // The server trims and matches the alt amino acid as given, but the frequency rows are picked in the browser, so
  // both sides have to see the same value.
  const selectedSite = {
    ...selection,
    site: String(selection.site ?? '').trim(),
    altAA: selection.altAA?.trim().toUpperCase() || null
  };
  // Without a site both endpoints return every change in the protein: 11k changes, and 29 MB for the frequencies.
  if(!selectedSite.site || !selectedSite.gffFeature)
    return;
  isLoading.value = true;
  variantFrequencyError.value = null;
  mutationCountError.value = null;

  try {
    const [tmpMutationCountOverTime, tmpVariantFrequencyOverTime] = await Promise.all([
      getMutationCountsByMonth(selectedSite),
      getVariantFrequenciesByMonth(selectedSite)
    ]);
    const site = `${gffFeatureLabel(selectedSite.gffFeature)} ${selectedSite.site}${selectedSite.altAA ?? ''}`;
    const lineage = selectedSite.lineage?.lineage_name ?? 'any lineage';
    if (tmpMutationCountOverTime.length === 0) {
      mutationCountError.value = `No results found for ${site} in ${lineage}`;
    }

    if (tmpVariantFrequencyOverTime.length === 0) {
      variantFrequencyError.value = `No results found for ${site} in ${lineage}`;
    }

    xTicksMinMax.value = getMinAndMaxDate(tmpVariantFrequencyOverTime.map(d => d.date), tmpMutationCountOverTime.map(d => d.key));
    variantFrequencyOverTime.value = tmpVariantFrequencyOverTime;
    mutationCountOverTime.value = tmpMutationCountOverTime;
  } catch (err) {
    console.error(`Error loading chart for variant frequency and mutation counts by collection date`, err);
    mutationCountError.value = 'Failed to load data. Please try again later.';
    variantFrequencyError.value = 'Failed to load data. Please try again later.';
  } finally {
    isLoading.value = false;
  }
}

// onMounted(loadChart);
</script>

<style scoped>

</style>
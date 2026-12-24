'use client';

import React from 'react';
import InteractiveMetricSparklines from './InteractiveMetricSparklines';
import InteractiveAreaChart from './InteractiveAreaChart';
import InteractiveBarChart from './InteractiveBarChart';
import InteractiveDonutChart from './InteractiveDonutChart';
import InteractiveHorizontalBarChart from './InteractiveHorizontalBarChart';
import InteractiveRadarChart from './InteractiveRadarChart';
import InteractiveHeatmap from './InteractiveHeatmap';
import styles from './charts.module.css';

export default function AppleChartsSection() {
  return (
    <div className={styles.chartsSectionGrid}>
      {/* 1. Sparkline KPI Summary Cards */}
      <InteractiveMetricSparklines />

      {/* 2. Full-Width Time-Series Area Chart with Magnetic Scrubbing */}
      <InteractiveAreaChart />

      {/* 3. Full-Width Cohort Matrix Clearance Bar Chart */}
      <InteractiveBarChart />

      {/* 4. Two-Column Radial Visualizations: Donut Breakdown + Polar Radar */}
      <div className={styles.twoColChartsGrid}>
        <InteractiveDonutChart />
        <InteractiveRadarChart />
      </div>

      {/* 5. Terminal Capacity & Load Distribution Gauges */}
      <InteractiveHorizontalBarChart />

      {/* 6. Full-Width Temporal Intensity Heatmap */}
      <InteractiveHeatmap />
    </div>
  );
}

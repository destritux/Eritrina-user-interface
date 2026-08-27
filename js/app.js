/**
 * Eritrina BioSignals - Application Controller
 * Handles UI event bindings, state rendering, navigation between Glanceable UI,
 * Deep Dive analytical views, Onboarding modal, and ground truth logging.
 */

document.addEventListener("DOMContentLoaded", () => {
  const sim = window.BiosignalSimulator;

  // State
  let currentFilterPlot = "ALL";
  let activeView = "glanceable"; // 'glanceable' or 'deepdive'
  let selectedSensorId = sim.fleet[0].sensorId;
  let onboardingStep = 1;
  let onboardingData = {};

  // DOM Elements
  const headerEqPercent = document.getElementById("header-eq-percent");
  const headerActiveSensors = document.getElementById("header-active-sensors");
  const headerAlertsPending = document.getElementById("header-alerts-pending");
  const headerLastUpdate = document.getElementById("header-last-update");

  const plotTabsContainer = document.getElementById("plot-tabs-container");
  const sensorGrid = document.getElementById("sensor-grid");

  const viewGlanceable = document.getElementById("view-glanceable");
  const viewDeepDive = document.getElementById("view-deepdive");

  // Deep Dive DOM elements
  const ddSensorTitle = document.getElementById("dd-sensor-title");
  const ddPlantBadge = document.getElementById("dd-plant-badge");
  const ddSpecies = document.getElementById("dd-species");
  const ddPlot = document.getElementById("dd-plot");
  const ddOrgan = document.getElementById("dd-organ");
  const ddElectrode = document.getElementById("dd-electrode");
  const ddStatusPill = document.getElementById("dd-status-pill");
  const ddActionBanner = document.getElementById("dd-action-banner");

  const ddTimelineBar = document.getElementById("dd-timeline-bar");
  const ddPsdVlf = document.getElementById("dd-psd-vlf");
  const ddPsdLf = document.getElementById("dd-psd-lf");
  const ddPsdMf = document.getElementById("dd-psd-mf");
  const ddPsdHf = document.getElementById("dd-psd-hf");

  const statMean = document.getElementById("stat-mean");
  const statStd = document.getElementById("stat-std");
  const statRms = document.getElementById("stat-rms");
  const statDiffRms = document.getElementById("stat-diff-rms");
  const statP2p = document.getElementById("stat-p2p");
  const statTdaf = document.getElementById("stat-tdaf");

  const telemSoilVal = document.getElementById("telem-soil-val");
  const telemHumVal = document.getElementById("telem-hum-val");
  const telemTempVal = document.getElementById("telem-temp-val");
  const telemUvVal = document.getElementById("telem-uv-val");

  const eventsListContainer = document.getElementById("events-list-container");
  const newEventForm = document.getElementById("new-event-form");

  // Chart Instances
  const electromeChart = new window.ElectromeChart("electrome-canvas");
  const soilChart = new window.MiniTelemetryChart("canvas-soil", "#795548");
  const humChart = new window.MiniTelemetryChart("canvas-humidity", "#1a73e8");
  const tempChart = new window.MiniTelemetryChart("canvas-temp", "#d93025");
  const uvChart = new window.MiniTelemetryChart("canvas-uv", "#8e24aa");

  // Controls
  const btnPlayPause = document.getElementById("btn-play-pause");
  const selSimSpeed = document.getElementById("sel-sim-speed");
  const selScenario = document.getElementById("sel-scenario");
  const btnTriggerIngest = document.getElementById("btn-trigger-ingest");
  const btnThemeToggle = document.getElementById("btn-theme-toggle");
  const btnCurtainFocus = document.getElementById("btn-curtain-focus");
  const btnNewSensor = document.getElementById("btn-new-sensor");
  const btnBackGlanceable = document.getElementById("btn-back-glanceable");

  const globalHealthBar = document.querySelector(".global-health-bar");
  let isCurtainClosed = false;

  const zoomSlider = document.getElementById("zoom-slider");
  const panSlider = document.getElementById("pan-slider");

  // Onboarding Modal DOM
  const modalOnboarding = document.getElementById("modal-onboarding");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const btnCancelOnboarding = document.getElementById("btn-cancel-onboarding");
  const btnOnboardingNext = document.getElementById("btn-onboarding-next");
  const btnOnboardingBack = document.getElementById("btn-onboarding-back");
  const btnSimulateScan = document.getElementById("btn-simulate-scan");

  const step1Box = document.getElementById("onboarding-step-1");
  const step2Box = document.getElementById("onboarding-step-2");
  const step3Box = document.getElementById("onboarding-step-3");
  const node1 = document.getElementById("step-node-1");
  const node2 = document.getElementById("step-node-2");
  const node3 = document.getElementById("step-node-3");

  const scanResultBox = document.getElementById("scan-result-box");
  const scannedMacDisplay = document.getElementById("scanned-mac-display");
  const inputNewSensorPlot = document.getElementById("input-new-sensor-plot");
  const inputNewSensorSpecies = document.getElementById("input-new-sensor-species");
  const inputNewSensorOrgan = document.getElementById("input-new-sensor-organ");
  const inputNewSensorElectrode = document.getElementById("input-new-sensor-electrode");

  // Render Functions
  function renderHeader(fleet) {
    const total = fleet.length;
    const healthyCount = fleet.filter(s => s.status === "GREEN").length;
    const alertsCount = fleet.filter(s => s.status === "YELLOW" || s.status === "RED").length;
    const eqPercent = total > 0 ? Math.round((healthyCount / total) * 100) : 100;

    headerEqPercent.textContent = `${eqPercent}%`;
    headerActiveSensors.textContent = total.toString();
    headerAlertsPending.textContent = alertsCount.toString();
    headerLastUpdate.textContent = new Date().toLocaleTimeString();
  }

  function renderPlotTabs(fleet) {
    const plotsMap = new Map();
    fleet.forEach(s => {
      plotsMap.set(s.plotId, s.plotName);
    });

    plotTabsContainer.innerHTML = "";

    // "Todos" Tab
    const allTab = document.createElement("button");
    allTab.className = `plot-tab ${currentFilterPlot === "ALL" ? "active" : ""}`;
    allTab.innerHTML = `<span>Todos os Talhoes</span><span class="tab-badge">${fleet.length}</span>`;
    allTab.addEventListener("click", () => {
      currentFilterPlot = "ALL";
      renderPlotTabs(fleet);
      renderSensorGrid(fleet);
    });
    plotTabsContainer.appendChild(allTab);

    // Individual plot tabs
    plotsMap.forEach((plotName, plotId) => {
      const count = fleet.filter(s => s.plotId === plotId).length;
      const tab = document.createElement("button");
      tab.className = `plot-tab ${currentFilterPlot === plotId ? "active" : ""}`;
      tab.innerHTML = `<span>${plotName}</span><span class="tab-badge">${count}</span>`;
      tab.addEventListener("click", () => {
        currentFilterPlot = plotId;
        renderPlotTabs(fleet);
        renderSensorGrid(fleet);
      });
      plotTabsContainer.appendChild(tab);
    });
  }

  function renderSensorGrid(fleet) {
    const filteredFleet = currentFilterPlot === "ALL" 
      ? fleet 
      : fleet.filter(s => s.plotId === currentFilterPlot);

    sensorGrid.innerHTML = "";

    filteredFleet.forEach(sensor => {
      const card = document.createElement("div");
      const statusClass = sensor.status === "GREEN" ? "card-green" : (sensor.status === "YELLOW" ? "card-yellow" : "card-red");
      const statusText = sensor.status === "GREEN" ? "NORMAL" : (sensor.status === "YELLOW" ? "ATENCAO" : "CRITICO");

      card.className = `sensor-card ${statusClass}`;
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Sensor ${sensor.sensorId}, Planta ${sensor.plantId}, Status ${statusText}`);

      card.innerHTML = `
        <div class="card-header-row">
          <div class="card-tag-group">
            <div class="card-plant-id">${sensor.plantId}</div>
            <div class="card-species-name">${sensor.speciesName} | ${sensor.plotName}</div>
          </div>
          <div class="card-status-pill">${statusText}</div>
        </div>

        <div class="card-action-banner">
          ${sensor.actionRecommendation}
        </div>

        <div class="card-telemetry-grid">
          <div class="card-telem-item">
            <span class="card-telem-label">Solo</span>
            <span class="card-telem-val">${sensor.telemetry.soilMoisture}%</span>
          </div>
          <div class="card-telem-item">
            <span class="card-telem-label">Ar</span>
            <span class="card-telem-val">${sensor.telemetry.airHumidity}%</span>
          </div>
          <div class="card-telem-item">
            <span class="card-telem-label">Temp</span>
            <span class="card-telem-val">${sensor.telemetry.temperature} C</span>
          </div>
          <div class="card-telem-item">
            <span class="card-telem-label">UV</span>
            <span class="card-telem-val">${sensor.telemetry.uvIndex}</span>
          </div>
        </div>

        <div class="card-footer-row">
          <span class="card-battery-indicator">Bateria: ${Math.round(sensor.batteryLevel)}%</span>
          <span class="font-mono text-xs">${sensor.sensorId}</span>
          <span>Atualizado agora</span>
        </div>
      `;

      card.addEventListener("click", () => {
        openDeepDive(sensor.sensorId);
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDeepDive(sensor.sensorId);
        }
      });

      sensorGrid.appendChild(card);
    });
  }

  function openDeepDive(sensorId) {
    selectedSensorId = sensorId;
    activeView = "deepdive";
    viewGlanceable.classList.remove("active");
    viewDeepDive.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateDeepDive();
  }

  function closeDeepDive() {
    activeView = "glanceable";
    viewDeepDive.classList.remove("active");
    viewGlanceable.classList.add("active");
  }

  function updateDeepDive() {
    const sensor = sim.fleet.find(s => s.sensorId === selectedSensorId) || sim.fleet[0];
    if (!sensor) return;

    // Header metadata
    ddSensorTitle.textContent = `${sensor.plantId} (${sensor.sensorId})`;
    ddPlantBadge.textContent = sensor.plotName;
    ddSpecies.textContent = `${sensor.speciesName} - ${sensor.cultivar}`;
    ddPlot.textContent = sensor.plotName;
    ddOrgan.textContent = sensor.organ;
    ddElectrode.textContent = sensor.electrodeType;

    const statusText = sensor.status === "GREEN" ? "NORMAL / BASAL" : (sensor.status === "YELLOW" ? "ATENCAO" : "CRITICO");
    ddStatusPill.className = `card-status-pill ${sensor.status === "GREEN" ? "status-green-inline" : (sensor.status === "YELLOW" ? "status-yellow-inline" : "status-red-inline")}`;
    ddStatusPill.textContent = `${statusText} (${(sensor.confidence * 100).toFixed(1)}%)`;

    ddActionBanner.className = `card-action-banner ${sensor.status === "GREEN" ? "status-green-inline" : (sensor.status === "YELLOW" ? "status-yellow-inline" : "status-red-inline")}`;
    ddActionBanner.textContent = `Recomendacao Operacional: ${sensor.actionRecommendation}`;

    // Render Timeline Bar (24 hours)
    renderTimelineBar(sensor.history24h);

    // Update Electrome Chart & metrics
    electromeChart.setData(sensor.rawSignal);

    const f = sensor.features;
    if (f) {
      statMean.textContent = `${f.mean} uV`;
      statStd.textContent = `${f.stdDev} uV`;
      statRms.textContent = `${f.rms} uV`;
      statDiffRms.textContent = `${f.diffRms} uV`;
      statP2p.textContent = `${f.peakToPeak} uV`;
      statTdaf.textContent = `${f.tdaf}`;

      ddPsdVlf.textContent = `${f.psdVlf}`;
      ddPsdLf.textContent = `${f.psdLf}`;
      ddPsdMf.textContent = `${f.psdMf}`;
      ddPsdHf.textContent = `${f.psdHf}`;
    }

    // Telemetry current values and charts
    telemSoilVal.textContent = `${sensor.telemetry.soilMoisture}%`;
    telemHumVal.textContent = `${sensor.telemetry.airHumidity}%`;
    telemTempVal.textContent = `${sensor.telemetry.temperature} C`;
    telemUvVal.textContent = `${sensor.telemetry.uvIndex}`;

    soilChart.setData(sensor.telemetryHistory, "soil", "%");
    humChart.setData(sensor.telemetryHistory, "humidity", "%");
    tempChart.setData(sensor.telemetryHistory, "temp", "C");
    uvChart.setData(sensor.telemetryHistory, "uv", "");
  }

  function renderTimelineBar(history) {
    ddTimelineBar.innerHTML = "";
    if (!history) return;

    history.forEach(item => {
      const seg = document.createElement("div");
      const cls = item.status === "GREEN" ? "seg-green" : (item.status === "YELLOW" ? "seg-yellow" : "seg-red");
      seg.className = `timeline-segment ${cls}`;
      seg.style.flex = "1";
      seg.title = `Hora ${item.hour}:00 - Status: ${item.status}`;
      ddTimelineBar.appendChild(seg);
    });
  }

  function renderGroundTruthEvents(events) {
    eventsListContainer.innerHTML = "";
    if (!events || events.length === 0) {
      eventsListContainer.innerHTML = `<div class="text-sm" style="color: var(--text-muted);">Nenhum evento registrado.</div>`;
      return;
    }

    events.forEach(evt => {
      const card = document.createElement("div");
      card.className = "event-card-item";
      const timeStr = new Date(evt.timestamp).toLocaleString();
      card.innerHTML = `
        <div class="event-card-top">
          <span class="event-type-badge">${evt.eventTypeName}</span>
          <span class="event-timestamp">${timeStr}</span>
        </div>
        <div class="event-text">${evt.notes}</div>
        <div class="text-xs" style="color: var(--text-muted);">${evt.plotId} | ${evt.plantId}</div>
      `;
      eventsListContainer.appendChild(card);
    });
  }

  // Subscribe to simulator ticks
  sim.subscribe((fleet, events) => {
    renderHeader(fleet);
    renderPlotTabs(fleet);
    if (activeView === "glanceable") {
      renderSensorGrid(fleet);
    } else if (activeView === "deepdive") {
      updateDeepDive();
    }
    renderGroundTruthEvents(events);
  });

  // Initial render
  renderHeader(sim.fleet);
  renderPlotTabs(sim.fleet);
  renderSensorGrid(sim.fleet);
  renderGroundTruthEvents(sim.groundTruthEvents);

  // Event Listeners for UI
  btnBackGlanceable.addEventListener("click", closeDeepDive);

  btnPlayPause.addEventListener("click", () => {
    const isRunning = sim.togglePause();
    btnPlayPause.textContent = isRunning ? "Pausar Simulador" : "Continuar Simulador";
    btnPlayPause.className = isRunning ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm";
  });

  selSimSpeed.addEventListener("change", (e) => {
    sim.setSpeed(parseFloat(e.target.value));
  });

  selScenario.addEventListener("change", (e) => {
    sim.setScenario(e.target.value);
  });

  btnTriggerIngest.addEventListener("click", () => {
    sim.triggerManualIngest(selectedSensorId);
  });

  // Theme Toggle (Light / Dark / High Contrast)
  let currentTheme = "light";
  btnThemeToggle.addEventListener("click", () => {
    if (currentTheme === "light") {
      currentTheme = "high-contrast";
      document.documentElement.setAttribute("data-theme", "high-contrast");
      btnThemeToggle.textContent = "Tema: Alto Contraste";
    } else if (currentTheme === "high-contrast") {
      currentTheme = "dark";
      document.documentElement.setAttribute("data-theme", "dark");
      btnThemeToggle.textContent = "Tema: Escuro Lab";
    } else {
      currentTheme = "light";
      document.documentElement.removeAttribute("data-theme");
      btnThemeToggle.textContent = "Tema: Padrao Campo";
    }
    if (activeView === "deepdive") updateDeepDive();
  });

  // Curtain Focus Mode Toggle (Retract Upper Panels, Highlight Plants & Plots)
  btnCurtainFocus.addEventListener("click", () => {
    isCurtainClosed = !isCurtainClosed;
    if (isCurtainClosed) {
      globalHealthBar.classList.add("curtain-closed");
      document.body.classList.add("curtain-focus-mode");
      btnCurtainFocus.textContent = "Restaurar Painel Superior";
      btnCurtainFocus.className = "btn btn-primary btn-sm";
    } else {
      globalHealthBar.classList.remove("curtain-closed");
      document.body.classList.remove("curtain-focus-mode");
      btnCurtainFocus.textContent = "Foco: Plantas e Talhoes";
      btnCurtainFocus.className = "btn btn-secondary btn-sm";
    }
  });

  // Pan & Zoom controls for Electrome
  zoomSlider.addEventListener("input", (e) => {
    electromeChart.setZoom(parseFloat(e.target.value));
  });

  panSlider.addEventListener("input", (e) => {
    electromeChart.setPan(parseFloat(e.target.value));
  });

  // Form submission for Ground Truth Agronomic Event
  newEventForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const typeSelect = document.getElementById("event-type-select");
    const notesInput = document.getElementById("event-notes-input");

    const sensor = sim.fleet.find(s => s.sensorId === selectedSensorId) || sim.fleet[0];
    const eventType = typeSelect.value;
    const eventTypeName = typeSelect.options[typeSelect.selectedIndex].text;

    sim.addGroundTruthEvent({
      plotId: sensor.plotId,
      plantId: sensor.plantId,
      eventType,
      eventTypeName,
      notes: notesInput.value
    });

    notesInput.value = "";
  });

  // Onboarding Modal Flow
  btnNewSensor.addEventListener("click", () => {
    onboardingStep = 1;
    onboardingData = {};
    updateOnboardingStep();
    modalOnboarding.classList.add("active");
  });

  btnCloseModal.addEventListener("click", () => {
    modalOnboarding.classList.remove("active");
  });

  btnCancelOnboarding.addEventListener("click", () => {
    modalOnboarding.classList.remove("active");
  });

  btnSimulateScan.addEventListener("click", () => {
    const randomMac = `ESP32-${Math.floor(10 + Math.random() * 89)}:${Math.floor(10 + Math.random() * 89)}:${Math.floor(10 + Math.random() * 89)}:${Math.floor(10 + Math.random() * 89)}`;
    onboardingData.sensorId = randomMac;
    scannedMacDisplay.textContent = randomMac;
    scanResultBox.style.display = "block";
    btnOnboardingNext.disabled = false;
  });

  btnOnboardingNext.addEventListener("click", () => {
    if (onboardingStep === 1) {
      if (!onboardingData.sensorId) return;
      onboardingStep = 2;
      updateOnboardingStep();
    } else if (onboardingStep === 2) {
      onboardingData.plotId = inputNewSensorPlot.value;
      onboardingData.plotName = inputNewSensorPlot.options[inputNewSensorPlot.selectedIndex].text;
      onboardingData.speciesName = inputNewSensorSpecies.options[inputNewSensorSpecies.selectedIndex].text;
      onboardingData.organ = inputNewSensorOrgan.value;
      onboardingData.electrodeType = inputNewSensorElectrode.value;
      onboardingData.plantId = `PLANT-NEW-${Math.floor(1000 + Math.random() * 9000)}`;

      onboardingStep = 3;
      updateOnboardingStep();
      runStep3Verification();
    } else if (onboardingStep === 3) {
      // Complete registration
      const registered = sim.addSensor(onboardingData);
      modalOnboarding.classList.remove("active");
      openDeepDive(registered.sensorId);
    }
  });

  btnOnboardingBack.addEventListener("click", () => {
    if (onboardingStep > 1) {
      onboardingStep--;
      updateOnboardingStep();
    }
  });

  function updateOnboardingStep() {
    step1Box.style.display = onboardingStep === 1 ? "block" : "none";
    step2Box.style.display = onboardingStep === 2 ? "block" : "none";
    step3Box.style.display = onboardingStep === 3 ? "block" : "none";

    node1.className = `step-node ${onboardingStep >= 1 ? (onboardingStep > 1 ? "completed" : "active") : ""}`;
    node2.className = `step-node ${onboardingStep >= 2 ? (onboardingStep > 2 ? "completed" : "active") : ""}`;
    node3.className = `step-node ${onboardingStep === 3 ? "active" : ""}`;

    btnOnboardingBack.style.display = onboardingStep > 1 ? "inline-flex" : "none";

    if (onboardingStep === 1) {
      btnOnboardingNext.textContent = "Avancar para Etapa 2";
      btnOnboardingNext.disabled = !onboardingData.sensorId;
    } else if (onboardingStep === 2) {
      btnOnboardingNext.textContent = "Iniciar Teste de Sinal";
      btnOnboardingNext.disabled = false;
    } else if (onboardingStep === 3) {
      btnOnboardingNext.textContent = "Concluir Instalacao";
      btnOnboardingNext.disabled = true; // Enabled after test
    }
  }

  function runStep3Verification() {
    const fill = document.getElementById("gauge-fill");
    const testStatus = document.getElementById("test-status-text");
    testStatus.textContent = "Medindo impedancia de contato dos eletrodos...";
    fill.style.width = "20%";

    setTimeout(() => {
      fill.style.width = "65%";
      testStatus.textContent = "Calibrando amplificador ADC (100 Hz)...";
    }, 1000);

    setTimeout(() => {
      fill.style.width = "95%";
      testStatus.textContent = "Sinal bioeletrico estavel. Impedancia ideal (< 50 kOhm).";
      btnOnboardingNext.disabled = false;
    }, 2200);
  }
});

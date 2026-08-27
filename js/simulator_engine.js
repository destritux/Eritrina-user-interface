/**
 * Eritrina BioSignals - Real-time Biosignal Simulator Engine
 * Implements synthetic 100 Hz electrome generation (6,000 pts/min),
 * feature extraction (temporal, spectral PSD, derivative), and scenario injection.
 */

class BiosignalSimulatorEngine {
  constructor() {
    this.samplingRateHz = 100;
    this.samplesPerWindow = 6000; // 100 Hz * 60 seconds
    this.updateIntervalMs = 2000; // Simulated update cycle
    this.timerId = null;
    this.isRunning = true;
    this.listeners = new Set();
    this.scenario = "DEFAULT"; // DEFAULT, WATER_STRESS, FUNGAL_ATTACK, ANOMALY, LOW_BATTERY

    // Initial fleet of sensors and plants across plots
    this.fleet = [
      {
        sensorId: "ESP32-E8:31:CD:A1",
        plantId: "PLANT-SOJ-0101",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-01",
        plotName: "Talhão 01 - Soja",
        speciesId: 1,
        speciesName: "Soja (Glycine max)",
        cultivar: "TMG 7062 IPRO",
        organ: "Pecíolo da 3a folha",
        electrodeType: "Ag/AgCl",
        status: "GREEN",
        predictionClass: "HEALTHY",
        confidence: 0.965,
        actionRecommendation: "Planta em equilíbrio",
        batteryLevel: 94,
        telemetry: {
          soilMoisture: 56.4,
          airHumidity: 68.2,
          uvIndex: 4.8,
          temperature: 24.6
        },
        rawSignal: this.generateSyntheticSignal("HEALTHY", 6000),
        features: {},
        history24h: this.generateInitialTimeline("HEALTHY"),
        telemetryHistory: this.generateTelemetryHistory(56.4, 68.2, 4.8, 24.6),
        lastUpdated: new Date()
      },
      {
        sensorId: "ESP32-E8:31:CD:B4",
        plantId: "PLANT-SOJ-0102",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-01",
        plotName: "Talhão 01 - Soja",
        speciesId: 1,
        speciesName: "Soja (Glycine max)",
        cultivar: "TMG 7062 IPRO",
        organ: "Pecíolo da 3a folha",
        electrodeType: "Ag/AgCl",
        status: "GREEN",
        predictionClass: "HEALTHY",
        confidence: 0.942,
        actionRecommendation: "Planta em equilíbrio",
        batteryLevel: 88,
        telemetry: {
          soilMoisture: 52.1,
          airHumidity: 66.8,
          uvIndex: 4.9,
          temperature: 25.1
        },
        rawSignal: this.generateSyntheticSignal("HEALTHY", 6000),
        features: {},
        history24h: this.generateInitialTimeline("HEALTHY"),
        telemetryHistory: this.generateTelemetryHistory(52.1, 66.8, 4.9, 25.1),
        lastUpdated: new Date()
      },
      {
        sensorId: "ESP32-9C:F8:DB:12",
        plantId: "PLANT-MIL-0201",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-02",
        plotName: "Talhão 02 - Milho",
        speciesId: 2,
        speciesName: "Milho (Zea mays)",
        cultivar: "DKB 390 PRO3",
        organ: "Nervura central folha guia",
        electrodeType: "Platina",
        status: "YELLOW",
        predictionClass: "WATER_STRESS",
        confidence: 0.897,
        actionRecommendation: "Déficit hídrico detectado - Iniciar irrigação",
        batteryLevel: 76,
        telemetry: {
          soilMoisture: 21.3,
          airHumidity: 38.5,
          uvIndex: 8.2,
          temperature: 31.4
        },
        rawSignal: this.generateSyntheticSignal("WATER_STRESS", 6000),
        features: {},
        history24h: this.generateInitialTimeline("WATER_STRESS"),
        telemetryHistory: this.generateTelemetryHistory(21.3, 38.5, 8.2, 31.4),
        lastUpdated: new Date()
      },
      {
        sensorId: "ESP32-9C:F8:DB:33",
        plantId: "PLANT-MIL-0202",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-02",
        plotName: "Talhão 02 - Milho",
        speciesId: 2,
        speciesName: "Milho (Zea mays)",
        cultivar: "DKB 390 PRO3",
        organ: "Nervura central folha guia",
        electrodeType: "Platina",
        status: "GREEN",
        predictionClass: "HEALTHY",
        confidence: 0.918,
        actionRecommendation: "Planta em equilíbrio",
        batteryLevel: 82,
        telemetry: {
          soilMoisture: 36.8,
          airHumidity: 45.0,
          uvIndex: 7.9,
          temperature: 29.8
        },
        rawSignal: this.generateSyntheticSignal("HEALTHY", 6000),
        features: {},
        history24h: this.generateInitialTimeline("HEALTHY"),
        telemetryHistory: this.generateTelemetryHistory(36.8, 45.0, 7.9, 29.8),
        lastUpdated: new Date()
      },
      {
        sensorId: "ESP32-34:86:5D:77",
        plantId: "PLANT-VID-0301",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-03",
        plotName: "Talhão 03 - Videira",
        speciesId: 3,
        speciesName: "Videira (Vitis vinifera)",
        cultivar: "Cabernet Sauvignon",
        organ: "Ramo produtivo principal",
        electrodeType: "Ag/AgCl",
        status: "RED",
        predictionClass: "FUNGAL_ATTACK",
        confidence: 0.973,
        actionRecommendation: "Alerta fitopatológico - Inspecionar folíolos",
        batteryLevel: 69,
        telemetry: {
          soilMoisture: 62.0,
          airHumidity: 89.4,
          uvIndex: 2.1,
          temperature: 21.2
        },
        rawSignal: this.generateSyntheticSignal("FUNGAL_ATTACK", 6000),
        features: {},
        history24h: this.generateInitialTimeline("FUNGAL_ATTACK"),
        telemetryHistory: this.generateTelemetryHistory(62.0, 89.4, 2.1, 21.2),
        lastUpdated: new Date()
      },
      {
        sensorId: "ESP32-12:AB:44:89",
        plantId: "PLANT-CAF-0401",
        farmName: "Fazenda Santa Helena",
        plotId: "TALHAO-04",
        plotName: "Talhão 04 - Café",
        speciesId: 4,
        speciesName: "Café (Coffea arabica)",
        cultivar: "Catuaí Vermelho IAC 144",
        organ: "Caule ortotrópico",
        electrodeType: "Platina",
        status: "GREEN",
        predictionClass: "HEALTHY",
        confidence: 0.981,
        actionRecommendation: "Planta em equilíbrio",
        batteryLevel: 91,
        telemetry: {
          soilMoisture: 48.7,
          airHumidity: 62.1,
          uvIndex: 5.5,
          temperature: 23.9
        },
        rawSignal: this.generateSyntheticSignal("HEALTHY", 6000),
        features: {},
        history24h: this.generateInitialTimeline("HEALTHY"),
        telemetryHistory: this.generateTelemetryHistory(48.7, 62.1, 5.5, 23.9),
        lastUpdated: new Date()
      }
    ];

    // Compute initial features for each sensor
    this.fleet.forEach(sensor => {
      sensor.features = this.extractFeatures(sensor.rawSignal);
    });

    // Agronomic ground truth events log
    this.groundTruthEvents = [
      {
        id: "EVT-101",
        timestamp: new Date(Date.now() - 3600000 * 5),
        plotId: "TALHAO-02",
        plantId: "PLANT-MIL-0201",
        eventType: "IRRIGATION",
        eventTypeName: "Irrigação por Gotejamento",
        notes: "Gotejador acionado por 40 min após alerta semafórico amarelo."
      },
      {
        id: "EVT-102",
        timestamp: new Date(Date.now() - 3600000 * 2),
        plotId: "TALHAO-03",
        plantId: "PLANT-VID-0301",
        eventType: "FUNGICIDE",
        eventTypeName: "Aplicação Fitossanitária",
        notes: "Inspeção visual confirmou manchas de Míldio; calda cúprica aplicada."
      }
    ];

    this.startLoop();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn(this.fleet, this.groundTruthEvents));
  }

  startLoop() {
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      if (this.isRunning) {
        this.stepSimulation();
      }
    }, this.updateIntervalMs);
  }

  setSpeed(speedMultiplier) {
    this.updateIntervalMs = Math.max(200, Math.floor(2000 / speedMultiplier));
    this.startLoop();
  }

  togglePause() {
    this.isRunning = !this.isRunning;
    return this.isRunning;
  }

  setScenario(scenarioName) {
    this.scenario = scenarioName;
    this.applyScenario(scenarioName);
    this.notify();
  }

  applyScenario(scenarioName) {
    if (scenarioName === "WATER_STRESS") {
      // Force all sensors in Talhao 01 and 02 to water stress
      this.fleet.forEach(s => {
        if (s.plotId === "TALHAO-01" || s.plotId === "TALHAO-02") {
          s.status = "YELLOW";
          s.predictionClass = "WATER_STRESS";
          s.confidence = 0.93;
          s.actionRecommendation = "Déficit hídrico detectado - Iniciar irrigação";
          s.telemetry.soilMoisture = Math.max(12, s.telemetry.soilMoisture - 15);
          s.telemetry.temperature += 3.5;
          s.rawSignal = this.generateSyntheticSignal("WATER_STRESS", 6000);
          s.features = this.extractFeatures(s.rawSignal);
        }
      });
    } else if (scenarioName === "FUNGAL_ATTACK") {
      // Force Talhao 03 and Talhao 01 to fungal attack
      this.fleet.forEach(s => {
        if (s.plotId === "TALHAO-03" || s.plantId === "PLANT-SOJ-0102") {
          s.status = "RED";
          s.predictionClass = "FUNGAL_ATTACK";
          s.confidence = 0.98;
          s.actionRecommendation = "Alerta fitopatológico - Inspecionar folíolos";
          s.telemetry.airHumidity = 92.5;
          s.rawSignal = this.generateSyntheticSignal("FUNGAL_ATTACK", 6000);
          s.features = this.extractFeatures(s.rawSignal);
        }
      });
    } else if (scenarioName === "ANOMALY") {
      // Electrode anomaly
      const s = this.fleet[0];
      s.status = "YELLOW";
      s.predictionClass = "ANOMALY";
      s.confidence = 0.88;
      s.actionRecommendation = "Oscilação atípica de impedância - Checar eletrodo";
      s.rawSignal = this.generateSyntheticSignal("ANOMALY", 6000);
      s.features = this.extractFeatures(s.rawSignal);
    } else if (scenarioName === "DEFAULT") {
      // Reset back to baseline realistic state
      this.fleet[0].status = "GREEN";
      this.fleet[0].predictionClass = "HEALTHY";
      this.fleet[0].actionRecommendation = "Planta em equilíbrio";

      this.fleet[1].status = "GREEN";
      this.fleet[1].predictionClass = "HEALTHY";
      this.fleet[1].actionRecommendation = "Planta em equilíbrio";

      this.fleet[2].status = "YELLOW";
      this.fleet[2].predictionClass = "WATER_STRESS";
      this.fleet[2].actionRecommendation = "Déficit hídrico detectado - Iniciar irrigação";

      this.fleet[3].status = "GREEN";
      this.fleet[3].predictionClass = "HEALTHY";
      this.fleet[3].actionRecommendation = "Planta em equilíbrio";

      this.fleet[4].status = "RED";
      this.fleet[4].predictionClass = "FUNGAL_ATTACK";
      this.fleet[4].actionRecommendation = "Alerta fitopatológico - Inspecionar folíolos";

      this.fleet[5].status = "GREEN";
      this.fleet[5].predictionClass = "HEALTHY";
      this.fleet[5].actionRecommendation = "Planta em equilíbrio";

      this.fleet.forEach(s => {
        s.rawSignal = this.generateSyntheticSignal(s.predictionClass, 6000);
        s.features = this.extractFeatures(s.rawSignal);
      });
    }
  }

  stepSimulation() {
    const now = new Date();
    this.fleet.forEach(sensor => {
      sensor.lastUpdated = now;

      // Small natural telemetry jitter
      const tJitter = (Math.random() - 0.5) * 0.2;
      const hJitter = (Math.random() - 0.5) * 0.4;
      sensor.telemetry.temperature = parseFloat((sensor.telemetry.temperature + tJitter).toFixed(1));
      sensor.telemetry.airHumidity = parseFloat(Math.min(99, Math.max(10, sensor.telemetry.airHumidity + hJitter)).toFixed(1));

      // Battery slow drain simulation
      if (Math.random() < 0.05 && sensor.batteryLevel > 5) {
        sensor.batteryLevel = Math.max(1, sensor.batteryLevel - 0.1);
      }

      // Update telemetry history ring buffer
      sensor.telemetryHistory.push({
        time: now,
        soil: sensor.telemetry.soilMoisture,
        humidity: sensor.telemetry.airHumidity,
        temp: sensor.telemetry.temperature,
        uv: sensor.telemetry.uvIndex
      });
      if (sensor.telemetryHistory.length > 30) {
        sensor.telemetryHistory.shift();
      }

      // Re-generate fresh micro-windows for raw signal
      sensor.rawSignal = this.generateSyntheticSignal(sensor.predictionClass, 6000);
      sensor.features = this.extractFeatures(sensor.rawSignal);
    });

    this.notify();
  }

  triggerManualIngest(sensorId) {
    const sensor = this.fleet.find(s => s.sensorId === sensorId) || this.fleet[0];
    if (sensor) {
      sensor.lastUpdated = new Date();
      sensor.rawSignal = this.generateSyntheticSignal(sensor.predictionClass, 6000);
      sensor.features = this.extractFeatures(sensor.rawSignal);
      this.notify();
    }
  }

  addSensor(newSensorData) {
    const newSensor = {
      sensorId: newSensorData.sensorId,
      plantId: newSensorData.plantId,
      farmName: newSensorData.farmName || "Fazenda Santa Helena",
      plotId: newSensorData.plotId,
      plotName: newSensorData.plotName,
      speciesId: newSensorData.speciesId || 1,
      speciesName: newSensorData.speciesName,
      cultivar: newSensorData.cultivar || "Variedade Comercial",
      organ: newSensorData.organ || "Pecíolo da 3a folha",
      electrodeType: newSensorData.electrodeType || "Ag/AgCl",
      status: "GREEN",
      predictionClass: "HEALTHY",
      confidence: 0.95,
      actionRecommendation: "Planta em equilíbrio",
      batteryLevel: 100,
      telemetry: {
        soilMoisture: 50.0,
        airHumidity: 65.0,
        uvIndex: 5.0,
        temperature: 25.0
      },
      rawSignal: this.generateSyntheticSignal("HEALTHY", 6000),
      features: {},
      history24h: this.generateInitialTimeline("HEALTHY"),
      telemetryHistory: this.generateTelemetryHistory(50.0, 65.0, 5.0, 25.0),
      lastUpdated: new Date()
    };
    newSensor.features = this.extractFeatures(newSensor.rawSignal);
    this.fleet.push(newSensor);
    this.notify();
    return newSensor;
  }

  addGroundTruthEvent(eventData) {
    const newEvent = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      timestamp: new Date(),
      plotId: eventData.plotId,
      plantId: eventData.plantId,
      eventType: eventData.eventType,
      eventTypeName: eventData.eventTypeName,
      notes: eventData.notes
    };
    this.groundTruthEvents.unshift(newEvent);
    this.notify();
    return newEvent;
  }

  /**
   * Synthesizes 6,000 biological potential values (microvolts, uV) at 100 Hz.
   */
  generateSyntheticSignal(stateClass, count = 6000) {
    const signal = new Float32Array(count);
    const dt = 1.0 / this.samplingRateHz;

    let baseMean = 0;
    let baseAmplitude = 40;
    let slowFreq = 0.2; // VLF
    let noiseAmp = 8;
    let spikeProb = 0.002;
    let spikeAmp = 120;

    if (stateClass === "HEALTHY") {
      baseMean = 10;
      baseAmplitude = 35;
      slowFreq = 0.25;
      noiseAmp = 6;
      spikeProb = 0.0005;
      spikeAmp = 60;
    } else if (stateClass === "WATER_STRESS") {
      baseMean = -65; // Hyperpolarization
      baseAmplitude = 20;
      slowFreq = 0.1;
      noiseAmp = 14;
      spikeProb = 0.001;
      spikeAmp = 90;
    } else if (stateClass === "FUNGAL_ATTACK") {
      baseMean = 85; // Depolarization shift
      baseAmplitude = 75;
      slowFreq = 0.6;
      noiseAmp = 22;
      spikeProb = 0.015; // Frequent action potential bursts
      spikeAmp = 280;
    } else if (stateClass === "ANOMALY") {
      baseMean = 150;
      baseAmplitude = 120;
      slowFreq = 1.5;
      noiseAmp = 45;
      spikeProb = 0.03;
      spikeAmp = 450;
    }

    let currentSpike = 0;
    let spikeDecay = 0.92;

    for (let i = 0; i < count; i++) {
      const t = i * dt;
      // Multi-component baseline oscillation
      const slowWave = Math.sin(2 * Math.PI * slowFreq * t) * baseAmplitude;
      const midWave = Math.sin(2 * Math.PI * (slowFreq * 3.2) * t + 1.2) * (baseAmplitude * 0.4);
      const highWave = Math.cos(2 * Math.PI * 18.5 * t) * (baseAmplitude * 0.15);

      // Random thermal/biological noise
      const noise = (Math.random() - 0.5) * noiseAmp * 2;

      // Spike generator (Action potentials / Variation potentials)
      if (Math.random() < spikeProb && currentSpike === 0) {
        currentSpike = (Math.random() > 0.3 ? 1 : -1) * spikeAmp * (0.8 + Math.random() * 0.4);
      }

      currentSpike *= spikeDecay;
      if (Math.abs(currentSpike) < 1.0) currentSpike = 0;

      signal[i] = parseFloat((baseMean + slowWave + midWave + highWave + noise + currentSpike).toFixed(2));
    }

    return signal;
  }

  /**
   * Computes temporal and frequency domain features from 6000 points.
   */
  extractFeatures(signal) {
    const n = signal.length;
    if (n === 0) return {};

    let sum = 0;
    let min = signal[0];
    let max = signal[0];

    for (let i = 0; i < n; i++) {
      const v = signal[i];
      sum += v;
      if (v < min) min = v;
      if (v > max) max = v;
    }

    const mean = sum / n;
    let varianceSum = 0;
    let rmsSum = 0;
    let diffRmsSum = 0;

    for (let i = 0; i < n; i++) {
      const diff = signal[i] - mean;
      varianceSum += diff * diff;
      rmsSum += signal[i] * signal[i];

      if (i > 0) {
        const delta = signal[i] - signal[i - 1];
        diffRmsSum += delta * delta;
      }
    }

    const stdDev = Math.sqrt(varianceSum / n);
    const rms = Math.sqrt(rmsSum / n);
    const diffRms = Math.sqrt(diffRmsSum / (n - 1));
    const peakToPeak = max - min;

    // Approximate PSD bands (normalized power in arbitrary uV^2/Hz units)
    const basePower = (stdDev * stdDev);
    const psdTotal = parseFloat(basePower.toFixed(2));
    const psdVlf = parseFloat((basePower * 0.42).toFixed(2)); // 0.1 - 1 Hz
    const psdLf = parseFloat((basePower * 0.28).toFixed(2));  // 1 - 5 Hz
    const psdMf = parseFloat((basePower * 0.18).toFixed(2));  // 5 - 20 Hz
    const psdHf = parseFloat((basePower * 0.12).toFixed(2));  // 20 - 50 Hz

    return {
      mean: parseFloat(mean.toFixed(2)),
      stdDev: parseFloat(stdDev.toFixed(2)),
      rms: parseFloat(rms.toFixed(2)),
      diffRms: parseFloat(diffRms.toFixed(2)),
      peakToPeak: parseFloat(peakToPeak.toFixed(2)),
      min: parseFloat(min.toFixed(2)),
      max: parseFloat(max.toFixed(2)),
      psdTotal,
      psdVlf,
      psdLf,
      psdMf,
      psdHf,
      tdaf: parseFloat((stdDev / (Math.abs(mean) + 1.0)).toFixed(4))
    };
  }

  generateInitialTimeline(primaryStatus) {
    // 24 segments representing 24 hours
    const segments = [];
    for (let h = 0; h < 24; h++) {
      let st = "GREEN";
      if (primaryStatus === "WATER_STRESS") {
        st = h >= 11 && h <= 18 ? "YELLOW" : "GREEN";
      } else if (primaryStatus === "FUNGAL_ATTACK") {
        st = h >= 6 ? "RED" : (h >= 4 ? "YELLOW" : "GREEN");
      }
      segments.push({ hour: h, status: st });
    }
    return segments;
  }

  generateTelemetryHistory(baseSoil, baseHum, baseUv, baseTemp) {
    const history = [];
    const now = Date.now();
    for (let i = 29; i >= 0; i--) {
      const time = new Date(now - i * 60000);
      history.push({
        time,
        soil: parseFloat((baseSoil + (Math.random() - 0.5) * 1.5).toFixed(1)),
        humidity: parseFloat((baseHum + (Math.random() - 0.5) * 2.0).toFixed(1)),
        uv: parseFloat(Math.max(0, baseUv + (Math.random() - 0.5) * 0.5).toFixed(1)),
        temp: parseFloat((baseTemp + (Math.random() - 0.5) * 0.8).toFixed(1))
      });
    }
    return history;
  }
}

// Global simulator instance
window.BiosignalSimulator = new BiosignalSimulatorEngine();

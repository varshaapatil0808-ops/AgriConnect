// AgriConnect - Crop Advisory & Spray Calculator Controller
// Developer: Varsha Patil

const db = require('../db');

async function getPestLibrary(req, res) {
  try {
    const { crop, search } = req.query;
    let sql = 'SELECT * FROM advisory_pests';
    let conditions = [];
    let params = [];

    if (crop) {
      conditions.push('(crop_name_en LIKE ? OR crop_name_kn LIKE ?)');
      params.push(`%${crop}%`, `%${crop}%`);
    }

    if (search) {
      conditions.push('(pest_name_en LIKE ? OR pest_name_kn LIKE ? OR recommended_chemical_en LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY id ASC';

    const pests = db.queryAll(sql, params);
    return res.json({ success: true, count: pests.length, data: pests });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getCropCalendar(req, res) {
  try {
    const { crop, season } = req.query;
    let sql = 'SELECT * FROM advisory_calendar';
    let conditions = [];
    let params = [];

    if (crop) {
      conditions.push('crop_name LIKE ?');
      params.push(`%${crop}%`);
    }
    if (season) {
      conditions.push('season = ?');
      params.push(season);
    }
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    const calendar = db.queryAll(sql, params);
    return res.json({ success: true, data: calendar });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Interactive Spray Calculator API
async function calculateSpray(req, res) {
  try {
    const { equipmentCode, acres, crop, pestId } = req.body;
    const ac = Number(acres) || 1.0;

    let waterPerAcre = 150; // Litres
    let spraySpeedAcresHr = 3.0;
    let equipmentName = 'Power Knapsack';

    if (equipmentCode === 'agricultural_drone') {
      waterPerAcre = 12.0; // Ultra low volume (ULV)
      spraySpeedAcresHr = 5.0;
      equipmentName = 'Agricultural Drone';
    } else if (equipmentCode === 'tractor_mounted') {
      waterPerAcre = 250.0;
      spraySpeedAcresHr = 7.0;
      equipmentName = 'Tractor-Mounted Sprayer';
    } else {
      waterPerAcre = 160.0;
      spraySpeedAcresHr = 1.5;
      equipmentName = 'Power Knapsack Sprayer';
    }

    const totalWaterLitres = Math.round(waterPerAcre * ac);
    const estimatedHours = Math.round((ac / spraySpeedAcresHr) * 10) / 10;

    let pestInfo = null;
    if (pestId) {
      pestInfo = db.queryOne('SELECT * FROM advisory_pests WHERE id = ?', [pestId]);
    }

    return res.json({
      success: true,
      data: {
        acres: ac,
        equipmentCode,
        equipmentName,
        waterPerAcreLitres: waterPerAcre,
        totalWaterVolumeLitres: totalWaterLitres,
        totalWaterLitres: totalWaterLitres,
        estimatedExecutionHours: estimatedHours,
        recommendedChemical: pestInfo ? pestInfo.recommended_chemical_en : 'Standard Botanical Bio-spray / Neem Formulation',
        dosagePerAcre: pestInfo ? pestInfo.dosage_per_acre : '150-200 ml per acre',
        safetyPreHarvestIntervalDays: pestInfo ? pestInfo.safety_interval_days : 14,
        ppeChecklist: [
          'N95 or Dual Cartridge Chemical Respirator Mask',
          'Nitrile Chemical-Resistant Long Gloves',
          'Polycarbonate Eye Protection Goggles',
          'Waterproof Apron & Rubber Knee Boots',
          'Full-Sleeve Cotton Protective Overall'
        ]
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Weather-Aware Spray Rules Engine
async function checkWeatherRules(req, res) {
  try {
    const { windSpeedKmh, rainProbabilityPct, rainProbabilityPercent, temperatureC } = req.body;
    const wind = Number(windSpeedKmh) || 6.0;
    const rain = Number(rainProbabilityPct !== undefined ? rainProbabilityPct : rainProbabilityPercent) || 10;
    const temp = Number(temperatureC) || 28.0;

    let canSpray = true;
    let warnings = [];
    let recommendation = 'Optimal conditions for high-efficiency spraying.';

    if (wind > 15.0) {
      canSpray = false;
      warnings.push(`High wind speed (${wind} km/h). Excessive droplet drift hazard. Drones and boom sprayers must pause.`);
    } else if (wind > 10.0) {
      warnings.push(`Moderate breeze (${wind} km/h). Lower drone flight altitude to 1.5m and use anti-drift coarse nozzles.`);
    }

    if (rain > 40) {
      canSpray = false;
      warnings.push(`High rain probability (${rain}%). Rain wash-off risk within 4 hours. Chemical efficacy will be wasted.`);
    }

    if (temp > 35.0) {
      warnings.push(`High ambient temperature (${temp}°C). Increased evaporation and leaf burn hazard. Reschedule spray to early morning (6 AM - 9 AM) or late evening (4:30 PM - 6:30 PM).`);
    }

    const payload = {
      canSpray,
      isSafeToSpray: canSpray,
      windSpeedKmh: wind,
      rainProbabilityPct: rain,
      temperatureC: temp,
      statusLabel: canSpray ? 'FAVORABLE / ಸೂಕ್ತ ಪರಿಸ್ಥಿತಿ' : 'UNFAVORABLE / ಅಸಮರ್ಪಕ ಪರಿಸ್ಥಿತಿ',
      warnings,
      recommendation
    };

    return res.json({
      success: true,
      canSpray,
      isSafeToSpray: canSpray,
      data: payload,
      ...payload
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getPestLibrary,
  getCropCalendar,
  calculateSpray,
  checkWeatherRules
};

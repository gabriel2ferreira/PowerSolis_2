/**
 * UNIFIED HEALTH CALCULATION - SINGLE SOURCE OF TRUTH
 * This module standardizes equipment health calculation across the entire platform.
 * It perfectly replicates the logic originally found in EquipmentDetails.jsx.
 */

/**
 * Calculates equipment health score, percentage, status, and color based on standard variables.
 * 
 * Formula variables used:
 * - horas_operacao (Operating hours)
 * - tangente_perdas (Loss tangent)
 * - corrente_primario (Primary current)
 * - temperatura_ambiente (Ambient temperature)
 * - ponto_quente_externo (External hot spot)
 * 
 * Thresholds:
 * - Bom: 80% to 100%
 * - Atenção: 50% to 79.9%
 * - Crítico: < 50%
 * 
 * @param {Object} equipment - Equipment object containing api_config
 * @returns {Object} { score: number, percentage: number, status: string, color: string }
 */
export const calculateEquipmentHealth = (equipment) => {
  if (!equipment) {
    return { score: 0, percentage: 0, status: 'Crítico', color: '#ef4444' }; // default critical
  }
  
  const apiConfig = equipment.api_config || equipment || {};
  
  const {
    horas_operacao,
    tangente_perdas,
    corrente_primario,
    temperatura_ambiente,
    ponto_quente_externo,
  } = apiConfig;

  let healthScore = 100;

  // 1. Deduction based on operating hours (assuming 25 years ≈ 219,150 hours as baseline)
  if (horas_operacao) {
    const baselineHours = 25 * 365.25 * 24; // ≈ 219,150
    const degradation = (parseFloat(horas_operacao) / baselineHours) * 100;
    healthScore -= degradation;
  } else if (equipment.installation_date && equipment.equipment_lifespan) {
    // Fallback to age if no operating hours are logged
    const ageYears =
      (new Date() - new Date(equipment.installation_date)) / (1000 * 60 * 60 * 24 * 365.25);
    const degradation = (ageYears / equipment.equipment_lifespan) * 100;
    healthScore -= degradation;
  }

  // 2. Deductions based on other API parameters
  if (tangente_perdas && parseFloat(tangente_perdas) > 0.5) healthScore -= 10;
  if (temperatura_ambiente && parseFloat(temperatura_ambiente) > 40) healthScore -= 5;
  if (ponto_quente_externo && parseFloat(ponto_quente_externo) > 90) healthScore -= 15;
  if (corrente_primario && parseFloat(corrente_primario) > 1000) healthScore -= 5; // Penalty for high current

  // 3. Convert score to 0-100 percentage range bounds
  const percentage = Math.max(0, Math.min(100, Number(healthScore) || 0));

  // 4. Determine Status and Color based on strictly defined thresholds
  let status = 'Crítico';
  let color = '#ef4444'; // Tailwind red-500

  if (percentage >= 80) {
    status = 'Bom';
    color = '#22c55e'; // Tailwind green-500
  } else if (percentage >= 50) {
    status = 'Atenção';
    color = '#eab308'; // Tailwind yellow-500
  }

  return {
    score: healthScore,
    percentage,
    status,
    color
  };
};

/**
 * Counts equipment by health status using the unified calculation.
 * Ensures consistent counts across all dashboard cards and statistics.
 * 
 * @param {Array} equipments - Array of equipment objects
 * @returns {Object} counts of { good, attention, critical, total }
 */
export const countEquipmentByHealth = (equipments) => {
  const counts = { good: 0, attention: 0, critical: 0, total: 0 };
  
  if (!Array.isArray(equipments)) return counts;

  equipments.forEach(eq => {
    const { status } = calculateEquipmentHealth(eq);
    
    if (status === 'Bom') counts.good++;
    else if (status === 'Atenção') counts.attention++;
    else if (status === 'Crítico') counts.critical++;
    
    counts.total++;
  });
  
  return counts;
};
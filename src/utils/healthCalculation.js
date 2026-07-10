
import { calcularSaudeEquipamento, VIDA_UTIL_ISOLAMENTO_H } from './equipmentAging.js';

export const calculateEquipmentHealth = (equipment) => {
  if (!equipment) {
    return { 
      score: 0, percentage: 0, status: 'Crítico', color: '#ef4444',
      vidaRemanescenteAnos: 0, fatorAceleracao: 1, tempoModel: null, faaModel: null, estrategiaUsada: 'pior_caso',
      rawData: {}
    };
  }
  
  const apiConfig = equipment.api_config || equipment || {};
  
  const horas_operacao = parseFloat(apiConfig.horas_operacao) || 0;
  const ponto_quente_externo = parseFloat(apiConfig.ponto_quente_externo) || 25;
  const temperatura_ambiente = parseFloat(apiConfig.temperatura_ambiente) || 25;
  const vida_util_isolamento_h = parseFloat(apiConfig.vida_util_isolamento_h) || VIDA_UTIL_ISOLAMENTO_H;
  const estrategia_envelhecimento = apiConfig.estrategia_envelhecimento || 'pior_caso';
  const tangente_perdas = parseFloat(apiConfig.tangente_perdas) || 0;
  const corrente_primario = parseFloat(apiConfig.corrente_primario) || 0;
  const temp_ref = parseFloat(apiConfig.temp_ref) || 110;
  const vida_ref_anos = parseFloat(apiConfig.vida_ref_anos) || 25;

  const rawData = {
    horas_operacao,
    ponto_quente_externo,
    temperatura_ambiente,
    vida_util_isolamento_h,
    estrategia_envelhecimento,
    tangente_perdas,
    corrente_primario,
    temp_ref,
    vida_ref_anos
  };

  // Use dual model system
  const result = calcularSaudeEquipamento({
    horasOperacao: horas_operacao,
    thetaHotspotC: ponto_quente_externo,
    estrategia: estrategia_envelhecimento,
    vidaUtilH: vida_util_isolamento_h
  });

  // Additional penalty factors (backward compatibility)
  let penalty = 0;
  if (tangente_perdas > 0.5) penalty += 10;
  if (corrente_primario > 1000) penalty += 5;
  
  let finalPercentage = Math.max(0, result.saudePercentFinal - penalty);
  
  let status = 'Crítico';
  let color = '#ef4444'; // Tailwind red-500
  if (finalPercentage >= 80) {
    status = 'Bom';
    color = '#22c55e'; // Tailwind green-500
  } else if (finalPercentage >= 50) {
    status = 'Atenção';
    color = '#f97316'; // Tailwind orange-500
  }

  return {
    score: finalPercentage,
    percentage: finalPercentage,
    status: status,
    color: color,
    vidaRemanescenteAnos: result.vidaRemanescenteAnosFinal,
    fatorAceleracao: result.fatorAceleracao,
    tempoModel: result.tempoModel,
    faaModel: result.faaModel,
    estrategiaUsada: result.estrategiaUsada,
    rawData
  };
};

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

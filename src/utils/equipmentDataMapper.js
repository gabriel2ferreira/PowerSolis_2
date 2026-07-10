import { supabase } from '@/lib/customSupabaseClient';

const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const getCached = (key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
};

const setCache = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

/**
 * Fetches basic equipment list with optimized selective fields
 */
export const getAllEquipmentsBasic = async (forceRefresh = false) => {
  const cacheKey = 'all_equipments_basic';
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  try {
    const { data, error } = await supabase
      .from('equipments')
      .select(`
        id, name, status, location_name, city, state, 
        installation_date, equipment_lifespan, equipment_type_id, 
        last_health_percentage,
        equipment_types(id, name),
        equipment_api_config(horas_operacao, tangente_perdas, corrente_primario, temperatura_ambiente)
      `)
      .order('name');
      
    if (error) throw error;
    
    // Map api_config directly for the unified health calc
    const processedData = data.map(item => ({
      ...item,
      api_config: Array.isArray(item.equipment_api_config) ? item.equipment_api_config[0] : item.equipment_api_config
    }));
    
    setCache(cacheKey, processedData);
    return processedData;
  } catch (err) {
    console.error('Error fetching basic equipments:', err);
    return [];
  }
};

/**
 * Fetches a single equipment with ALL related data mapped
 */
export const getEquipmentWithAllData = async (equipmentId) => {
  try {
    const [eqRes, cfRes, apiConfRes] = await Promise.all([
      supabase.from('equipments').select('*, equipment_types(name)').eq('id', equipmentId).single(),
      supabase.from('custom_fields').select('*').eq('equipment_id', equipmentId),
      // Use maybeSingle to prevent PGRST116 when no API config exists
      supabase.from('equipment_api_config').select('*').eq('equipment_id', equipmentId).maybeSingle()
    ]);

    if (eqRes.error) throw eqRes.error;

    const equipment = eqRes.data;
    const customFields = cfRes.data || [];
    const apiConfig = apiConfRes.data || {};

    const cfMap = {};
    customFields.forEach(cf => {
      cfMap[cf.field_name] = cf.observations || '';
    });

    return {
      ...equipment,
      type_name: equipment.equipment_types?.name || 'Desconhecido',
      custom_fields: cfMap,
      api_config: apiConfig
    };
  } catch (err) {
    console.error('Error fetching comprehensive equipment data:', err);
    throw err;
  }
};

/**
 * Fetches equipment history with safe foreign key joins
 */
export const getEquipmentHistory = async (equipmentId) => {
  try {
    // Left join profiles to prevent errors if changed_by is null or profile doesn't exist
    const { data, error } = await supabase
      .from('equipment_history')
      .select('*, profiles:changed_by(name)')
      .eq('equipment_id', equipmentId)
      .order('changed_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching equipment history:', err);
    return [];
  }
};

/**
 * Helper to extract mapped display data
 */
export const mapEquipmentToDisplay = (fullData) => {
  if (!fullData) return null;
  return {
    basic: {
      name: fullData.name,
      type: fullData.type_name,
      manufacturer: fullData.custom_fields?.manufacturer || 'N/A',
      model: fullData.custom_fields?.model || 'N/A',
      serial_number: fullData.custom_fields?.serial_number || 'N/A',
      status: fullData.status || 'Desconhecido',
      location: fullData.location_name || 'N/A',
      city: fullData.city || 'N/A',
      state: fullData.state || 'N/A'
    },
    operational: {
      installation_date: fullData.installation_date,
      equipment_lifespan: fullData.equipment_lifespan,
      phase: fullData.phase || 'N/A',
      voltage_level: fullData.voltage_level || 'N/A',
      temperature: fullData.temperature || 'N/A',
      observations: fullData.observations || 'N/A'
    },
    apiConfig: {
      tangente_perdas: fullData.api_config?.tangente_perdas || 'N/A',
      corrente_primario: fullData.api_config?.corrente_primario || 'N/A',
      temperatura_ambiente: fullData.api_config?.temperatura_ambiente || 'N/A',
      horas_operacao: fullData.api_config?.horas_operacao || 'N/A',
      temp_ref: fullData.api_config?.temp_ref || 'N/A',
      vida_ref_anos: fullData.api_config?.vida_ref_anos || 'N/A',
      p: fullData.api_config?.p || 'N/A',
      ponto_quente_externo: fullData.api_config?.ponto_quente_externo || 'N/A'
    },
    customFieldsRaw: fullData.custom_fields || {}
  };
};
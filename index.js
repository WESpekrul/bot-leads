const { coletarLeads } = require('./crawler/coletor');
const { exportarExcel } = require('./services/excelService');

(async () => {
  console.log('🚀 Iniciando bot Transvias...');

  const leads = await coletarLeads();

  console.log(`📊 Leads capturados: ${leads.length}`);

  await exportarExcel(leads);

  console.log('✅ Excel gerado em /output/leads_transvias.xlsx');
})();
const ExcelJS = require('exceljs');
const fs = require('fs');

async function exportarExcel(dados) {
  if (!fs.existsSync('./output')) {
    fs.mkdirSync('./output');
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('LEADS TRANSVIAS');

  sheet.columns = [
    { header: 'NOME DA EMPRESA', key: 'nome_empresa', width: 40 },
    { header: 'EMAIL', key: 'email', width: 30 },
    { header: 'TELEFONE FIXO', key: 'telefone_fixo', width: 20 },
    { header: 'TELEFONE WHATSAPP', key: 'telefone_whatsapp', width: 25 }
  ];

  dados.forEach(item => sheet.addRow(item));

  await workbook.xlsx.writeFile('./output/leads_transvias.xlsx');
}

module.exports = { exportarExcel };
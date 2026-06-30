const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

async function exportarExcel(dados, outputPath = './output/leads_transvias.xlsx') {
  const directory = path.dirname(outputPath);

  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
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

  await workbook.xlsx.writeFile(outputPath);
}

module.exports = { exportarExcel };
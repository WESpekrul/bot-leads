const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const delay = require('./utils/delay');
const { exportarExcel } = require('./services/excelService');

// CLI simples: node bot.js --url <url> | --file <file> [--out <filename>]
async function scrollPage(page) {
	let previousHeight = 0;
	let same = 0;
	while (true) {
		const height = await page.evaluate(() => document.body.scrollHeight);
		await page.evaluate(() => window.scrollBy(0, 600));
		await delay(Math.floor(Math.random() * 2000) + 2000);
		const newHeight = await page.evaluate(() => document.body.scrollHeight);
		if (newHeight === height) same++; else same = 0;
		previousHeight = newHeight;
		if (same >= 4) break;
	}
}

async function extractFromPage(page) {
	return page.evaluate(() => {
		const texto = document.body.innerText || '';
		const html = document.documentElement.innerHTML || '';

		const emailMatch = html.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
		const emails = Array.from(new Set(emailMatch.map(e => e.trim())));

		const phoneMatch = texto.match(/(\+55\s?)?\(?\d{2}\)?\s?9?\d{4,5}-\d{4}/g) || [];
		const phones = Array.from(new Set(phoneMatch.map(p => p.trim())));

		const nameCandidates = [];
		const ogSite = document.querySelector('meta[property="og:site_name"]')?.content;
		const ogTitle = document.querySelector('meta[property="og:title"]')?.content;
		const title = document.title;
		if (ogSite) nameCandidates.push(ogSite);
		if (ogTitle) nameCandidates.push(ogTitle);
		if (title) nameCandidates.push(title);
		const h1 = document.querySelector('h1')?.innerText;
		if (h1) nameCandidates.push(h1);

		const nome = nameCandidates.find(Boolean) || '';

		// heurística simples para whatsapp vs fixo
		let whatsapp = '';
		let fixo = '';
		phones.forEach(n => {
			const limpo = n.replace(/\D/g, '');
			const numero = limpo.startsWith('55') ? limpo.substring(2) : limpo;
			if (numero.length >= 11 && numero[2] === '9') {
				if (!whatsapp) whatsapp = n;
			} else {
				if (!fixo) fixo = n;
			}
		});

		return {
			nome_empresa: nome.trim(),
			email: emails[0] || '',
			telefone_fixo: fixo,
			telefone_whatsapp: whatsapp
		};
	});
}

async function processUrls(urls, outFile) {
	const browser = await puppeteer.launch({
		headless: false,
		defaultViewport: null,
		args: ['--start-maximized', '--disable-blink-features=AutomationControlled']
	});

	const results = [];

	for (const url of urls) {
		const page = await browser.newPage();
		await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0 Safari/537.36');
		await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });

		try {
			console.log(`Navegando em: ${url}`);
			await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
			await delay(2000 + Math.floor(Math.random() * 3000));
			await scrollPage(page);
			const data = await extractFromPage(page);
			data._url = url;
			results.push(data);
			console.log('Coletado:', data);
		} catch (err) {
			console.error(`Erro em ${url}:`, err.message);
		} finally {
			await page.close();
		}
	}

	await browser.close();

	// garante pasta
	if (!outFile) outFile = './output/leads_generic.xlsx';
	await exportarExcel(results.map(({_url, ...rest}) => rest));
	console.log(`Excel gerado em ${outFile}`);
}

function parseArgs(argv) {
	const args = { urls: [], out: null };
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === '--url' || a === '-u') { args.urls.push(argv[++i]); }
		else if (a === '--file' || a === '-f') { args.file = argv[++i]; }
		else if (a === '--out' || a === '-o') { args.out = argv[++i]; }
	}
	return args;
}

async function main() {
	const argv = parseArgs(process.argv.slice(2));
	let urls = [];
	if (argv.file) {
		const content = fs.readFileSync(path.resolve(argv.file), 'utf8');
		urls = content.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
	}
	if (argv.urls && argv.urls.length) urls = urls.concat(argv.urls);

	if (!urls.length) {
		console.log('Uso: node bot.js --url <url> | --file <arquivo_com_urls> [--out <arquivo_saida.xlsx>]');
		process.exit(1);
	}

	const out = argv.out || './output/leads_generic.xlsx';
	await processUrls(urls, out);
}

if (require.main === module) {
	main();
}

module.exports = { processUrls };
const puppeteer = require('puppeteer');
const delay = require('../utils/delay');

async function randomDelay(min,max){

    const tempo=
    Math.floor(
        Math.random()*
        (max-min+1)
    )+min;

    return delay(tempo);

}

async function scrollHumano(page){

    let alturaAnterior=0;

    let semMudanca=0;

    while(true){

        const alturaAtual=
        await page.evaluate(
            ()=>document.body.scrollHeight
        );

        console.log(
            'Altura:',
            alturaAtual
        );

        // scroll pequeno simulando leitura
        await page.evaluate(()=>{

            window.scrollBy(
                0,
                500
            );

        });

        // espera aleatória
        await randomDelay(
            2500,
            5000
        );

        const novaAltura=
        await page.evaluate(
            ()=>document.body.scrollHeight
        );

        if(
            novaAltura===
            alturaAtual
        ){

            semMudanca++;

            console.log(
              `Sem mudança: ${semMudanca}`
            );

        }else{

            semMudanca=0;

        }

        alturaAnterior=
        novaAltura;

        // só encerra após
        // várias confirmações
        if(
            semMudanca>=8
        ){

            console.log(
            'Scroll finalizado'
            );

            break;
        }

    }

}

async function coletarLeads(){

    const browser=
    await puppeteer.launch({

        headless:false,

        defaultViewport:null,

        args:[

            '--start-maximized',

            '--disable-blink-features=AutomationControlled',

            '--no-sandbox',

            '--disable-setuid-sandbox'

        ]

    });

    const page=
    await browser.newPage();

    await page.setUserAgent(

'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0 Safari/537.36'

    );

    // remove flag webdriver
    await page.evaluateOnNewDocument(()=>{

        Object.defineProperty(
            navigator,
            'webdriver',
            {
                get:()=>false
            }
        );

    });

    console.log(
    'Simulando navegação...'
    );

    // navegação humana inicial
    await page.goto(
        'https://www.google.com',
        {
            waitUntil:'networkidle2'
        }
    );

    await randomDelay(
        4000,
        7000
    );

    await page.goto(
'https://www.transvias.com.br/transportadoras/estados/minas-gerais',
        {
            waitUntil:'networkidle2'
        }
    );

    await randomDelay(
        5000,
        8000
    );

    console.log(
    'Carregando resultados...'
    );

    await scrollHumano(
        page
    );

    console.log(
    'Coletando dados...'
    );

    const leads=
    await page.evaluate(()=>{

        const cards=
        document.querySelectorAll(
        '.m-boxCompany__A'
        );

        const lista=[];

        cards.forEach(card=>{

            const texto=
            card.innerText||'';

            const html=
            card.innerHTML||'';

            let nome=
            card.querySelector(
'.m-boxCompany__A__info__name'
            )?.innerText?.trim();

            if(!nome){

                nome=
                card.querySelector(
                'h2,h3,h4,a'
                )?.innerText?.trim();

            }

            const email=
            html.match(
/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
            )?.[0] || '';

            const numeros=
            texto.match(
/(\+55\s?)?\(?\d{2}\)?\s?9?\d{4,5}-\d{4}/g
            ) || [];

            let fixo='';

            let whatsapp='';

            numeros.forEach(n=>{

                const limpo=
                n.replace(/\D/g,'');

                const numero=
                limpo.startsWith('55')
                ?limpo.substring(2)
                :limpo;

                if(
                    numero.length>=11 &&
                    numero[2]==='9'
                ){

                    if(!whatsapp){

                        whatsapp=n;

                    }

                }else{

                    if(!fixo){

                        fixo=n;

                    }

                }

            });

            if(nome){

                lista.push({

                    nome_empresa:nome,

                    email,

                    telefone_fixo:fixo,

                    telefone_whatsapp:whatsapp

                });

            }

        });

        return lista;

    });

    await browser.close();

    return Array.from(

        new Map(

            leads.map(
            x=>[
            x.nome_empresa,
            x
            ]
            )

        ).values()

    );

}

module.exports={
    coletarLeads
};
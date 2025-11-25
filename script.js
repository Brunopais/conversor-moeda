/* =========== CONFIG =========== */
const API_KEY = "f935d10baea3e72ac659c516";
const BASE_URL = `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/BRL`;

/* elementos */
const valorInput = document.getElementById('valor');
const currencyBtns = document.querySelectorAll('.currency-btn');
const converterBtn = document.getElementById('converterBtn');
const resultText = document.getElementById('resultText');
const rateText = document.getElementById('rateText');
const listaHistorico = document.getElementById('lista-historico');
const ctx = document.getElementById('historyChart').getContext('2d');

let moedaSelecionada = null;
let chartInstance = null;

/* seleciona moeda ao clicar */
currencyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        currencyBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        moedaSelecionada = btn.dataset.currency;
    });
});

/* evento do botão converter */
converterBtn.addEventListener('click', async () => {
    const valor = parseFloat(valorInput.value);
    if (!valor || valor <= 0) {
        resultText.textContent = 'Digite um valor válido em BRL';
        rateText.textContent = '';
        return;
    }
    if (!moedaSelecionada) {
        resultText.textContent = 'Selecione uma moeda';
        rateText.textContent = '';
        return;
    }

    try {
        const res = await fetch(BASE_URL);
        if (!res.ok) throw new Error('Erro na API de taxa atual');
        const json = await res.json();
        const taxa = json.conversion_rates[moedaSelecionada];
        if (!taxa) throw new Error('Moeda não disponível');

        const convertido = (valor * taxa).toFixed(4);
        resultText.textContent =
            `R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} = ${convertido} ${moedaSelecionada}`;

        rateText.textContent = `1 BRL = ${taxa.toFixed(6)} ${moedaSelecionada}`;

        // histórico pela Frankfurter API (sem erros)
        await carregarHistorico(moedaSelecionada);

    } catch (err) {
        console.error(err);
        resultText.textContent = 'Erro ao buscar taxa.';
        rateText.textContent = '';
    }
});


/* ========= HISTÓRICO: FRANKFURTER API (FUNCIONA SEMPRE) ========= */
async function carregarHistorico(moeda) {
    listaHistorico.innerHTML = '<li style="padding:12px">Carregando histórico...</li>';

    // gerar últimos 15 dias
    const hoje = new Date();
    const end = hoje.toISOString().split("T")[0];

    const inicio = new Date();
    inicio.setDate(inicio.getDate() - 15);
    const start = inicio.toISOString().split("T")[0];

    // Frankfurter API
    const url = `https://api.frankfurter.app/${start}..${end}?from=BRL&to=${moeda}`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('Erro ao carregar histórico');
        const data = await res.json();

        const dates = Object.keys(data.rates).sort((a, b) => new Date(a) - new Date(b));

        const labels = [];
        const values = [];

        listaHistorico.innerHTML = '';

        dates.forEach(d => {
            const v = data.rates[d][moeda];
            labels.push(d);
            values.push(v);

            const li = document.createElement("li");
            li.innerHTML = `<small>${d}</small><strong>${v.toFixed(4)}</strong>`;
            listaHistorico.appendChild(li);
        });

        renderChart(labels, values, moeda);

    } catch (err) {
        console.error(err);
        listaHistorico.innerHTML = '<li style="padding:12px">Erro ao carregar histórico.</li>';
        if (chartInstance) chartInstance.destroy();
    }
}


/* ========== GRÁFICO ========== */
function renderChart(labels, values, moeda) {
    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: `BRL → ${moeda}`,
                data: values,
                borderColor: 'rgba(30,75,216,1)',
                backgroundColor: 'rgba(30,75,216,0.15)',
                tension: 0.25,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

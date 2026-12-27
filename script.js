
// Elementos do formulário

const animal = document.getElementById("animal");
const servico = document.getElementById("servico");
const valor = document.getElementById("valor");
const adicionais = document.getElementById("adicionais");
const formulario = document.getElementById("formulario");
const data = document.getElementById("data");
const horario = document.getElementById("horario");

// Serviços para cães

const servicosCaes = [
    { nome: "Banho", preco: 35 },
    { nome: "Banho + Tosa Higiênica", preco: 40 },
    { nome: "Banho + Tosa Completa", preco: 50 },
    { nome: "Banho + Tosa Completa com nós", preco: 60, variavel: true },
    { nome: "Tosa na Tesoura", preco: 80 }
];

// Serviços para gatos

const servicosGatos = [
    { nome: "Banho - Pelo Médio", preco: 65 },
    { nome: "Banho - Pelo Longo", preco: 75 },
    { nome: "Banho - Pelo Muito Longo", preco: 85 },
    { nome: "Desembolo de nós", preco: 20, variavel: true }
];

// Serviços adicionais

const adicionaisCaes = [
    { nome: "Corte de unhas", preco: 5 },
    { nome: "Higienização dos ouvidos", preco: 5 },
    { nome: "Penteado", preco: 5 }
];

const adicionaisGatos = [
    { nome: "Corte de unhas", preco: 10 },
    { nome: "Higienização das orelhas", preco: 10 }
];

const horarios = [
    "09:00", "10:00", "11:00", "13:00",
    "14:00", "15:00", "16:00", "17:00"
];

// Formatar valores em reais

function formatarValor(numero) {
    return numero.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Recuperar agendamentos salvos

function buscarAgendamentos() {
    return JSON.parse(
        localStorage.getItem("agendamentos") || "[]"
    );
}

// Obter data atual

function dataAtual() {
    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

data.min = dataAtual();

// Atualizar serviços conforme o animal

animal.addEventListener("change", function () {

    servico.innerHTML =
        '<option value="">Selecione o serviço</option>';

    adicionais.innerHTML = "";

    let lista = [];
    let extras = [];

    if (animal.value === "cao") {
        lista = servicosCaes;
        extras = adicionaisCaes;
    } else if (animal.value === "gato") {
        lista = servicosGatos;
        extras = adicionaisGatos;
    }

    lista.forEach(function (item) {

        const opcao = document.createElement("option");

        opcao.textContent = item.nome;
        opcao.value = item.preco;
        opcao.dataset.variavel = item.variavel || false;

        servico.appendChild(opcao);

    });

    extras.forEach(function (item) {

        adicionais.innerHTML += `
            <label>
                <input type="checkbox"
                       class="extra"
                       value="${item.preco}"
                       data-nome="${item.nome}">
                ${item.nome} - ${formatarValor(item.preco)}
            </label>
        `;

    });

    if (!animal.value) {
        adicionais.innerHTML =
            "<p>Selecione o tipo de animal.</p>";
    }

    calcularTotal();

});

// Calcular valor total

function calcularTotal() {

    let total = Number(servico.value);

    const selecionados = document.querySelectorAll(
        ".extra:checked"
    );

    selecionados.forEach(function (item) {
        total += Number(item.value);
    });

    const opcao = servico.selectedOptions[0];

    const variavel = opcao &&
        opcao.dataset.variavel === "true";

    valor.textContent =
        (variavel ? "A partir de " : "") +
        formatarValor(total);

    return total;

}

servico.addEventListener("change", calcularTotal);
adicionais.addEventListener("change", calcularTotal);

// Atualizar horários disponíveis

function atualizarHorarios() {

    horario.innerHTML =
        '<option value="">Selecione um horário</option>';

    if (!data.value) return;

    const agendamentos = buscarAgendamentos();

    horarios.forEach(function (hora) {

        const ocupado = agendamentos.some(function (item) {
            return item.data === data.value &&
                   item.horario === hora &&
                   item.status !== "Cancelado";
        });

        const passou =
            new Date(`${data.value}T${hora}`) <= new Date();

        const opcao = document.createElement("option");

        opcao.value = hora;
        opcao.textContent = hora;

        if (ocupado || passou) {
            opcao.disabled = true;
            opcao.textContent += ocupado
                ? " - Indisponível"
                : " - Encerrado";
        }

        horario.appendChild(opcao);

    });

}

data.addEventListener("change", atualizarHorarios);

atualizarHorarios();

// Confirmar agendamento

formulario.addEventListener("submit", function (evento) {

    evento.preventDefault();

    const agendamentos = buscarAgendamentos();

    const ocupado = agendamentos.some(function (item) {
        return item.data === data.value &&
               item.horario === horario.value &&
               item.status !== "Cancelado";
    });

    if (ocupado) {
        alert("Esse horário já está reservado.");
        atualizarHorarios();
        return;
    }

    if (
        !horarios.includes(horario.value) ||
        new Date(`${data.value}T${horario.value}`) <= new Date()
    ) {
        alert("Selecione uma data e um horário válidos.");
        atualizarHorarios();
        return;
    }

    const extras = Array.from(
        document.querySelectorAll(".extra:checked")
    ).map(function (item) {
        return item.dataset.nome;
    });

    const novoAgendamento = {

        id: Date.now(),

        responsavel:
            document.getElementById("responsavel").value,

        telefone:
            document.getElementById("telefone").value,

        pet:
            document.getElementById("pet").value,

        animal: animal.value,

        servico: servico.selectedOptions[0].textContent,

        adicionais: extras,

        data: data.value,

        horario: horario.value,

        valor: calcularTotal(),

        valorVariavel:
            servico.selectedOptions[0].dataset.variavel === "true",

        status: "Agendado"

    };

    agendamentos.push(novoAgendamento);

    localStorage.setItem(
        "agendamentos",
        JSON.stringify(agendamentos)
    );

  document.getElementById("modalSucesso").showModal();

    formulario.reset();

    servico.innerHTML =
        '<option value="">Selecione o serviço</option>';

    adicionais.innerHTML =
        "<p>Selecione o tipo de animal.</p>";

    valor.textContent = "R$ 0,00";

    atualizarHorarios();

});

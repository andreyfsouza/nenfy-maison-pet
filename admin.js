
// Recuperar os agendamentos

function buscarAgendamentos() {
    return JSON.parse(
        localStorage.getItem("agendamentos") || "[]"
    );
}

// Formatar valores

function formatarValor(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Formatar datas

function formatarData(data) {
    return data.split("-").reverse().join("/");
}

// Proteger textos digitados pelos clientes

function escapar(texto) {
    const div = document.createElement("div");
    div.textContent = String(texto ?? "");
    return div.innerHTML;
}

// Atualizar indicadores

function atualizarIndicadores(agendamentos) {

    const pendentes = agendamentos.filter(
        item => item.status === "Agendado"
    );

    const concluidos = agendamentos.filter(
        item => item.status === "Concluído"
    );

    const prevista = pendentes.reduce(
        (total, item) => total + Number(item.valor), 0
    );

    const realizada = concluidos.reduce(
        (total, item) => total + Number(item.valor), 0
    );

    document.getElementById("total-agendamentos")
        .textContent = pendentes.length;

    document.getElementById("total-concluidos")
        .textContent = concluidos.length;

    document.getElementById("receita-prevista")
        .textContent = formatarValor(prevista);

    document.getElementById("receita-realizada")
        .textContent = formatarValor(realizada);

}

// Exibir agendamentos

function carregarAgendamentos() {

    const agendamentos = buscarAgendamentos();

    atualizarIndicadores(agendamentos);

    const lista = document.getElementById(
        "lista-agendamentos"
    );

    const filtroData = document.getElementById(
        "filtro-data"
    ).value;

    const filtroStatus = document.getElementById(
        "filtro-status"
    ).value;

    const filtrados = agendamentos.filter(item => {

        return (!filtroData || item.data === filtroData) &&
               (!filtroStatus || item.status === filtroStatus);

    });

    filtrados.sort((a, b) => {
        return (a.data + a.horario)
            .localeCompare(b.data + b.horario);
    });

    lista.innerHTML = "";

    if (filtrados.length === 0) {

        lista.innerHTML = `
            <div class="vazio">
                <p>Nenhum agendamento encontrado. 🐾</p>
            </div>
        `;

        return;

    }

    filtrados.forEach(item => {

        const classeStatus =
            item.status === "Concluído" ? "concluido" :
            item.status === "Cancelado" ? "cancelado" : "";

        const adicionais =
            (item.adicionais || []).join(", ") || "Nenhum";

        const cartao = document.createElement("div");

        cartao.className = "atendimento";

        cartao.innerHTML = `
            <div class="atendimento-topo">

                <h3>
                    ${item.animal === "cao" ? "🐶" : "🐱"}
                    ${escapar(item.pet)}
                </h3>

                <span class="status ${classeStatus}">
                    ${escapar(item.status)}
                </span>

            </div>

            <p><b>Responsável:</b> ${escapar(item.responsavel)}</p>

            <p><b>WhatsApp:</b> ${escapar(item.telefone)}</p>

            <p><b>Serviço:</b> ${escapar(item.servico)}</p>

            <p><b>Adicionais:</b> ${escapar(adicionais)}</p>

            <p>
                <b>Data:</b> ${escapar(formatarData(item.data))}
                às ${escapar(item.horario)}
            </p>

            <p>
                <b>Valor:</b>
                ${item.valorVariavel ? "A partir de " : ""}
                ${formatarValor(item.valor)}
            </p>

            <div class="acoes"></div>
        `;

      
const acoes = cartao.querySelector(".acoes");

if (item.status === "Agendado") {

    const concluir = document.createElement("button");
    concluir.className = "btn-concluir";
    concluir.textContent = "Concluir atendimento";

    concluir.onclick = () =>
        alterarStatus(item.id, "Concluído");

    const cancelar = document.createElement("button");
    cancelar.className = "btn-cancelar";
    cancelar.textContent = "Cancelar";

    cancelar.onclick = () =>
        alterarStatus(item.id, "Cancelado");


const editar = document.createElement("button");
editar.className = "btn-editar";
editar.textContent = "Editar";

editar.onclick = () =>
    editarAgendamento(item.id);

acoes.append(concluir, editar, cancelar);

}

const excluir = document.createElement("button");
excluir.className = "btn-excluir";
excluir.textContent = "Excluir";

excluir.onclick = () =>
    excluirAgendamento(item.id);

acoes.appendChild(excluir);



        lista.appendChild(cartao);

    });

}

// Alterar status do atendimento

async function alterarStatus(id, novoStatus) {

    const agendamentos = buscarAgendamentos();

    const item = agendamentos.find(
        agendamento => agendamento.id === id
    );

    if (!item || item.status !== "Agendado") return;

   if (!(await confirmarAlteracao(novoStatus))) {
    return;
}

    if (novoStatus === "Concluído") {

        const resposta = await solicitarPagamento(item.valor); 

        if (resposta === null) return;

        const recebido = Number(
            resposta.trim().replace(",", ".")
        );

        if (
            resposta.trim() === "" ||
            !Number.isFinite(recebido) ||
            recebido < 0
        ) {
            alert("Informe um valor válido.");
            return;
        }

        item.valor = recebido;
        item.valorVariavel = false;
        item.dataConclusao = new Date().toISOString();

    }

    item.status = novoStatus;

    localStorage.setItem(
        "agendamentos",
        JSON.stringify(agendamentos)
    );

    carregarAgendamentos();

}

// Excluir agendamento

async function excluirAgendamento(id) {

    const agendamentos = buscarAgendamentos();

    const item = agendamentos.find(
        agendamento => agendamento.id === id
    );

    if (!item) return;

    const mensagem = item.status === "Concluído"
        ? "Excluir este atendimento também removerá sua receita do financeiro. Deseja continuar?"
        : "Deseja excluir este agendamento definitivamente?";

if (!(await confirmarAlteracao("Excluir", mensagem))) return;

    const atualizados = agendamentos.filter(
        agendamento => agendamento.id !== id
    );

    localStorage.setItem(
        "agendamentos",
        JSON.stringify(atualizados)
    );

    carregarAgendamentos();
    atualizarFinanceiro();

}

// Atualizar filtros

document.getElementById("filtro-data")
    .addEventListener("change", carregarAgendamentos);

document.getElementById("filtro-status")
    .addEventListener("change", carregarAgendamentos);

// Atualizar quando outra aba registrar um agendamento

window.addEventListener("storage", carregarAgendamentos);

// Carregar painel ao abrir

carregarAgendamentos();

// =================================
// CONTROLE FINANCEIRO
// =================================

const formDespesa = document.getElementById("form-despesa");
const mesFinanceiro = document.getElementById("mes-financeiro");
const dataDespesa = document.getElementById("data-despesa");

// Obter a data atual

function obterDataLocal(data = new Date()) {

    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;

}

mesFinanceiro.value = obterDataLocal().slice(0, 7);
dataDespesa.value = obterDataLocal();

// Recuperar despesas armazenadas

function buscarDespesas() {

    return JSON.parse(
        localStorage.getItem("despesas") || "[]"
    );

}

// Atualizar o financeiro

function atualizarFinanceiro() {

    const mes = mesFinanceiro.value;

    const agendamentos = buscarAgendamentos();
    const despesas = buscarDespesas();

    // Receitas dos atendimentos concluídos no mês

    const receitasMes = agendamentos.filter(item => {

        if (item.status !== "Concluído") return false;

        const dataRecebimento = item.dataConclusao
            ? obterDataLocal(new Date(item.dataConclusao))
            : item.data;

        return dataRecebimento.startsWith(mes);

    });

    const totalReceitas = receitasMes.reduce(
        (total, item) => total + Number(item.valor), 0
    );

    // Despesas do mês selecionado

    const despesasMes = despesas.filter(
        item => item.data.startsWith(mes)
    );

    const totalDespesas = despesasMes.reduce(
        (total, item) => total + Number(item.valor), 0
    );

    const resultado = totalReceitas - totalDespesas;

    // Atualizar os indicadores

    document.getElementById("receitas-mes")
        .textContent = formatarValor(totalReceitas);

    document.getElementById("despesas-mes")
        .textContent = formatarValor(totalDespesas);

    const campoResultado =
        document.getElementById("resultado-mes");

    campoResultado.textContent = formatarValor(resultado);

    campoResultado.className =
        resultado >= 0 ? "positivo" : "negativo";

    // Exibir as despesas

    const lista = document.getElementById("lista-despesas");

    lista.innerHTML = "";

    if (despesasMes.length === 0) {

        lista.innerHTML = `
            <div class="vazio">
                <p>Nenhuma despesa registrada neste período.</p>
            </div>
        `;

        return;

    }

    despesasMes.sort(
        (a, b) => b.data.localeCompare(a.data)
    );

    despesasMes.forEach(item => {

        const cartao = document.createElement("div");

        cartao.className = "despesa";

        cartao.innerHTML = `
            <div>
                <h4>${escapar(item.descricao)}</h4>
                <p>
                    ${escapar(item.categoria)} •
                    ${escapar(formatarData(item.data))}
                </p>
            </div>

            <strong>${formatarValor(item.valor)}</strong>
        `;

        const excluir = document.createElement("button");

        excluir.className = "btn-excluir";
        excluir.textContent = "Excluir";

        excluir.onclick = () => excluirDespesa(item.id);

        cartao.appendChild(excluir);

        lista.appendChild(cartao);

    });

}

// Registrar uma nova despesa

formDespesa.addEventListener("submit", function (evento) {

    evento.preventDefault();

    const descricao = document.getElementById(
        "descricao-despesa"
    ).value.trim();

    const categoria = document.getElementById(
        "categoria-despesa"
    ).value;

    const valor = Number(
        document.getElementById("valor-despesa").value
    );

    if (!descricao || !Number.isFinite(valor) || valor <= 0) {

        alert("Informe uma descrição e um valor válido.");
        return;

    }

    const despesas = buscarDespesas();

    despesas.push({

        id: Date.now(),
        descricao: descricao,
        categoria: categoria,
        valor: valor,
        data: dataDespesa.value

    });

    localStorage.setItem(
        "despesas",
        JSON.stringify(despesas)
    );

    mesFinanceiro.value = dataDespesa.value.slice(0, 7);

    formDespesa.reset();

    dataDespesa.value = obterDataLocal();

    atualizarFinanceiro();

  document.getElementById("modalSucessoDespesa").showModal();

});

// Excluir uma despesa


async function excluirDespesa(id) {

    const mensagem =
        "Deseja excluir esta despesa definitivamente? O resultado financeiro será atualizado.";

    if (!(await confirmarAlteracao("ExcluirDespesa", mensagem))) {
        return;
    }

    const despesas = buscarDespesas().filter(
        item => item.id !== id
    );

    localStorage.setItem(
        "despesas",
        JSON.stringify(despesas)
    );

    atualizarFinanceiro();

}


// Atualizar ao trocar o mês

mesFinanceiro.addEventListener(
    "change", atualizarFinanceiro
);

// Atualizar ao receber informações de outra aba

window.addEventListener(
    "storage", atualizarFinanceiro
);

// Integrar com a conclusão dos atendimentos

const carregarAgendamentosOriginal = carregarAgendamentos;

carregarAgendamentos = function () {

    carregarAgendamentosOriginal();

    atualizarFinanceiro();

};

// Carregar o financeiro ao abrir a página

atualizarFinanceiro();

// Confirmação personalizada


function confirmarAlteracao(novoStatus, mensagem = "") {

    const modal = document.getElementById("modalConfirmacao");
    const titulo = document.getElementById("tituloConfirmacao");
    const texto = document.getElementById("textoConfirmacao");
    const icone = document.getElementById("iconeConfirmacao");
    const botao = document.getElementById("botaoConfirmar");

    const concluir = novoStatus === "Concluído";
    const excluir = novoStatus === "Excluir";
    const excluirDespesa = novoStatus === "ExcluirDespesa";

    titulo.textContent = excluirDespesa
        ? "Excluir despesa?"
        : excluir
            ? "Excluir agendamento?"
            : concluir
                ? "Concluir atendimento?"
                : "Cancelar atendimento?";

    texto.textContent = excluir || excluirDespesa
        ? mensagem
        : concluir
            ? "Confirme a conclusão para informar o valor recebido e atualizar o financeiro."
            : "Deseja realmente cancelar este agendamento?";

    icone.textContent = excluir || excluirDespesa
        ? "🗑️"
        : concluir ? "✓" : "!";

    botao.textContent = excluir || excluirDespesa
        ? "Confirmar exclusão"
        : "Confirmar";

    botao.classList.toggle("perigo", !concluir);

    return new Promise(resolve => {

        modal.returnValue = "voltar";

        modal.addEventListener("close", () => {
            resolve(modal.returnValue === "confirmar");
        }, { once: true });

        modal.showModal();

    });

}


function solicitarPagamento(valorInicial) {

    return new Promise((resolve) => {

        const modal = document.getElementById("modalPagamento");
        const campo = document.getElementById("valorRecebido");
        const previsto = document.getElementById("valorPrevisto");


        previsto.textContent = Number(valorInicial).toLocaleString(
            "pt-BR",
            {
                style: "currency",
                currency: "BRL"
            }
        );

        campo.value = Number(valorInicial).toFixed(2);

        document.getElementById("voltarPagamento").onclick = () => {
            modal.close();
        };

        document.getElementById("confirmarPagamento").onclick = () => {

            const recebido = Number(campo.value);

            if (
                campo.value.trim() === "" ||
                !Number.isFinite(recebido) ||
                recebido < 0
            ) {
                campo.setCustomValidity("Informe um valor válido.");
                campo.reportValidity();
                return;
            }

            resolve(campo.value);
            modal.close();

        };

        campo.oninput = () => {
            campo.setCustomValidity("");
        };

        campo.setCustomValidity("");

        modal.addEventListener("close", () => {
            resolve(null);
        }, { once: true });

        modal.showModal();

    });

}


// Menu compacto para celular

const btnMenu = document.getElementById("btnMenu");
const navegacaoMenu = document.getElementById("navegacaoMenu");

if (btnMenu && navegacaoMenu) {

    btnMenu.addEventListener("click", () => {

        const aberto = navegacaoMenu.classList.toggle("aberto");

        btnMenu.textContent = aberto ? "✕" : "☰";

        btnMenu.setAttribute("aria-expanded", String(aberto));
        btnMenu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");

    });

    navegacaoMenu.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            navegacaoMenu.classList.remove("aberto");

            btnMenu.textContent = "☰";
            btnMenu.setAttribute("aria-expanded", "false");
            btnMenu.setAttribute("aria-label", "Abrir menu");

        });

    });

}




// =================================
// EDIÇÃO DE AGENDAMENTOS
// =================================

const modalEdicao = document.getElementById("modalEdicao");
const formEdicao = document.getElementById("formEdicao");

let idEmEdicao = null;

// Abrir janela e preencher os campos

function editarAgendamento(id) {

    const agendamentos = buscarAgendamentos();

    const item = agendamentos.find(
        agendamento => agendamento.id === id
    );

    if (!item || item.status !== "Agendado") return;

    idEmEdicao = id;

    document.getElementById("editarPet").value = item.pet;
    document.getElementById("editarResponsavel").value = item.responsavel;
    document.getElementById("editarTelefone").value = item.telefone;
    document.getElementById("editarServico").value = item.servico;
    document.getElementById("editarData").value = item.data;
    document.getElementById("editarHorario").value = item.horario;
    document.getElementById("editarValor").value = item.valor;

    document.getElementById("editarValorVariavel").checked =
        Boolean(item.valorVariavel);

    modalEdicao.showModal();

}

// Fechar sem salvar

document.getElementById("voltarEdicao")
    .addEventListener("click", () => {

        modalEdicao.close();

    });

modalEdicao.addEventListener("close", () => {

    idEmEdicao = null;

});

// Salvar alterações

formEdicao.addEventListener("submit", (evento) => {

    evento.preventDefault();

    const agendamentos = buscarAgendamentos();

    const item = agendamentos.find(
        agendamento => agendamento.id === idEmEdicao
    );

    if (!item || item.status !== "Agendado") {
        modalEdicao.close();
        return;
    }

    const pet = document.getElementById("editarPet").value.trim();
    const responsavel = document.getElementById("editarResponsavel").value.trim();
    const telefone = document.getElementById("editarTelefone").value.trim();
    const servico = document.getElementById("editarServico").value.trim();
    const data = document.getElementById("editarData").value;
    const horario = document.getElementById("editarHorario").value;
    const valorDigitado = document.getElementById("editarValor").value;
    const valor = Number(valorDigitado);

    if (
        !pet || !responsavel || !telefone || !servico ||
        !data || !horario || valorDigitado === "" ||
        !Number.isFinite(valor) || valor < 0
    ) {

        alert("Preencha todos os campos corretamente.");
        return;

    }

    item.pet = pet;
    item.responsavel = responsavel;
    item.telefone = telefone;
    item.servico = servico;
    item.data = data;
    item.horario = horario;
    item.valor = valor;

    item.valorVariavel =
        document.getElementById("editarValorVariavel").checked;

    localStorage.setItem(
        "agendamentos",
        JSON.stringify(agendamentos)
    );

    modalEdicao.close();

    carregarAgendamentos();
    atualizarFinanceiro();

});

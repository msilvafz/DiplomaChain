
// Importa o Ethers.js para comunicação com a blockchain
import { ethers } from "../node_modules/ethers/dist/ethers.min.js";


// ==================================================
// CONFIGURAÇÕES E VARIÁVEIS GLOBAIS
// ==================================================

// Identificador da rede local do Hardhat
const CHAIN_ID = 31337n;

// Variáveis utilizadas na conexão com a blockchain
let provider;
let signer;
let contrato;
let contaAtual;

// Controle das notificações e operações em andamento
let temporizadorNotificacao;
let operacaoEmAndamento = false;

// Atalho para localizar elementos do HTML pelo ID
const $ = (id) => document.getElementById(id);


// ==================================================
// NOTIFICAÇÕES DO SISTEMA
// ==================================================

// Exibe mensagens de sucesso, carregamento ou erro
function notificar(mensagem, tipo = "sucesso") {
    const notificacao = $("notificacao");

    clearTimeout(temporizadorNotificacao);

    notificacao.textContent = mensagem;
    notificacao.className = `notificacao ${tipo}`;
    notificacao.hidden = false;

    // Mensagens de carregamento permanecem visíveis
    if (tipo !== "carregando") {
        temporizadorNotificacao = setTimeout(() => {
            notificacao.hidden = true;
        }, 6000);
    }
}


// ==================================================
// TRATAMENTO DE ERROS
// ==================================================

// Transforma erros técnicos em mensagens compreensíveis
function tratarErro(error) {
    console.error(error);

    if (
        error.code === 4001 ||
        error.code === "ACTION_REJECTED"
    ) {
        return "Operação rejeitada pelo usuário no MetaMask.";
    }

    if (error.code === "INSUFFICIENT_FUNDS") {
        return "Saldo insuficiente para realizar a transação.";
    }

    return (
        error.reason ||
        error.info?.error?.message ||
        error.shortMessage ||
        error.message ||
        "Ocorreu um erro durante a operação."
    );
}


// ==================================================
// CONTROLE DA INTERFACE
// ==================================================

// Desabilita os botões durante operações em andamento
function bloquearBotoes(bloquear) {
    document.querySelectorAll("button").forEach((botao) => {
        botao.disabled = bloquear;
    });
}

// Limpa os dados da conexão e oculta áreas restritas
function limparConexao() {
    provider = null;
    signer = null;
    contrato = null;
    contaAtual = null;

    $("enderecoCarteira").textContent = "Não conectada";
    $("perfilUsuario").textContent = "Não identificado";
    $("nomeRede").textContent = "Não conectada";

    $("statusConexao").textContent = "Desconectado";
    $("statusConexao").className = "status";

    $("btnConectar").textContent = "Conectar MetaMask";

    $("areaAdministrador").hidden = true;
    $("areaInstituicao").hidden = true;
    $("areaRevogacao").hidden = true;

    $("resultadoConsulta").hidden = true;
    $("resultadoInstituicao").hidden = true;
}

// Verifica se existe uma conexão antes de executar funções
function verificarConexao() {
    if (!contrato || !contaAtual) {
        throw new Error("Conecte sua carteira MetaMask primeiro.");
    }
}


// ==================================================
// CONEXÃO COM O METAMASK
// ==================================================

async function conectarCarteira(solicitarPermissao = true) {

    // Verifica se a extensão MetaMask está disponível
    if (!window.ethereum) {
        notificar("MetaMask não encontrado no navegador.", "erro");
        return;
    }

    try {
        limparConexao();

        notificar(
            "Conectando à carteira...",
            "carregando"
        );

        // Solicita acesso à carteira ou consulta contas já conectadas
        const contas = await window.ethereum.request({
            method: solicitarPermissao
                ? "eth_requestAccounts"
                : "eth_accounts"
        });

        if (contas.length === 0) {
            limparConexao();
            $("notificacao").hidden = true;
            return;
        }

        // Verifica se o MetaMask está na rede do Hardhat
        const chainId = await window.ethereum.request({
            method: "eth_chainId"
        });

        if (BigInt(chainId) !== CHAIN_ID) {

            if (!solicitarPermissao) {
                throw new Error(
                    "Selecione a rede Hardhat Local no MetaMask."
                );
            }

            // Solicita a troca para a rede local de testes
            await window.ethereum.request({
                method: "wallet_switchEthereumChain",
                params: [{ chainId: "0x7a69" }]
            });
        }

        // Carrega o endereço e a ABI gerados durante o deploy
        const resposta = await fetch("./contrato.json", {
            cache: "no-store"
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar contrato.json.");
        }

        const dadosContrato = await resposta.json();

        // Conecta o Ethers.js ao provedor do MetaMask
        provider = new ethers.BrowserProvider(window.ethereum);

        // O signer representa a conta que assina as transações
        signer = await provider.getSigner();
        contaAtual = await signer.getAddress();

        const rede = await provider.getNetwork();

        if (rede.chainId !== CHAIN_ID) {
            throw new Error("Rede incorreta. Utilize Hardhat Local.");
        }

        // Verifica se o contrato existe na blockchain atual
        const codigoContrato = await provider.getCode(
            dadosContrato.address
        );

        if (codigoContrato === "0x") {
            throw new Error(
                "Contrato não encontrado. Realize novamente o deploy."
            );
        }

        // Cria a instância JavaScript do contrato inteligente
        contrato = new ethers.Contract(
            dadosContrato.address,
            dadosContrato.abi,
            signer
        );

        // Atualiza os dados da carteira na interface
        $("enderecoCarteira").textContent = contaAtual;
        $("nomeRede").textContent = "Hardhat Local (31337)";

        // Consulta as permissões diretamente no contrato
        await identificarPerfil();

        $("statusConexao").textContent = "Conectado";
        $("statusConexao").className = "status conectado";

        $("btnConectar").textContent = "Atualizar carteira";

        notificar("Carteira conectada com sucesso!");

    } catch (error) {
        limparConexao();
        notificar(tratarErro(error), "erro");
    }
}


// ==================================================
// IDENTIFICAÇÃO AUTOMÁTICA DAS PERMISSÕES
// ==================================================

async function identificarPerfil() {
    verificarConexao();

    // Consulta o endereço do administrador do contrato
    const administrador = await contrato.administrador();

    // Verifica se a conta conectada é uma instituição autorizada
    const ehInstituicao =
        await contrato.instituicoesAutorizadas(contaAtual);

    // Compara o endereço conectado com o administrador
    const ehAdministrador =
        contaAtual.toLowerCase() === administrador.toLowerCase();

    let perfil = "Usuário comum / Empresa";

    if (ehAdministrador && ehInstituicao) {
        perfil = "Administrador e instituição";
    } else if (ehAdministrador) {
        perfil = "Administrador";
    } else if (ehInstituicao) {
        perfil = "Instituição autorizada";
    }

    $("perfilUsuario").textContent = perfil;

    // Exibe somente as áreas permitidas para a conta conectada
    $("areaAdministrador").hidden = !ehAdministrador;
    $("areaInstituicao").hidden = !ehInstituicao;

    $("areaRevogacao").hidden =
        !(ehAdministrador || ehInstituicao);
}


// ==================================================
// VALIDAÇÃO DOS DADOS
// ==================================================

// Verifica se o endereço informado é válido
function validarEndereco(endereco) {
    if (!ethers.isAddress(endereco)) {
        throw new Error("Informe um endereço Ethereum válido.");
    }

    if (endereco.toLowerCase() === ethers.ZeroAddress) {
        throw new Error("O endereço zero não é permitido.");
    }

    return ethers.getAddress(endereco);
}

// Valida hashes SHA-256 no formato bytes32
function validarHash(hash) {
    hash = hash.trim();

    // Adiciona o prefixo hexadecimal, caso necessário
    if (!hash.startsWith("0x")) {
        hash = "0x" + hash;
    }

    // SHA-256 possui 64 caracteres hexadecimais
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
        throw new Error("Informe um hash SHA-256 válido.");
    }

    return hash.toLowerCase();
}


// ==================================================
// GERAÇÃO AUTOMÁTICA DO HASH SHA-256
// ==================================================

async function gerarHashArquivo(arquivo) {

    // Verifica se o arquivo selecionado é um PDF
    if (
        !arquivo ||
        !arquivo.name.toLowerCase().endsWith(".pdf")
    ) {
        throw new Error("Selecione um arquivo PDF válido.");
    }

    // Converte o conteúdo do PDF em dados binários
    const buffer = await arquivo.arrayBuffer();

    // Gera o SHA-256 utilizando a API nativa do navegador
    const hashBuffer = await crypto.subtle.digest(
        "SHA-256",
        buffer
    );

    // Converte o resultado binário para hexadecimal
    const hashHexadecimal = Array.from(
        new Uint8Array(hashBuffer)
    ).map((byte) => {
        return byte.toString(16).padStart(2, "0");
    }).join("");

    // Adiciona o prefixo exigido pelo formato bytes32
    return "0x" + hashHexadecimal;
}

// Associa um campo de seleção de PDF ao campo de hash
function configurarUpload(idArquivo, idHash) {
    $(idArquivo).addEventListener("change", async (event) => {

        const arquivo = event.target.files[0];

        // Remove o hash anterior ao selecionar outro arquivo
        $(idHash).value = "";

        if (!arquivo) return;

        const botao = {
            arquivoRegistro: $("btnRegistrar"),
            arquivoConsulta: $("btnConsultar"),
            arquivoRevogacao: $("btnRevogar")
        }[idArquivo];

        botao.disabled = true;

        try {
            notificar(
                "Gerando hash SHA-256 do documento...",
                "carregando"
            );

            const hash = await gerarHashArquivo(arquivo);

            // Evita preencher o campo se outro PDF foi selecionado
            if (event.target.files[0] !== arquivo) return;

            $(idHash).value = hash;

            notificar("Hash SHA-256 gerado com sucesso!");

        } catch (error) {
            notificar(tratarErro(error), "erro");
        } finally {
            if (event.target.files[0] === arquivo) {
                botao.disabled = operacaoEmAndamento;
            }
        }
    });
}


// ==================================================
// EXECUÇÃO DAS TRANSAÇÕES
// ==================================================

// Centraliza o carregamento, confirmação e tratamento de erros
async function executarTransacao(funcao, mensagemSucesso) {

    if (operacaoEmAndamento) return;

    try {
        verificarConexao();

        operacaoEmAndamento = true;
        bloquearBotoes(true);

        notificar(
            "Aguardando confirmação no MetaMask...",
            "carregando"
        );

        // Executa a função de escrita do contrato inteligente
        const transacao = await funcao();

        notificar(
            "Transação enviada. Aguardando confirmação...",
            "carregando"
        );

        // Aguarda a confirmação da transação na blockchain
        const recibo = await transacao.wait();

        if (recibo.status !== 1) {
            throw new Error("A transação não foi concluída.");
        }

        notificar(mensagemSucesso, "sucesso");

        console.log("Hash da transação:", transacao.hash);
        console.log("Bloco:", recibo.blockNumber);
        console.log("Gas utilizado:", recibo.gasUsed.toString());

    } catch (error) {
        notificar(tratarErro(error), "erro");

    } finally {
        operacaoEmAndamento = false;
        bloquearBotoes(false);
    }
}


// ==================================================
// CADASTRO DE INSTITUIÇÕES
// ==================================================

async function cadastrarInstituicao() {

    await executarTransacao(async () => {

        const endereco = validarEndereco(
            $("enderecoInstituicao").value.trim()
        );

        // Somente o administrador pode executar essa função
        return await contrato.cadastrarInstituicao(endereco);

    }, "Instituição autorizada com sucesso!");

    // Atualiza as permissões caso a própria conta seja autorizada
    if (contrato) {
        try {
            await identificarPerfil();
        } catch (error) {
            notificar(tratarErro(error), "erro");
        }
    }
}


// ==================================================
// CONSULTA DE AUTORIZAÇÃO DA INSTITUIÇÃO
// ==================================================

async function consultarInstituicao() {

    const resultado = $("resultadoInstituicao");
    resultado.hidden = true;

    try {
        verificarConexao();

        const endereco = validarEndereco(
            $("enderecoConsultaInstituicao").value.trim()
        );

        notificar(
            "Consultando instituição...",
            "carregando"
        );

        // Consulta de leitura: não exige assinatura ou gas
        const autorizada =
            await contrato.instituicoesAutorizadas(endereco);

        resultado.className = autorizada
            ? "resultado sucesso"
            : "resultado aviso";

        resultado.textContent = autorizada
            ? "Instituição autorizada a registrar diplomas."
            : "Instituição não autorizada a registrar diplomas.";

        resultado.hidden = false;

        notificar("Consulta realizada com sucesso!");

    } catch (error) {
        notificar(tratarErro(error), "erro");
    }
}


// ==================================================
// REGISTRO DE DIPLOMAS
// ==================================================

async function registrarDiploma() {

    await executarTransacao(async () => {

        const hash = validarHash(
            $("hashRegistro").value
        );

        // Envia apenas o hash do PDF para a blockchain
        return await contrato.registrarDiploma(hash);

    }, "Diploma registrado com sucesso!");
}


// ==================================================
// CONSULTA DE DIPLOMAS
// ==================================================

// Cria informações de resultado sem inserir HTML externo
function adicionarInformacao(elemento, texto) {
    const paragrafo = document.createElement("p");
    paragrafo.textContent = texto;
    elemento.appendChild(paragrafo);
}

async function consultarDiploma() {

    const resultado = $("resultadoConsulta");
    resultado.hidden = true;

    try {
        verificarConexao();

        const hash = validarHash(
            $("hashConsulta").value
        );

        notificar(
            "Consultando diploma na blockchain...",
            "carregando"
        );

        // Obtém os quatro valores retornados pelo contrato
        const [existe, ativo, instituicao, dataEmissao] =
            await contrato.consultarDiploma(hash);

        resultado.replaceChildren();

        const titulo = document.createElement("h3");

        // Situação 1: diploma não encontrado
        if (!existe) {
            resultado.className = "resultado erro";

            titulo.textContent = "Diploma não encontrado";
            resultado.appendChild(titulo);

            adicionarInformacao(
                resultado,
                "Não existe um registro associado a este hash."
            );

        } else {

            // Situações 2 e 3: diploma ativo ou revogado
            resultado.className = ativo
                ? "resultado sucesso"
                : "resultado aviso";

            titulo.textContent = ativo
                ? "Diploma registrado e ativo"
                : "Diploma revogado";

            resultado.appendChild(titulo);

            // Converte o Unix Timestamp para data legível
            const data = new Date(
                Number(dataEmissao) * 1000
            ).toLocaleString("pt-BR");

            adicionarInformacao(
                resultado,
                `Status: ${ativo ? "Ativo" : "Revogado"}`
            );

            adicionarInformacao(
                resultado,
                `Instituição emissora: ${instituicao}`
            );

            adicionarInformacao(
                resultado,
                `Data do registro: ${data}`
            );
        }

        adicionarInformacao(
            resultado,
            `Hash SHA-256: ${hash}`
        );

        resultado.hidden = false;

        notificar("Consulta realizada com sucesso!");

    } catch (error) {
        notificar(tratarErro(error), "erro");
    }
}


// ==================================================
// REVOGAÇÃO DE DIPLOMAS
// ==================================================

async function revogarDiploma() {

    try {
        verificarConexao();

        const hash = validarHash(
            $("hashRevogacao").value
        );

        // Solicita confirmação antes de uma operação irreversível
        const confirmar = window.confirm(
            "Deseja realmente revogar este diploma?"
        );

        if (!confirmar) return;

        await executarTransacao(async () => {

            // O contrato verifica se a conta possui permissão
            return await contrato.revogarDiploma(hash);

        }, "Diploma revogado com sucesso!");

    } catch (error) {
        notificar(tratarErro(error), "erro");
    }
}


// ==================================================
// EVENTOS DOS BOTÕES
// ==================================================

// Relaciona cada botão do HTML à sua função JavaScript
$("btnConectar").addEventListener("click", () => {
    conectarCarteira(true);
});

$("btnCadastrar").addEventListener(
    "click",
    cadastrarInstituicao
);

$("btnConsultarInstituicao").addEventListener(
    "click",
    consultarInstituicao
);

$("btnRegistrar").addEventListener(
    "click",
    registrarDiploma
);

$("btnConsultar").addEventListener(
    "click",
    consultarDiploma
);

$("btnRevogar").addEventListener(
    "click",
    revogarDiploma
);


// ==================================================
// EVENTOS DE SELEÇÃO DE ARQUIVOS
// ==================================================

configurarUpload("arquivoRegistro", "hashRegistro");
configurarUpload("arquivoConsulta", "hashConsulta");
configurarUpload("arquivoRevogacao", "hashRevogacao");


// ==================================================
// EVENTOS DO METAMASK
// ==================================================

if (window.ethereum) {

    // Recarrega a interface ao trocar a conta conectada
    window.ethereum.on("accountsChanged", () => {
        window.location.reload();
    });

    // Recarrega a interface ao trocar a rede blockchain
    window.ethereum.on("chainChanged", () => {
        window.location.reload();
    });

    // Restaura uma conexão já autorizada anteriormente
    conectarCarteira(false);

} else {
    notificar(
        "Instale o MetaMask para utilizar o sistema.",
        "erro"
    );
}

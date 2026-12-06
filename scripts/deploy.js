
import { network, artifacts } from "hardhat";
import fs from "node:fs";

// Função principal responsável pelo deploy do contrato
async function main() {

    // Conecta o Ethers.js à rede blockchain selecionada
    const { ethers } = await network.connect();

    // Obtém a primeira conta, que será o administrador do contrato
    const [administrador] = await ethers.getSigners();

    console.log("Iniciando deploy...");
    console.log("Administrador:", administrador.address);

    // Implanta o contrato inteligente desenvolvido na fase 1
    const contrato = await ethers.deployContract(
        "VerificacaoDiplomas"
    );

    // Aguarda a confirmação da implantação na blockchain
    await contrato.waitForDeployment();

    // Obtém o endereço do contrato implantado
    const endereco = await contrato.getAddress();

    console.log("Contrato implantado com sucesso!");
    console.log("Endereco do contrato:", endereco);

    // Obtém as informações do contrato compilado
    const artifact = await artifacts.readArtifact(
        "VerificacaoDiplomas"
    );

    // Reúne o endereço e a ABI para integração com o front-end
    // A ABI descreve as funções, parâmetros e retornos do contrato
    // O que é ABI?
    // A ABI funciona como um manual de comunicação entre o JavaScript e o contrato inteligente
    // Ela informa ao front-end quais funções existem, quais parâmetros recebem e quais informações retornam
    const dadosContrato = {
        address: endereco,
        abi: artifact.abi
    };

    // Salva automaticamente os dados do contrato em um arquivo JSON
    fs.writeFileSync(
        "./frontend/contrato.json",
        JSON.stringify(dadosContrato, null, 2)
    );

    console.log("Arquivo contrato.json atualizado!");
}

// Executa a função principal e trata possíveis erros no deploy
main().catch((error) => {
    console.error("Erro no deploy:", error);
    process.exitCode = 1;
});

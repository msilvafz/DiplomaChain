
import { defineConfig } from "hardhat/config";
import hardhatEthers from "@nomicfoundation/hardhat-ethers";

// Configurações gerais do Hardhat
export default defineConfig({

    // Integra o Ethers.js ao Hardhat para interagir com os contratos
    plugins: [hardhatEthers],

    // Define a versão do compilador Solidity
    solidity: "0.8.20",

    // Configuração das redes blockchain
    networks: {

        // Blockchain simulada para testes locais
        node: {
            type: "edr-simulated",
            chainType: "l1",

            // Identificador da rede de testes
            chainId: 31337
        },

        // Conexão com a blockchain executada no computador
        localhost: {
            type: "http",
            chainType: "l1",

            // Endereço e porta do servidor local
            url: "http://127.0.0.1:8545",

            // Identificador da mesma rede local
            chainId: 31337
        }
    }
});

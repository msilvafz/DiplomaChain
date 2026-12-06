# DiplomaChain

Sistema web de registro e verificação de diplomas acadêmicos utilizando blockchain.

Projeto acadêmico desenvolvido para a disciplina **Elaborar Plano de Implementação de uma Blockchain**, do curso de Sistemas de Informação do Centro Universitário Unifacisa.

## Sobre o projeto

O DiplomaChain busca reduzir a burocracia na verificação de credenciais acadêmicas e facilitar a identificação de documentos adulterados. A solução utiliza um contrato inteligente para registrar o hash SHA-256 dos documentos, identificar a instituição emissora e consultar o status de cada registro.

O PDF original é processado no navegador e não é enviado à blockchain. O sistema verifica a correspondência do documento com um registro existente, sem substituir os procedimentos legais de emissão e validação de diplomas.

## Funcionalidades

- Conexão com a carteira MetaMask e a rede local do Hardhat.
- Identificação automática das permissões do usuário.
- Cadastro e consulta de instituições autorizadas.
- Registro, consulta e revogação de diplomas.
- Geração automática do hash SHA-256 a partir de arquivos PDF.
- Possibilidade de informar um hash manualmente.
- Exibição da instituição emissora, data do registro e status do diploma.
- Mensagens de carregamento, sucesso e erro.
- Bloqueio de registros duplicados pelo contrato inteligente.
- Interface responsiva.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
| --- | --- |
| Solidity 0.8.20 | Desenvolvimento do contrato inteligente |
| Hardhat 3 | Compilação, implantação e blockchain local |
| Ethers.js 6 | Comunicação entre o front-end e o contrato |
| MetaMask | Conexão da carteira e assinatura de transações |
| HTML5 | Estrutura da interface |
| CSS3 | Estilização e responsividade |
| JavaScript | Interações e integração com a blockchain |
| Web Crypto API | Geração do SHA-256 |
| Node.js e npm | Ambiente de desenvolvimento e dependências |
| http-server | Servidor HTTP local |

## Arquitetura

```mermaid
flowchart TD
    A[Usuário] --> B[Interface web]
    B <--> C[Ethers.js]
    C <--> D[MetaMask]
    D <--> E[Hardhat Local]
    E <--> F[VerificacaoDiplomas.sol]
    B --> G[SHA-256 do PDF no navegador]
    G --> B
```

## Perfis e permissões

| Funcionalidade | Administrador | Instituição autorizada | Usuário comum |
| --- | :---: | :---: | :---: |
| Autorizar instituição | Sim | Não | Não |
| Consultar instituição | Sim | Sim | Sim |
| Registrar diploma | Não* | Sim | Não |
| Consultar diploma | Sim | Sim | Sim |
| Revogar diploma | Sim | Sim** | Não |

\* O administrador também pode registrar diplomas se estiver autorizado como instituição.

\** A instituição pode revogar os diplomas que ela própria registrou.

As permissões são verificadas pelo contrato inteligente. Os nomes das contas no MetaMask servem apenas para identificação visual.

## Estrutura do projeto

```text
DiplomaChain/
├── contracts/
│   └── VerificacaoDiplomas.sol
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── contrato.json
├── scripts/
│   └── deploy.js
├── hardhat.config.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

O arquivo `frontend/contrato.json` é gerado automaticamente pelo script de deploy e contém o endereço e a ABI do contrato. As pastas `artifacts`, `cache` e `node_modules` são geradas durante a configuração e execução do projeto.

## Como executar localmente

### Pré-requisitos

- [Node.js](https://nodejs.org/) em versão compatível com Hardhat 3 (ambiente utilizado nos testes: Node.js 26.14.0 e npm 11.21.3).
- [Git](https://git-scm.com/).
- Navegador com a extensão [MetaMask](https://metamask.io/download/) instalada.
- Editor de código, como o [Visual Studio Code](https://code.visualstudio.com/).

### 1. Clonar o repositório e instalar as dependências

Copie a URL do repositório no GitHub e substitua `URL_DO_REPOSITORIO` no comando abaixo.

```bash
git clone URL_DO_REPOSITORIO
cd DiplomaChain
npm ci
```

Execute os demais comandos a partir da raiz do projeto. No Windows, utilize o CMD caso o PowerShell bloqueie a execução de scripts do npm.

### 2. Compilar o contrato

```bash
npx hardhat compile
```

### 3. Iniciar a blockchain local

No primeiro terminal, execute:

```bash
npx hardhat node
```

A rede será disponibilizada em `http://127.0.0.1:8545`. Mantenha esse terminal aberto durante toda a utilização do sistema.

### 4. Implantar o contrato inteligente

Em um segundo terminal, execute:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

O script implanta o contrato, define a primeira conta como administradora e atualiza automaticamente `frontend/contrato.json`.

### 5. Configurar o MetaMask

Adicione uma rede personalizada com os seguintes dados:

| Campo | Valor |
| --- | --- |
| Nome da rede | Hardhat Local |
| URL RPC | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Símbolo da moeda | ETH |
| Explorador de blocos | Deixar em branco |

Importe as três primeiras contas disponibilizadas pelo Hardhat utilizando as respectivas chaves privadas de teste exibidas no terminal.

| Conta | Nome sugerido | Papel na demonstração |
| --- | --- | --- |
| Account #0 | Administrador | Autorizar instituições |
| Account #1 | Unifacisa | Registrar e revogar diplomas após autorização |
| Account #2 | Empresa | Consultar diplomas |

**Atenção:** as chaves do Hardhat são públicas e servem exclusivamente para testes locais. Nunca envie fundos reais para essas contas nem compartilhe chaves de carteiras pessoais.

### 6. Iniciar o servidor web

Após o deploy, execute no segundo terminal:

```bash
npx http-server . -p 5500 -a 127.0.0.1 -c-1
```

Acesse [http://127.0.0.1:5500/frontend/](http://127.0.0.1:5500/frontend/) no navegador e clique em **Conectar MetaMask**.

Não abra o `index.html` diretamente pelo explorador de arquivos: o servidor HTTP é necessário para carregar os módulos JavaScript e o JSON do contrato.

## Roteiro de utilização

1. Conecte a conta Administrador e autorize o endereço da Unifacisa.
2. Consulte a autorização da instituição.
3. Troque para a conta Unifacisa no MetaMask e autorize sua conexão ao site, se necessário.
4. Selecione um PDF na área de registro. O hash SHA-256 será gerado automaticamente.
5. Registre o diploma e confirme a transação no MetaMask.
6. Troque para a conta Empresa e consulte o mesmo PDF.
7. Consulte um PDF diferente para verificar a ausência de registro.
8. Volte à conta Unifacisa, revogue o PDF registrado e confirme a transação.
9. Consulte novamente o documento para verificar o status revogado.

As operações de escrita exigem confirmação no MetaMask. As consultas são operações de leitura e não exigem confirmação de transação.

## Estados do diploma

| Estado | Descrição |
| --- | --- |
| Ativo | O hash está registrado e o diploma não foi revogado. |
| Não encontrado | Não existe registro associado ao hash informado. |
| Revogado | O registro permanece na blockchain, mas está inativo. |

Um documento não encontrado não é necessariamente falso: ele pode simplesmente não ter sido registrado no sistema.

## Testes realizados

Os testes funcionais manuais foram realizados utilizando o Hardhat Local, o MetaMask e a interface web.

| Cenário | Resultado |
| --- | --- |
| Conexão com MetaMask | Aprovado |
| Identificação do administrador e perfil institucional | Aprovado |
| Cadastro e consulta de autorização | Aprovado |
| Geração automática de SHA-256 | Aprovado |
| Registro de diploma | Aprovado |
| Consulta de diploma ativo | Aprovado |
| Consulta de documento não registrado | Aprovado |
| Revogação e consulta após revogação | Aprovado |
| Tentativa de registro duplicado | Bloqueada corretamente |
| Consulta com hash inválido | Bloqueada corretamente |
| Rejeição de transação no MetaMask | Tratada corretamente; documento não registrado |

## Observações importantes

- A blockchain local é destinada a testes e utiliza ETH fictício.
- Ao encerrar e reiniciar o Hardhat, o estado da rede normalmente é perdido. Execute novamente o deploy e refaça os cadastros necessários.
- Se o MetaMask não conseguir conectar à rede, verifique se o primeiro terminal continua executando `npx hardhat node`.
- A interface utiliza o Ethers.js instalado em `node_modules`; execute o servidor HTTP na raiz do projeto.
- A data exibida corresponde ao momento do registro na blockchain, e não necessariamente à data de emissão acadêmica do diploma.
- O contrato armazena o hash e informações técnicas do registro, não o PDF original.
- Este é um protótipo acadêmico validado por testes manuais, sem auditoria completa de segurança. Antes de uma implantação em produção, é necessário revisar as dependências, a segurança e os requisitos legais e de privacidade aplicáveis.

## Etapas do projeto

**Fase 1:** análise do problema, desenvolvimento do contrato inteligente em Solidity e testes no Remix IDE.

**Fase 2:** implantação do contrato no Hardhat, desenvolvimento da interface web, integração com MetaMask e Ethers.js e validação das funcionalidades.


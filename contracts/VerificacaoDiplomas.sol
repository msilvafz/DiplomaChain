
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract VerificacaoDiplomas {

    address public administrador;

    mapping(address => bool) public instituicoesAutorizadas;

    struct Diploma {
        address instituicaoEmissora;
        uint256 dataEmissao;
        bool revogado;
        bool existe;
    }
    mapping(bytes32 => Diploma) public diplomas;

    event InstituicaoCadastrada(address instituicao);
    event DiplomaRegistrado(bytes32 hash, address instituicao);
    event DiplomaRevogado(bytes32 hash);

    constructor() {
        administrador = msg.sender;
    }

    modifier apenasAdministrador() {
        require(msg.sender == administrador, "Apenas administrador");
        _;
    }

    function cadastrarInstituicao(address _instituicao)
        public
        apenasAdministrador
    {
        require(_instituicao != address(0), "Endereco invalido");
        require(!instituicoesAutorizadas[_instituicao], "Instituicao ja cadastrada");

        instituicoesAutorizadas[_instituicao] = true;

        emit InstituicaoCadastrada(_instituicao);
    }

    function registrarDiploma(bytes32 _hash)
        public
    {
        require(instituicoesAutorizadas[msg.sender], "Instituicao nao autorizada");
        require(_hash != bytes32(0), "Hash invalido");
        require(!diplomas[_hash].existe, "Diploma ja registrado");

        diplomas[_hash] = Diploma({
            instituicaoEmissora: msg.sender,
            dataEmissao: block.timestamp,
            revogado: false,
            existe: true
        });

        emit DiplomaRegistrado(_hash, msg.sender);
    }

    function consultarDiploma(bytes32 _hash)
        public
        view
        returns (
            bool existe,
            bool ativo,
            address instituicao,
            uint256 dataEmissao
        )
    {
        Diploma memory diploma = diplomas[_hash];

        return (
            diploma.existe,
            diploma.existe && !diploma.revogado,
            diploma.instituicaoEmissora,
            diploma.dataEmissao
        );
    }

    function revogarDiploma(bytes32 _hash)
        public
    {
        require(diplomas[_hash].existe, "Diploma nao encontrado");

        require(
            msg.sender == administrador ||
            msg.sender == diplomas[_hash].instituicaoEmissora,
            "Sem permissao para revogar"
        );

        require(!diplomas[_hash].revogado, "Diploma ja revogado");

        diplomas[_hash].revogado = true;

        emit DiplomaRevogado(_hash);
    }
}

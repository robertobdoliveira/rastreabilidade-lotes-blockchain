// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Rastreabilidade de lotes com histórico de operadores e armazenamento
/// @notice Exemplo educacional. Dados gravados na blockchain são públicos e imutáveis.
contract RastreabilidadeAlimentos {
    address public administrador;

    enum Status {
        Produzido,
        EmTransporte,
        Recebido,
        DisponivelVenda
    }

    /// @dev Dados estáveis do produto e suas regras de armazenamento.
    struct Lote {
        string codigo;
        string alimento;
        string categoria;
        string origem;
        uint256 quantidade;
        string unidadeQuantidade;
        string condicoesArmazenamento;
        uint256 tempoMaximoArmazenamentoHoras;
        uint256 dataValidade;
        Status status;
        bool existe;
    }

    /// @dev Cada item é uma trilha de auditoria imutável de uma alteração.
    struct Etapa {
        Status status;
        address responsavel;
        string nomeResponsavel;
        string local;
        string observacao;
        uint256 horario;
    }

    mapping(bytes32 => Lote) private lotes;
    mapping(bytes32 => Etapa[]) private historico;

    /// @notice Endereços autorizados a registrar ou avançar lotes.
    mapping(address => bool) public operadoresAutorizados;
    /// @notice Nome profissional vinculado pelo administrador ao endereço do operador.
    mapping(address => string) public nomesOperadores;

    event EtapaRegistrada(
        string codigo,
        Status status,
        address indexed responsavel,
        string nomeResponsavel,
        string local,
        string observacao
    );
    event OperadorDefinido(address indexed operador, string nome, bool autorizado);

    modifier somenteAdministrador() {
        require(msg.sender == administrador, "Somente administrador");
        _;
    }

    modifier somenteOperadorAutorizado() {
        require(operadoresAutorizados[msg.sender], "Operador nao autorizado");
        _;
    }

    constructor() {
        administrador = msg.sender;
        operadoresAutorizados[msg.sender] = true;
        nomesOperadores[msg.sender] = "Administrador";
        emit OperadorDefinido(msg.sender, "Administrador", true);
    }

    /// @notice Cria, atualiza ou revoga um operador que pode alterar a rastreabilidade.
    /// @dev O nome fica vinculado ao endereço para evitar que ele seja informado livremente a cada etapa.
    function definirOperador(
        address operador,
        string calldata nome,
        bool autorizado
    ) external somenteAdministrador {
        require(operador != address(0), "Endereco invalido");
        if (autorizado) {
            require(bytes(nome).length > 0, "Informe o nome do operador");
        }

        operadoresAutorizados[operador] = autorizado;
        nomesOperadores[operador] = nome;
        emit OperadorDefinido(operador, nome, autorizado);
    }

    /// @notice Cadastra o lote e a etapa inicial, identificando o operador e a origem.
    function registrarLote(
        string calldata codigo,
        string calldata alimento,
        string calldata categoria,
        string calldata origem,
        uint256 quantidade,
        string calldata unidadeQuantidade,
        string calldata condicoesArmazenamento,
        uint256 tempoMaximoArmazenamentoHoras,
        uint256 dataValidade
    ) external somenteOperadorAutorizado {
        require(
            bytes(codigo).length > 0 &&
                bytes(alimento).length > 0 &&
                bytes(categoria).length > 0 &&
                bytes(origem).length > 0 &&
                quantidade > 0 &&
                bytes(unidadeQuantidade).length > 0 &&
                bytes(condicoesArmazenamento).length > 0 &&
                tempoMaximoArmazenamentoHoras > 0,
            "Preencha todos os campos obrigatorios"
        );

        bytes32 id = keccak256(bytes(codigo));
        require(!lotes[id].existe, "Lote ja cadastrado");

        // Preencher campo a campo evita exceder a pilha do compilador quando o
        // contrato recebe vários dados do lote em uma única chamada.
        Lote storage lote = lotes[id];
        lote.codigo = codigo;
        lote.alimento = alimento;
        lote.categoria = categoria;
        lote.origem = origem;
        lote.quantidade = quantidade;
        lote.unidadeQuantidade = unidadeQuantidade;
        lote.condicoesArmazenamento = condicoesArmazenamento;
        lote.tempoMaximoArmazenamentoHoras = tempoMaximoArmazenamentoHoras;
        lote.dataValidade = dataValidade;
        lote.status = Status.Produzido;
        lote.existe = true;

        _registrarEtapa(id, codigo, Status.Produzido, origem, "Lote cadastrado");
    }

    /// @notice Move o lote uma única etapa e registra quem, onde e por que fez a mudança.
    function avancarEtapa(
        string calldata codigo,
        string calldata local,
        string calldata observacao
    ) external somenteOperadorAutorizado {
        require(bytes(local).length > 0, "Informe o local da etapa");

        bytes32 id = keccak256(bytes(codigo));
        require(lotes[id].existe, "Lote inexistente");

        Lote storage lote = lotes[id];
        if (lote.status == Status.Produzido) {
            lote.status = Status.EmTransporte;
        } else if (lote.status == Status.EmTransporte) {
            lote.status = Status.Recebido;
        } else if (lote.status == Status.Recebido) {
            lote.status = Status.DisponivelVenda;
        } else {
            revert("Lote ja esta a venda");
        }

        _registrarEtapa(id, codigo, lote.status, local, observacao);
    }

    function consultarLote(string calldata codigo) external view returns (Lote memory) {
        bytes32 id = keccak256(bytes(codigo));
        require(lotes[id].existe, "Lote inexistente");
        return lotes[id];
    }

    function consultarQuantidadeEtapas(string calldata codigo) external view returns (uint256) {
        bytes32 id = keccak256(bytes(codigo));
        require(lotes[id].existe, "Lote inexistente");
        return historico[id].length;
    }

    function consultarEtapa(
        string calldata codigo,
        uint256 indice
    ) external view returns (Etapa memory) {
        bytes32 id = keccak256(bytes(codigo));
        require(lotes[id].existe, "Lote inexistente");
        require(indice < historico[id].length, "Etapa inexistente");
        return historico[id][indice];
    }

    function _registrarEtapa(
        bytes32 id,
        string calldata codigo,
        Status status,
        string calldata local,
        string memory observacao
    ) private {
        string memory nomeResponsavel = nomesOperadores[msg.sender];
        historico[id].push(
            Etapa({
                status: status,
                responsavel: msg.sender,
                nomeResponsavel: nomeResponsavel,
                local: local,
                observacao: observacao,
                horario: block.timestamp
            })
        );
        emit EtapaRegistrada(codigo, status, msg.sender, nomeResponsavel, local, observacao);
    }
}

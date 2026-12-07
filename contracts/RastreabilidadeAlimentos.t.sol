// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {RastreabilidadeAlimentos} from "./RastreabilidadeAlimentos.sol";

contract RastreabilidadeAlimentosTest is Test {
    RastreabilidadeAlimentos private rastreabilidade;
    address private operador = makeAddr("operador");
    address private naoAutorizado = makeAddr("naoAutorizado");

    function setUp() public {
        rastreabilidade = new RastreabilidadeAlimentos();
    }

    function testRegistraLoteComDadosDeArmazenamentoEPrimeiraEtapa() public {
        rastreabilidade.registrarLote(
            "MED-001",
            "Vacina influenza",
            "Medicamento refrigerado",
            "Laboratorio Sao Paulo",
            500,
            "doses",
            "Entre 2 C e 8 C",
            720,
            1_800_000_000
        );

        RastreabilidadeAlimentos.Lote memory lote = rastreabilidade.consultarLote("MED-001");
        assertEq(lote.codigo, "MED-001");
        assertEq(lote.alimento, "Vacina influenza");
        assertEq(lote.categoria, "Medicamento refrigerado");
        assertEq(lote.quantidade, 500);
        assertEq(lote.unidadeQuantidade, "doses");
        assertEq(lote.condicoesArmazenamento, "Entre 2 C e 8 C");
        assertEq(lote.tempoMaximoArmazenamentoHoras, 720);
        assertEq(lote.dataValidade, 1_800_000_000);
        assertEq(uint256(lote.status), uint256(RastreabilidadeAlimentos.Status.Produzido));

        assertEq(rastreabilidade.consultarQuantidadeEtapas("MED-001"), 1);
        RastreabilidadeAlimentos.Etapa memory primeiraEtapa = rastreabilidade.consultarEtapa("MED-001", 0);
        assertEq(uint256(primeiraEtapa.status), uint256(RastreabilidadeAlimentos.Status.Produzido));
        assertEq(primeiraEtapa.responsavel, address(this));
        assertEq(primeiraEtapa.nomeResponsavel, "Administrador");
        assertEq(primeiraEtapa.local, "Laboratorio Sao Paulo");
    }

    function testAdministradorAutorizaOperadorEHistoricoIdentificaResponsavel() public {
        rastreabilidade.definirOperador(operador, "Ana Silva - Logistica", true);
        assertTrue(rastreabilidade.operadoresAutorizados(operador));
        assertEq(rastreabilidade.nomesOperadores(operador), "Ana Silva - Logistica");

        vm.prank(operador);
        rastreabilidade.registrarLote(
            "MED-002",
            "Insulina",
            "Medicamento refrigerado",
            "Centro de distribuicao",
            100,
            "frascos",
            "Entre 2 C e 8 C",
            240,
            0
        );

        vm.prank(operador);
        rastreabilidade.avancarEtapa("MED-002", "Transportadora Norte", "Coleta confirmada");

        RastreabilidadeAlimentos.Etapa memory etapa = rastreabilidade.consultarEtapa("MED-002", 1);
        assertEq(uint256(etapa.status), uint256(RastreabilidadeAlimentos.Status.EmTransporte));
        assertEq(etapa.responsavel, operador);
        assertEq(etapa.nomeResponsavel, "Ana Silva - Logistica");
        assertEq(etapa.local, "Transportadora Norte");
        assertEq(etapa.observacao, "Coleta confirmada");
    }

    function testImpedeOperadorNaoAutorizadoELoteDuplicado() public {
        vm.expectRevert("Operador nao autorizado");
        vm.prank(naoAutorizado);
        rastreabilidade.registrarLote(
            "MED-003", "Soro", "Medicamento", "Origem", 10, "bolsas", "Ambiente", 24, 0
        );

        rastreabilidade.registrarLote(
            "MED-003", "Soro", "Medicamento", "Origem", 10, "bolsas", "Ambiente", 24, 0
        );
        vm.expectRevert("Lote ja cadastrado");
        rastreabilidade.registrarLote(
            "MED-003", "Soro", "Medicamento", "Origem", 10, "bolsas", "Ambiente", 24, 0
        );
    }

    function testAvancaAteVendaEImpedeAvancoDepoisDoFim() public {
        rastreabilidade.registrarLote(
            "MED-004", "Antibiotico", "Medicamento", "Origem", 25, "caixas", "Ambiente", 48, 0
        );
        rastreabilidade.avancarEtapa("MED-004", "Em transito", "Saiu da origem");
        rastreabilidade.avancarEtapa("MED-004", "Farmacia central", "Recebimento conferido");
        rastreabilidade.avancarEtapa("MED-004", "Farmacia central", "Liberado ao estoque");

        RastreabilidadeAlimentos.Lote memory lote = rastreabilidade.consultarLote("MED-004");
        assertEq(uint256(lote.status), uint256(RastreabilidadeAlimentos.Status.DisponivelVenda));
        assertEq(rastreabilidade.consultarQuantidadeEtapas("MED-004"), 4);

        vm.expectRevert("Lote ja esta a venda");
        rastreabilidade.avancarEtapa("MED-004", "Farmacia central", "Tentativa invalida");
    }
}
